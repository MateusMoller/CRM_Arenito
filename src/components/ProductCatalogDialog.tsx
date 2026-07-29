import { useEffect, useState } from "react";
import { ImagePlus, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { ProductFormValues, ProductRow, UnitMeasure } from "@/lib/product-catalog";
import { validateProductForm } from "@/lib/product-catalog";

type ProductSubmitValues = ProductFormValues & {
  active: boolean;
};

type ProductCatalogDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product?: ProductRow | null;
  productImageUrl?: string | null;
  units: UnitMeasure[];
  onSubmit: (values: ProductSubmitValues) => Promise<boolean>;
};

export function ProductCatalogDialog({
  open,
  onOpenChange,
  product,
  productImageUrl,
  units,
  onSubmit,
}: ProductCatalogDialogProps) {
  const editing = Boolean(product);
  const [name, setName] = useState("");
  const [unitMeasureId, setUnitMeasureId] = useState("");
  const [pricePf, setPricePf] = useState("");
  const [pricePj, setPricePj] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName(product?.name ?? "");
    setUnitMeasureId(product?.unit_measure_id ?? "");
    setPricePf(product ? String(Number(product.price_pf ?? product.price)) : "");
    setPricePj(product ? String(Number(product.price_pj ?? product.price)) : "");
    setImageFile(null);
    setErrors({});
  }, [open, product]);

  useEffect(() => {
    if (!imageFile) {
      setImagePreview(productImageUrl ?? null);
      return;
    }

    const nextPreview = URL.createObjectURL(imageFile);
    setImagePreview(nextPreview);
    return () => URL.revokeObjectURL(nextPreview);
  }, [imageFile, productImageUrl]);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const values: ProductSubmitValues = {
      name,
      unitMeasureId,
      pricePf: Number(pricePf),
      pricePj: Number(pricePj),
      imageFile,
      imagePath: product?.image_path ?? null,
      active: product?.active ?? true,
    };
    const nextErrors = validateProductForm(values);
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setSaving(true);
    try {
      const saved = await onSubmit(values);
      if (saved) onOpenChange(false);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{editing ? "Editar produto" : "Novo produto"}</DialogTitle>
        </DialogHeader>

        <form className="space-y-5" onSubmit={handleSubmit}>
          <div className="grid gap-4 sm:grid-cols-[180px_1fr]">
            <div className="space-y-2">
              <Label>Imagem (opcional)</Label>
              <label className="flex aspect-square cursor-pointer flex-col items-center justify-center overflow-hidden rounded-md border border-dashed bg-muted/40 text-center text-sm text-muted-foreground transition hover:bg-muted">
                {imagePreview ? (
                  <img
                    src={imagePreview}
                    alt="Previa do produto"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="flex flex-col items-center gap-2 px-4">
                    <ImagePlus className="size-8" />
                    Enviar imagem
                  </span>
                )}
                <Input
                  className="sr-only"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(event) => setImageFile(event.target.files?.[0] ?? null)}
                />
              </label>
              {errors.imageFile && <p className="text-sm text-destructive">{errors.imageFile}</p>}
            </div>

            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="product-name">Nome do produto *</Label>
                <Input
                  id="product-name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Ex.: Arenito serrado"
                />
                {errors.name && <p className="text-sm text-destructive">{errors.name}</p>}
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="space-y-2">
                  <Label>Unidade de medida *</Label>
                  <Select value={unitMeasureId} onValueChange={setUnitMeasureId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione" />
                    </SelectTrigger>
                    <SelectContent>
                      {units
                        .filter((unit) => unit.active)
                        .map((unit) => (
                          <SelectItem key={unit.id} value={unit.id}>
                            {unit.name} ({unit.code})
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                  {errors.unitMeasureId && (
                    <p className="text-sm text-destructive">{errors.unitMeasureId}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="product-price-pf">Valor PF *</Label>
                  <Input
                    id="product-price-pf"
                    type="number"
                    min="0"
                    step="0.01"
                    value={pricePf}
                    onChange={(event) => setPricePf(event.target.value)}
                    placeholder="0,00"
                  />
                  {errors.pricePf && <p className="text-sm text-destructive">{errors.pricePf}</p>}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="product-price-pj">Valor PJ *</Label>
                  <Input
                    id="product-price-pj"
                    type="number"
                    min="0"
                    step="0.01"
                    value={pricePj}
                    onChange={(event) => setPricePj(event.target.value)}
                    placeholder="0,00"
                  />
                  {errors.pricePj && <p className="text-sm text-destructive">{errors.pricePj}</p>}
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="mr-2 size-4 animate-spin" />}
              Salvar
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
