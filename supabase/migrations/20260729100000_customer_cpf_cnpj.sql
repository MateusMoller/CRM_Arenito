ALTER TABLE public.customers
  DROP CONSTRAINT IF EXISTS customers_cpf_digits,
  DROP CONSTRAINT IF EXISTS customers_cpf_cnpj_digits;

ALTER TABLE public.customers
  ADD CONSTRAINT customers_cpf_cnpj_digits
    CHECK (cpf IS NULL OR cpf ~ '^([0-9]{11}|[0-9]{14})$');

NOTIFY pgrst, 'reload schema';
