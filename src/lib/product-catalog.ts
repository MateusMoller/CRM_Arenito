import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export const PRODUCT_IMAGES_BUCKET = "product-images";
export const MAX_PRODUCT_IMAGE_BYTES = 6 * 1024 * 1024;
export const PRODUCT_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

export type UnitMeasure = Tables<"unit_measures">;
export type ProductRow = Tables<"products"> & {
  unit_measure?: Pick<UnitMeasure, "id" | "name" | "code"> | null;
};

export type ProductFormValues = {
  name: string;
  unitMeasureId: string;
  pricePf: number;
  pricePj: number;
  imageFile: File | null;
  imagePath?: string | null;
};

export function validateProductImage(file: File | null) {
  if (!file) return null;
  if (!PRODUCT_IMAGE_TYPES.includes(file.type)) {
    return "Use uma imagem JPG, PNG ou WebP.";
  }
  if (file.size > MAX_PRODUCT_IMAGE_BYTES) {
    return "A imagem deve ter no maximo 6 MB.";
  }
  return null;
}

export function validateProductForm(values: ProductFormValues) {
  const errors: Partial<Record<keyof ProductFormValues, string>> = {};

  if (!values.name.trim()) errors.name = "Informe o nome do produto.";
  if (!values.unitMeasureId) errors.unitMeasureId = "Selecione a unidade de medida.";
  if (!Number.isFinite(values.pricePf) || values.pricePf <= 0) {
    errors.pricePf = "Informe um valor PF maior que zero.";
  }
  if (!Number.isFinite(values.pricePj) || values.pricePj <= 0) {
    errors.pricePj = "Informe um valor PJ maior que zero.";
  }
  const imageError = validateProductImage(values.imageFile);
  if (imageError) errors.imageFile = imageError;

  return errors;
}

export function makeProductImagePath(userId: string, file: File) {
  const extension = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const safeExtension = extension.replace(/[^a-z0-9]/g, "") || "jpg";
  return `${userId}/${crypto.randomUUID()}.${safeExtension}`;
}

export async function uploadProductImage(file: File) {
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) throw new Error("Usuario nao autenticado.");

  const path = makeProductImagePath(userData.user.id, file);
  const { error } = await supabase.storage.from(PRODUCT_IMAGES_BUCKET).upload(path, file, {
    cacheControl: "3600",
    contentType: file.type,
    upsert: false,
  });

  if (error) throw error;
  return path;
}

export async function getProductImageUrl(path: string | null | undefined) {
  if (!path) return null;
  const { data, error } = await supabase.storage
    .from(PRODUCT_IMAGES_BUCKET)
    .createSignedUrl(path, 60 * 60);
  if (error) return null;
  return data.signedUrl;
}

export function formatUnitPrice(
  price: number | string,
  unit?: Pick<UnitMeasure, "code" | "name"> | null,
) {
  const amount = Number(price);
  const formatted = amount.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
  const unitLabel = unit?.code || unit?.name || "un";
  return `${formatted}/${unitLabel}`;
}

export function getProductPriceForDocument(
  product: Pick<ProductRow, "price" | "price_pf" | "price_pj">,
  document: string | null | undefined,
) {
  const documentLength = document?.replace(/\D/g, "").length ?? 0;
  if (documentLength === 14) return Number(product.price_pj);
  return Number(product.price_pf ?? product.price);
}
