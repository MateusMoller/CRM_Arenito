ALTER TABLE public.customers
  ADD COLUMN IF NOT EXISTS cpf TEXT,
  ADD COLUMN IF NOT EXISTS acquisition_source TEXT;

ALTER TABLE public.customers
  DROP CONSTRAINT IF EXISTS customers_cpf_digits,
  DROP CONSTRAINT IF EXISTS customers_cpf_cnpj_digits;

ALTER TABLE public.customers
  ADD CONSTRAINT customers_cpf_cnpj_digits
    CHECK (cpf IS NULL OR cpf ~ '^([0-9]{11}|[0-9]{14})$');

CREATE UNIQUE INDEX IF NOT EXISTS customers_cpf_unique
  ON public.customers(cpf)
  WHERE cpf IS NOT NULL;

CREATE INDEX IF NOT EXISTS customers_acquisition_source_idx
  ON public.customers(acquisition_source);

NOTIFY pgrst, 'reload schema';
