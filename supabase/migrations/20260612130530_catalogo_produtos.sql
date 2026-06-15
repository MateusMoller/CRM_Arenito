-- Catalogo de produtos: roles, unidades, imagens e inativacao.

CREATE SCHEMA IF NOT EXISTS app_private;

CREATE TYPE public.app_role AS ENUM ('ADMIN', 'Colaborador');

CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL DEFAULT 'Colaborador',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION app_private.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND role = 'ADMIN'
  );
$$;

REVOKE ALL ON FUNCTION app_private.is_admin() FROM PUBLIC;
GRANT USAGE ON SCHEMA app_private TO authenticated;
GRANT EXECUTE ON FUNCTION app_private.is_admin() TO authenticated;

CREATE POLICY "profiles select own or admin"
ON public.profiles
FOR SELECT
TO authenticated
USING (id = auth.uid() OR app_private.is_admin());

CREATE POLICY "profiles insert own colaborador"
ON public.profiles
FOR INSERT
TO authenticated
WITH CHECK (id = auth.uid() AND role = 'Colaborador');

CREATE POLICY "profiles update admin"
ON public.profiles
FOR UPDATE
TO authenticated
USING (app_private.is_admin())
WITH CHECK (app_private.is_admin());

CREATE TRIGGER trg_profiles_updated
BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION app_private.create_profile_for_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, role)
  VALUES (NEW.id, 'Colaborador')
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_auth_user_profile
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION app_private.create_profile_for_user();

CREATE TABLE public.unit_measures (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  code TEXT NOT NULL,
  active BOOLEAN NOT NULL DEFAULT true,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT unit_measures_name_not_empty CHECK (btrim(name) <> ''),
  CONSTRAINT unit_measures_code_not_empty CHECK (btrim(code) <> '')
);

CREATE UNIQUE INDEX unit_measures_code_unique_idx ON public.unit_measures (lower(code));

GRANT SELECT, INSERT, UPDATE ON public.unit_measures TO authenticated;
GRANT ALL ON public.unit_measures TO service_role;
ALTER TABLE public.unit_measures ENABLE ROW LEVEL SECURITY;

CREATE POLICY "unit measures select authenticated"
ON public.unit_measures
FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "unit measures insert admin"
ON public.unit_measures
FOR INSERT
TO authenticated
WITH CHECK (app_private.is_admin());

CREATE POLICY "unit measures update admin"
ON public.unit_measures
FOR UPDATE
TO authenticated
USING (app_private.is_admin())
WITH CHECK (app_private.is_admin());

CREATE TRIGGER trg_unit_measures_updated
BEFORE UPDATE ON public.unit_measures
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

INSERT INTO public.unit_measures (name, code)
SELECT seed.name, seed.code
FROM (
  VALUES
    ('Unidade', 'un'),
    ('Metro', 'm'),
    ('Metro quadrado', 'm2'),
    ('Metro cubico', 'm3'),
    ('Peca', 'pc')
) AS seed(name, code)
WHERE NOT EXISTS (
  SELECT 1 FROM public.unit_measures u WHERE lower(u.code) = lower(seed.code)
);

ALTER TABLE public.products
  ADD COLUMN unit_measure_id UUID,
  ADD COLUMN image_path TEXT,
  ADD COLUMN active BOOLEAN NOT NULL DEFAULT false;

UPDATE public.products
SET unit_measure_id = (SELECT id FROM public.unit_measures WHERE code = 'un' LIMIT 1)
WHERE unit_measure_id IS NULL;

ALTER TABLE public.products
  ADD CONSTRAINT products_unit_measure_id_fkey
    FOREIGN KEY (unit_measure_id) REFERENCES public.unit_measures(id) ON DELETE RESTRICT,
  ADD CONSTRAINT products_unit_required_for_active
    CHECK (active = false OR unit_measure_id IS NOT NULL),
  ADD CONSTRAINT products_price_positive_for_active
    CHECK (active = false OR price > 0),
  ADD CONSTRAINT products_image_required_for_active
    CHECK (active = false OR (image_path IS NOT NULL AND btrim(image_path) <> '')),
  ADD CONSTRAINT products_name_required_for_active
    CHECK (active = false OR btrim(name) <> '');

CREATE INDEX products_active_idx ON public.products(active);
CREATE INDEX products_unit_measure_idx ON public.products(unit_measure_id);

DROP POLICY IF EXISTS "auth all products" ON public.products;

CREATE POLICY "products select authenticated"
ON public.products
FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "products insert admin"
ON public.products
FOR INSERT
TO authenticated
WITH CHECK (app_private.is_admin());

CREATE POLICY "products update admin"
ON public.products
FOR UPDATE
TO authenticated
USING (app_private.is_admin())
WITH CHECK (app_private.is_admin());

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'product-images',
  'product-images',
  false,
  6291456,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE
SET
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

CREATE POLICY "product images select authenticated"
ON storage.objects
FOR SELECT
TO authenticated
USING (bucket_id = 'product-images');

CREATE POLICY "product images insert admin"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'product-images' AND app_private.is_admin());

CREATE POLICY "product images update admin"
ON storage.objects
FOR UPDATE
TO authenticated
USING (bucket_id = 'product-images' AND app_private.is_admin())
WITH CHECK (bucket_id = 'product-images' AND app_private.is_admin());
