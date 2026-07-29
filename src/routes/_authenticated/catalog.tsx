import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Edit, EyeOff, ImageIcon, Loader2, PackagePlus, Plus, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { ProductCatalogDialog } from "@/components/ProductCatalogDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import {
  formatUnitPrice,
  getProductImageUrl,
  type ProductFormValues,
  type ProductRow,
  type UnitMeasure,
  uploadProductImage,
} from "@/lib/product-catalog";
import { getCurrentUserRole, isAdminRole } from "@/lib/roles";

export const Route = createFileRoute("/_authenticated/catalog")({
  head: () => ({ meta: [{ title: "Catalogo - GestaoPro" }] }),
  component: Catalog,
});

type CatalogData = {
  products: ProductRow[];
  imageUrls: Record<string, string | null>;
};

function Catalog() {
  const qc = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductRow | null>(null);

  const { data: role = "Colaborador", isLoading: roleLoading } = useQuery({
    queryKey: ["current-user-role"],
    queryFn: getCurrentUserRole,
  });
  const isAdmin = isAdminRole(role);

  const { data: units = [] } = useQuery({
    queryKey: ["unit-measures"],
    queryFn: async () => {
      const { data, error } = await supabase.from("unit_measures").select("*").order("name");
      if (error) throw error;
      return data;
    },
  });

  const {
    data,
    isLoading: productsLoading,
    error,
  } = useQuery<CatalogData>({
    queryKey: ["catalog-products"],
    queryFn: async () => {
      const { data: products, error: productsError } = await supabase
        .from("products")
        .select("*, unit_measure:unit_measures(id,name,code)")
        .order("active", { ascending: false })
        .order("name");

      if (productsError) throw productsError;

      const typedProducts = (products ?? []) as ProductRow[];
      const imageEntries = await Promise.all(
        typedProducts.map(
          async (product) => [product.id, await getProductImageUrl(product.image_path)] as const,
        ),
      );

      return {
        products: typedProducts,
        imageUrls: Object.fromEntries(imageEntries),
      };
    },
  });

  const visibleProducts = useMemo(() => {
    const products = data?.products ?? [];
    return isAdmin ? products : products.filter((product) => product.active);
  }, [data?.products, isAdmin]);

  function openCreateDialog() {
    setEditingProduct(null);
    setDialogOpen(true);
  }

  function openEditDialog(product: ProductRow) {
    setEditingProduct(product);
    setDialogOpen(true);
  }

  async function handleSave(values: ProductFormValues & { active: boolean }) {
    let imagePath = values.imagePath ?? editingProduct?.image_path ?? null;
    try {
      if (values.imageFile) {
        imagePath = await uploadProductImage(values.imageFile);
      }
    } catch (uploadError) {
      toast.error(
        uploadError instanceof Error ? uploadError.message : "Nao foi possivel enviar a imagem.",
      );
      return false;
    }

    const payload = {
      name: values.name.trim(),
      unit_measure_id: values.unitMeasureId,
      price: values.pricePf,
      price_pf: values.pricePf,
      price_pj: values.pricePj,
      image_path: imagePath,
      active: values.active,
    };

    const request = editingProduct
      ? supabase.from("products").update(payload).eq("id", editingProduct.id)
      : supabase.from("products").insert(payload);

    const { error: saveError } = await request;
    if (saveError) {
      toast.error(saveError.message);
      return false;
    }

    toast.success(editingProduct ? "Produto atualizado" : "Produto criado");
    await qc.invalidateQueries({ queryKey: ["catalog-products"] });
    return true;
  }

  async function setProductActive(product: ProductRow, active: boolean) {
    const { error: updateError } = await supabase
      .from("products")
      .update({ active })
      .eq("id", product.id);
    if (updateError) {
      toast.error(updateError.message);
      return;
    }
    toast.success(active ? "Produto reativado" : "Produto inativado");
    await qc.invalidateQueries({ queryKey: ["catalog-products"] });
  }

  const loading = roleLoading || productsLoading;

  return (
    <div className="min-h-screen p-4 sm:p-6 lg:p-8">
      <div className="mx-auto flex max-w-7xl flex-col gap-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Catalogo</h1>
            <p className="text-sm text-muted-foreground">
              Produtos base para pedidos, estoque e producao
            </p>
          </div>
          {isAdmin && (
            <Button className="h-11 w-full sm:w-auto" onClick={openCreateDialog}>
              <Plus className="mr-2 size-4" />
              Novo produto
            </Button>
          )}
        </div>

        {error && (
          <Card className="border-destructive/40 p-4 text-sm text-destructive">
            Nao foi possivel carregar o catalogo.
          </Card>
        )}

        {loading && (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <Card key={index} className="h-44 animate-pulse bg-muted" />
            ))}
          </div>
        )}

        {!loading && visibleProducts.length === 0 && (
          <Card className="flex min-h-72 items-center justify-center p-8 text-center">
            <div>
              <PackagePlus className="mx-auto mb-3 size-10 text-muted-foreground" />
              <h2 className="font-semibold">Nenhum produto no catalogo</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {isAdmin
                  ? "Cadastre o primeiro produto para usar futuramente em pedidos e estoque."
                  : "Ainda nao ha produtos ativos para consulta."}
              </p>
            </div>
          </Card>
        )}

        {!loading && visibleProducts.length > 0 && (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {visibleProducts.map((product) => {
              const imageUrl = data?.imageUrls[product.id];
              return (
                <Card
                  key={product.id}
                  className={`overflow-hidden p-0 ${product.active ? "" : "opacity-70"}`}
                >
                  <div className="grid grid-cols-[112px_1fr] sm:grid-cols-1">
                    <div className="aspect-square bg-muted sm:aspect-[4/3]">
                      {imageUrl ? (
                        <img
                          src={imageUrl}
                          alt={product.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-muted-foreground">
                          <ImageIcon className="size-8" />
                        </div>
                      )}
                    </div>

                    <div className="flex min-w-0 flex-col gap-3 p-3 sm:p-4">
                      <div className="min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <h2 className="min-w-0 break-words text-base font-semibold leading-tight">
                            {product.name}
                          </h2>
                          {isAdmin && (
                            <Badge variant={product.active ? "default" : "secondary"}>
                              {product.active ? "Ativo" : "Inativo"}
                            </Badge>
                          )}
                        </div>
                        <p className="mt-1 text-sm text-muted-foreground">
                          {product.unit_measure?.name ?? "Unidade"} (
                          {product.unit_measure?.code ?? "un"})
                        </p>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <p className="text-xs uppercase text-muted-foreground">Valor PF</p>
                          <p className="font-semibold">
                            {formatUnitPrice(product.price_pf, product.unit_measure)}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs uppercase text-muted-foreground">Valor PJ</p>
                          <p className="font-semibold">
                            {formatUnitPrice(product.price_pj, product.unit_measure)}
                          </p>
                        </div>
                      </div>

                      {isAdmin && (
                        <div className="mt-auto flex gap-2">
                          <Button
                            className="flex-1"
                            variant="outline"
                            size="sm"
                            onClick={() => openEditDialog(product)}
                          >
                            <Edit className="mr-1 size-3.5" />
                            Editar
                          </Button>
                          {product.active ? (
                            <Button
                              variant="outline"
                              size="icon"
                              aria-label="Inativar produto"
                              onClick={() => setProductActive(product, false)}
                            >
                              <EyeOff className="size-4" />
                            </Button>
                          ) : (
                            <Button
                              variant="outline"
                              size="icon"
                              aria-label="Reativar produto"
                              onClick={() => setProductActive(product, true)}
                            >
                              <RotateCcw className="size-4" />
                            </Button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {isAdmin && (
        <ProductCatalogDialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          product={editingProduct}
          productImageUrl={editingProduct ? data?.imageUrls[editingProduct.id] : null}
          units={units as UnitMeasure[]}
          onSubmit={handleSave}
        />
      )}
    </div>
  );
}
