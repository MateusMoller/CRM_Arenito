-- ERP Arenito desktop, fase 0: cadastros base.
-- Evolui o esquema do MVP (CRM_Arenito) sem quebrar o que ele já usa:
-- só adiciona colunas com valor padrão, novas tabelas e uma função de "keepalive".

-- ---------------------------------------------------------------------------
-- CLIENTES: pessoa física ou jurídica, CPF/CNPJ e inativação
-- ---------------------------------------------------------------------------
ALTER TABLE public.customers
  ADD COLUMN IF NOT EXISTS person_type TEXT NOT NULL DEFAULT 'PF',
  ADD COLUMN IF NOT EXISTS document TEXT,
  ADD COLUMN IF NOT EXISTS active BOOLEAN NOT NULL DEFAULT true;

ALTER TABLE public.customers
  ADD CONSTRAINT customers_person_type_check CHECK (person_type IN ('PF', 'PJ')),
  ADD CONSTRAINT customers_document_digits CHECK (document IS NULL OR document ~ '^[0-9]{11}$|^[0-9]{14}$');

CREATE UNIQUE INDEX IF NOT EXISTS customers_document_unique
  ON public.customers(document) WHERE document IS NOT NULL;
CREATE INDEX IF NOT EXISTS customers_active_idx ON public.customers(active);

-- ---------------------------------------------------------------------------
-- PRODUTOS: tipo, medidas, acabamento, preço PJ e estoque mínimo
-- (price continua sendo o preço PF / preço padrão usado pelo MVP)
-- ---------------------------------------------------------------------------
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS code TEXT,
  ADD COLUMN IF NOT EXISTS kind TEXT NOT NULL DEFAULT 'acabado',
  ADD COLUMN IF NOT EXISTS length_cm NUMERIC(10,2),
  ADD COLUMN IF NOT EXISTS width_cm NUMERIC(10,2),
  ADD COLUMN IF NOT EXISTS thickness_cm NUMERIC(10,2),
  ADD COLUMN IF NOT EXISTS finish TEXT,
  ADD COLUMN IF NOT EXISTS m2_per_piece NUMERIC(12,4),
  ADD COLUMN IF NOT EXISTS price_pj NUMERIC(12,2),
  ADD COLUMN IF NOT EXISTS min_stock NUMERIC(14,3) NOT NULL DEFAULT 0;

ALTER TABLE public.products
  ADD CONSTRAINT products_kind_check CHECK (kind IN ('acabado', 'materia_prima', 'subproduto')),
  ADD CONSTRAINT products_dimensions_positive CHECK (
    (length_cm IS NULL OR length_cm > 0)
    AND (width_cm IS NULL OR width_cm > 0)
    AND (thickness_cm IS NULL OR thickness_cm > 0)
    AND (m2_per_piece IS NULL OR m2_per_piece > 0)
  ),
  ADD CONSTRAINT products_price_pj_non_negative CHECK (price_pj IS NULL OR price_pj >= 0),
  ADD CONSTRAINT products_min_stock_non_negative CHECK (min_stock >= 0);

-- Foto e preço > 0 continuam obrigatórios para produto acabado ativo (regra do MVP).
-- Blocos (matéria-prima) não têm preço de venda; blocos e subprodutos não exigem foto.
ALTER TABLE public.products DROP CONSTRAINT IF EXISTS products_image_required_for_active;
ALTER TABLE public.products DROP CONSTRAINT IF EXISTS products_price_positive_for_active;
ALTER TABLE public.products
  ADD CONSTRAINT products_image_required_for_active CHECK (
    active = false OR kind <> 'acabado' OR (image_path IS NOT NULL AND btrim(image_path) <> '')
  ),
  ADD CONSTRAINT products_price_positive_for_active CHECK (
    active = false OR kind = 'materia_prima' OR price > 0
  );

CREATE UNIQUE INDEX IF NOT EXISTS products_code_unique_idx
  ON public.products (lower(code)) WHERE code IS NOT NULL;
CREATE INDEX IF NOT EXISTS products_kind_idx ON public.products(kind);

-- ---------------------------------------------------------------------------
-- FORNECEDORES (pedreiras / blocos)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.suppliers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL CHECK (btrim(name) <> ''),
  document TEXT CHECK (document IS NULL OR document ~ '^[0-9]{11}$|^[0-9]{14}$'),
  phone TEXT,
  email TEXT,
  quarry TEXT,
  notes TEXT,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS suppliers_document_unique
  ON public.suppliers(document) WHERE document IS NOT NULL;

-- ---------------------------------------------------------------------------
-- LOCAIS DE ESTOQUE
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.stock_locations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL CHECK (btrim(name) <> ''),
  description TEXT,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS stock_locations_name_unique
  ON public.stock_locations (lower(name));

INSERT INTO public.stock_locations (name, description)
SELECT seed.name, seed.description
FROM (VALUES
  ('Pátio de blocos', 'Blocos brutos aguardando corte'),
  ('Barracão', 'Peças em produção e acabadas'),
  ('Expedição', 'Peças separadas e paletizadas para entrega')
) AS seed(name, description)
WHERE NOT EXISTS (
  SELECT 1 FROM public.stock_locations l WHERE lower(l.name) = lower(seed.name)
);

-- ---------------------------------------------------------------------------
-- MÁQUINAS
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.machines (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL CHECK (btrim(name) <> ''),
  kind TEXT NOT NULL DEFAULT 'outra'
    CHECK (kind IN ('serra', 'esquadrejadeira', 'apicoadora', 'polidora', 'outra')),
  notes TEXT,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- Permissões das novas tabelas: todos leem, só ADMIN grava (mesmo padrão do catálogo)
-- ---------------------------------------------------------------------------
DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['suppliers', 'stock_locations', 'machines'] LOOP
    EXECUTE format('GRANT SELECT, INSERT, UPDATE ON public.%I TO authenticated', t);
    EXECUTE format('GRANT ALL ON public.%I TO service_role', t);
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('CREATE POLICY "%s select authenticated" ON public.%I FOR SELECT TO authenticated USING (true)', t, t);
    EXECUTE format('CREATE POLICY "%s insert admin" ON public.%I FOR INSERT TO authenticated WITH CHECK (app_private.is_admin())', t, t);
    EXECUTE format('CREATE POLICY "%s update admin" ON public.%I FOR UPDATE TO authenticated USING (app_private.is_admin()) WITH CHECK (app_private.is_admin())', t, t);
    EXECUTE format('CREATE TRIGGER trg_%s_updated BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at()', t, t);
  END LOOP;
END $$;

-- ---------------------------------------------------------------------------
-- KEEPALIVE: chamada leve usada pela tarefa agendada que evita a pausa
-- do plano gratuito do Supabase (projeto pausa após 1 semana sem uso).
-- Não lê nenhum dado; só confirma que o banco respondeu.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.keepalive()
RETURNS TIMESTAMPTZ
LANGUAGE sql
STABLE
SET search_path = public
AS $$ SELECT now(); $$;

REVOKE ALL ON FUNCTION public.keepalive() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.keepalive() TO anon, authenticated;
