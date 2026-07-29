CREATE TABLE IF NOT EXISTS public.whatsapp_blocked_contacts (
  phone TEXT PRIMARY KEY CHECK (phone ~ '^[0-9]+$'),
  reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO public.whatsapp_blocked_contacts (phone, reason)
VALUES
  ('555199859160', 'Contato silenciado/trancado no WhatsApp pessoal'),
  ('5551996017376', 'Contato silenciado/trancado no WhatsApp pessoal')
ON CONFLICT (phone) DO UPDATE
SET reason = EXCLUDED.reason;

ALTER TABLE public.whatsapp_blocked_contacts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "whatsapp blocked contacts select authenticated" ON public.whatsapp_blocked_contacts;
CREATE POLICY "whatsapp blocked contacts select authenticated"
  ON public.whatsapp_blocked_contacts FOR SELECT TO authenticated
  USING (true);

GRANT SELECT ON public.whatsapp_blocked_contacts TO authenticated;
GRANT ALL ON public.whatsapp_blocked_contacts TO service_role;

CREATE OR REPLACE FUNCTION public.normalize_whatsapp_phone(input TEXT)
RETURNS TEXT
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT regexp_replace(coalesce(input, ''), '\D', '', 'g');
$$;

CREATE OR REPLACE FUNCTION public.is_whatsapp_blocked_phone(input TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.whatsapp_blocked_contacts blocked
    WHERE blocked.phone = public.normalize_whatsapp_phone(input)
  );
$$;

CREATE OR REPLACE FUNCTION public.reject_blocked_whatsapp_conversation()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF public.is_whatsapp_blocked_phone(NEW.phone)
    OR public.is_whatsapp_blocked_phone(NEW.normalized_phone)
    OR public.is_whatsapp_blocked_phone(NEW.provider_chat_id)
  THEN
    RAISE EXCEPTION 'Blocked WhatsApp contact cannot be stored'
      USING ERRCODE = '23514';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS reject_blocked_whatsapp_conversation ON public.conversations;
CREATE TRIGGER reject_blocked_whatsapp_conversation
  BEFORE INSERT OR UPDATE ON public.conversations
  FOR EACH ROW
  EXECUTE FUNCTION public.reject_blocked_whatsapp_conversation();

CREATE OR REPLACE FUNCTION public.reject_blocked_whatsapp_message()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.provider_payload IS NOT NULL AND EXISTS (
    SELECT 1
    FROM public.whatsapp_blocked_contacts blocked
    WHERE NEW.provider_payload::text LIKE '%' || blocked.phone || '%'
  ) THEN
    RAISE EXCEPTION 'Blocked WhatsApp message cannot be stored'
      USING ERRCODE = '23514';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS reject_blocked_whatsapp_message ON public.messages;
CREATE TRIGGER reject_blocked_whatsapp_message
  BEFORE INSERT OR UPDATE ON public.messages
  FOR EACH ROW
  EXECUTE FUNCTION public.reject_blocked_whatsapp_message();

DELETE FROM public.conversations
WHERE public.is_whatsapp_blocked_phone(phone)
   OR public.is_whatsapp_blocked_phone(normalized_phone)
   OR public.is_whatsapp_blocked_phone(provider_chat_id);

DELETE FROM public.messages
WHERE provider_payload IS NOT NULL
  AND EXISTS (
    SELECT 1
    FROM public.whatsapp_blocked_contacts blocked
    WHERE provider_payload::text LIKE '%' || blocked.phone || '%'
  );
