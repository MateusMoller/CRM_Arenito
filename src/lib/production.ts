/* eslint-disable @typescript-eslint/no-explicit-any */
import { supabase } from "@/integrations/supabase/client";
import type { ProductionStage } from "@/lib/production-status";

const db = supabase as any;

export type ProductionOrderInput = {
  productId: string;
  plannedQty: number;
  dueDate?: string | null;
  notes?: string | null;
  reservations: Array<{ orderItemId: string; quantity: number }>;
};

export type ProductionCompletionInput = {
  productionOrderId: string;
  producedQty: number;
  notes?: string | null;
};

export function calculateExpectedSurplus(plannedQty: number, reservedQty: number) {
  return Math.max(0, plannedQty - reservedQty);
}

export async function createProductionOrder(input: ProductionOrderInput) {
  if (!input.productId) throw new Error("Selecione um produto");
  if (!Number.isFinite(input.plannedQty) || input.plannedQty <= 0) {
    throw new Error("Informe uma quantidade planejada valida");
  }
  if (!input.dueDate) throw new Error("Informe a data prevista da producao");

  const reservationTotal = input.reservations.reduce((sum, item) => sum + item.quantity, 0);
  if (reservationTotal > input.plannedQty) {
    throw new Error("As reservas nao podem exceder a quantidade planejada");
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: order, error: orderError } = await db
    .from("production_orders")
    .insert({
      product_id: input.productId,
      planned_qty: input.plannedQty,
      due_date: input.dueDate || null,
      notes: input.notes || null,
      status: "scheduled",
      created_by: user?.id ?? null,
    })
    .select()
    .single();

  if (orderError) throw orderError;

  const validReservations = input.reservations.filter(
    (item) => item.orderItemId && item.quantity > 0,
  );
  if (validReservations.length > 0) {
    const orderItemIds = validReservations.map((item) => item.orderItemId);
    const { data: orderItems, error: itemsError } = await db
      .from("order_items")
      .select("id, product_id, quantity, order:orders(created_at)")
      .in("id", orderItemIds);

    if (itemsError) throw itemsError;

    const rows = validReservations.map((reservation) => {
      const item = orderItems?.find((row: any) => row.id === reservation.orderItemId);
      if (!item) throw new Error("Item de pedido nao encontrado");
      if (item.product_id !== input.productId) {
        throw new Error("O produto reservado precisa ser o mesmo da ordem de producao");
      }
      if (reservation.quantity > item.quantity) {
        throw new Error("A reserva excede a quantidade do item do pedido");
      }
      return {
        production_order_id: order.id,
        order_item_id: reservation.orderItemId,
        quantity: reservation.quantity,
        pending_qty: reservation.quantity,
        created_by: user?.id ?? null,
      };
    });

    const { error: reservationError } = await db.from("production_reservations").insert(rows);
    if (reservationError) throw reservationError;
  }

  await db.from("production_events").insert({
    production_order_id: order.id,
    event_type: "created",
    quantity: input.plannedQty,
    notes: input.notes || null,
    created_by: user?.id ?? null,
  });

  return order;
}

export async function updateProductionOrder(
  productionOrderId: string,
  input: ProductionOrderInput,
) {
  if (!input.productId) throw new Error("Selecione um produto");
  if (!Number.isFinite(input.plannedQty) || input.plannedQty <= 0) {
    throw new Error("Informe uma quantidade planejada valida");
  }
  if (!input.dueDate) throw new Error("Informe a data prevista da producao");

  const reservationTotal = input.reservations.reduce((sum, item) => sum + item.quantity, 0);
  if (reservationTotal > input.plannedQty) {
    throw new Error("As reservas nao podem exceder a quantidade planejada");
  }

  const { data: current, error: currentError } = await db
    .from("production_orders")
    .select("status, stage")
    .eq("id", productionOrderId)
    .single();
  if (currentError) throw currentError;
  if (current.status === "completed" || current.status === "cancelled") {
    throw new Error("Esta ordem nao pode mais ser editada");
  }
  if (current.stage !== "planejado") {
    throw new Error("A ordem so pode ser editada durante o planejamento");
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { error: updateError } = await db
    .from("production_orders")
    .update({
      product_id: input.productId,
      planned_qty: input.plannedQty,
      due_date: input.dueDate || null,
      notes: input.notes || null,
    })
    .eq("id", productionOrderId);
  if (updateError) throw updateError;

  const { error: deleteError } = await db
    .from("production_reservations")
    .delete()
    .eq("production_order_id", productionOrderId);
  if (deleteError) throw deleteError;

  const rows = input.reservations
    .filter((item) => item.orderItemId && item.quantity > 0)
    .map((reservation) => ({
      production_order_id: productionOrderId,
      order_item_id: reservation.orderItemId,
      quantity: reservation.quantity,
      pending_qty: reservation.quantity,
      created_by: user?.id ?? null,
    }));
  if (rows.length > 0) {
    const { error: reservationError } = await db.from("production_reservations").insert(rows);
    if (reservationError) throw reservationError;
  }

  await db.from("production_events").insert({
    production_order_id: productionOrderId,
    event_type: "adjusted",
    quantity: input.plannedQty,
    notes: "Planejamento da ordem atualizado",
    created_by: user?.id ?? null,
  });
}

export async function updateProductionStage(id: string, stage: ProductionStage) {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: current } = await db
    .from("production_orders")
    .select("stage")
    .eq("id", id)
    .single();
  const { error } = await db
    .from("production_orders")
    .update({ stage, status: stage === "planejado" ? "scheduled" : "in_progress" })
    .eq("id", id)
    .neq("status", "completed")
    .neq("status", "cancelled");
  if (error) throw error;

  await db.from("production_events").insert({
    production_order_id: id,
    event_type: "stage_changed",
    from_value: current?.stage ?? null,
    to_value: stage,
    created_by: user?.id ?? null,
  });
}

export async function completeProductionOrder(input: ProductionCompletionInput) {
  if (!Number.isFinite(input.producedQty) || input.producedQty < 0) {
    throw new Error("Informe uma quantidade produzida valida");
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: order, error: orderError } = await db
    .from("production_orders")
    .select(
      "*, product:products(id, stock_qty, reserved_qty), reservations:production_reservations(id, quantity, order_item:order_items(id, order:orders(created_at)))",
    )
    .eq("id", input.productionOrderId)
    .single();
  if (orderError) throw orderError;
  if (order.status === "completed") throw new Error("Esta ordem de producao ja foi concluida");
  if (order.status === "cancelled") throw new Error("Ordem cancelada nao pode ser concluida");

  const activeReservations = (order.reservations ?? []).filter((reservation: any) =>
    ["reserved", "partially_fulfilled", "ready_for_delivery"].includes(
      reservation.status ?? "reserved",
    ),
  );
  const sortedReservations = [...activeReservations].sort((a: any, b: any) => {
    const aDate = a.order_item?.order?.created_at ?? "";
    const bDate = b.order_item?.order?.created_at ?? "";
    return aDate.localeCompare(bDate);
  });

  let remaining = input.producedQty;
  let allocatedTotal = 0;

  for (const reservation of sortedReservations) {
    const allocated = Math.min(remaining, reservation.quantity);
    remaining -= allocated;
    allocatedTotal += allocated;
    const pending = reservation.quantity - allocated;
    const status =
      allocated === 0 ? "reserved" : pending > 0 ? "partially_fulfilled" : "ready_for_delivery";

    const { error } = await db
      .from("production_reservations")
      .update({ allocated_qty: allocated, pending_qty: pending, status })
      .eq("id", reservation.id);
    if (error) throw error;
  }

  const surplus = Math.max(0, input.producedQty - allocatedTotal);

  const { error: productError } = await db
    .from("products")
    .update({
      stock_qty: Number(order.product.stock_qty) + input.producedQty,
      reserved_qty: Number(order.product.reserved_qty) + allocatedTotal,
    })
    .eq("id", order.product_id);
  if (productError) throw productError;

  const { error: updateError } = await db
    .from("production_orders")
    .update({
      produced_qty: input.producedQty,
      allocated_customer_qty: allocatedTotal,
      surplus_qty: surplus,
      stage: "pronto",
      status: "completed",
      completed_by: user?.id ?? null,
      completed_at: new Date().toISOString(),
    })
    .eq("id", input.productionOrderId)
    .neq("status", "completed");
  if (updateError) throw updateError;

  if (surplus > 0) {
    const { error } = await db.from("stock_movements").insert({
      product_id: order.product_id,
      production_order_id: input.productionOrderId,
      movement_type:
        activeReservations.length > 0 ? "production_surplus_in" : "stock_replenishment_in",
      quantity: surplus,
      stock_delta: surplus,
      reserved_delta: 0,
      notes: input.notes || null,
      created_by: user?.id ?? null,
    });
    if (error) throw error;
  }

  await db.from("production_events").insert({
    production_order_id: input.productionOrderId,
    event_type: "completed",
    quantity: input.producedQty,
    notes: input.notes || null,
    created_by: user?.id ?? null,
  });
}
