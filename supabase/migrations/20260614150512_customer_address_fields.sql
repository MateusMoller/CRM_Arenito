ALTER TABLE public.customers
  ADD COLUMN address_street TEXT,
  ADD COLUMN address_number TEXT,
  ADD COLUMN address_complement TEXT,
  ADD COLUMN address_neighborhood TEXT,
  ADD COLUMN address_city TEXT,
  ADD COLUMN address_state TEXT,
  ADD COLUMN address_postal_code TEXT;

CREATE INDEX customers_address_city_idx ON public.customers(address_city);
