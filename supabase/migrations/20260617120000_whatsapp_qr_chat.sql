DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'whatsapp_session_status') THEN
    EXECUTE 'CREATE TYPE public.whatsapp_session_status AS ENUM (''disconnected'', ''qr_pending'', ''connected'', ''reconnecting'', ''failed'')';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'whatsapp_qr_attempt_status') THEN
    EXECUTE 'CREATE TYPE public.whatsapp_qr_attempt_status AS ENUM (''pending'', ''scanned'', ''expired'', ''cancelled'', ''failed'')';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'whatsapp_message_type') THEN
    EXECUTE 'CREATE TYPE public.whatsapp_message_type AS ENUM (''text'', ''image'', ''audio'', ''document'')';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'whatsapp_message_status') THEN
    EXECUTE 'CREATE TYPE public.whatsapp_message_status AS ENUM (''received'', ''pending'', ''sent'', ''failed'')';
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS public.whatsapp_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  instance_name TEXT NOT NULL UNIQUE,
  status public.whatsapp_session_status NOT NULL DEFAULT 'disconnected',
  provider TEXT NOT NULL DEFAULT 'evolution_api',
  phone TEXT,
  last_qr_at TIMESTAMPTZ,
  connected_at TIMESTAMPTZ,
  disconnected_at TIMESTAMPTZ,
  last_error TEXT,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.whatsapp_qr_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES public.whatsapp_sessions(id) ON DELETE CASCADE,
  status public.whatsapp_qr_attempt_status NOT NULL DEFAULT 'pending',
  qr_payload TEXT,
  pairing_code TEXT,
  expires_at TIMESTAMPTZ,
  attempt_count INTEGER NOT NULL DEFAULT 1 CHECK (attempt_count > 0),
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.conversations
  ADD COLUMN IF NOT EXISTS display_name TEXT,
  ADD COLUMN IF NOT EXISTS normalized_phone TEXT,
  ADD COLUMN IF NOT EXISTS unread_count INTEGER NOT NULL DEFAULT 0 CHECK (unread_count >= 0),
  ADD COLUMN IF NOT EXISTS last_message_preview TEXT,
  ADD COLUMN IF NOT EXISTS last_message_type public.whatsapp_message_type NOT NULL DEFAULT 'text',
  ADD COLUMN IF NOT EXISTS provider_chat_id TEXT,
  ADD COLUMN IF NOT EXISTS linked_at TIMESTAMPTZ;

UPDATE public.conversations
  SET normalized_phone = regexp_replace(phone, '\D', '', 'g')
  WHERE normalized_phone IS NULL;

ALTER TABLE public.conversations
  ALTER COLUMN normalized_phone SET NOT NULL;

ALTER TABLE public.messages
  ADD COLUMN IF NOT EXISTS message_type public.whatsapp_message_type NOT NULL DEFAULT 'text',
  ADD COLUMN IF NOT EXISTS status public.whatsapp_message_status NOT NULL DEFAULT 'received',
  ADD COLUMN IF NOT EXISTS provider_payload JSONB,
  ADD COLUMN IF NOT EXISTS sent_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS delivered_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS failed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS failure_reason TEXT;

CREATE TABLE IF NOT EXISTS public.message_attachments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id UUID NOT NULL REFERENCES public.messages(id) ON DELETE CASCADE,
  media_type public.whatsapp_message_type NOT NULL CHECK (media_type IN ('image', 'audio', 'document')),
  file_name TEXT,
  mime_type TEXT,
  size_bytes BIGINT CHECK (size_bytes IS NULL OR size_bytes >= 0),
  provider_media_id TEXT,
  storage_path TEXT,
  external_url TEXT,
  caption TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS whatsapp_sessions_status_idx ON public.whatsapp_sessions(status);
CREATE INDEX IF NOT EXISTS whatsapp_qr_attempts_session_idx
  ON public.whatsapp_qr_attempts(session_id, created_at DESC);
CREATE INDEX IF NOT EXISTS whatsapp_qr_attempts_pending_idx
  ON public.whatsapp_qr_attempts(session_id)
  WHERE status = 'pending';
CREATE UNIQUE INDEX IF NOT EXISTS conversations_normalized_phone_unique
  ON public.conversations(normalized_phone);
CREATE INDEX IF NOT EXISTS conversations_provider_chat_idx ON public.conversations(provider_chat_id);
CREATE UNIQUE INDEX IF NOT EXISTS messages_external_id_unique
  ON public.messages(external_id)
  WHERE external_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS messages_status_idx ON public.messages(status);
CREATE INDEX IF NOT EXISTS message_attachments_message_idx ON public.message_attachments(message_id);

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_whatsapp_sessions_updated ON public.whatsapp_sessions;
CREATE TRIGGER trg_whatsapp_sessions_updated
BEFORE UPDATE ON public.whatsapp_sessions
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_whatsapp_qr_attempts_updated ON public.whatsapp_qr_attempts;
CREATE TRIGGER trg_whatsapp_qr_attempts_updated
BEFORE UPDATE ON public.whatsapp_qr_attempts
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

GRANT SELECT, INSERT, UPDATE, DELETE ON public.whatsapp_sessions TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.whatsapp_qr_attempts TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.message_attachments TO authenticated;
GRANT ALL ON public.whatsapp_sessions TO service_role;
GRANT ALL ON public.whatsapp_qr_attempts TO service_role;
GRANT ALL ON public.message_attachments TO service_role;

ALTER TABLE public.whatsapp_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.whatsapp_qr_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.message_attachments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "whatsapp sessions select authenticated" ON public.whatsapp_sessions;
CREATE POLICY "whatsapp sessions select authenticated"
  ON public.whatsapp_sessions FOR SELECT TO authenticated
  USING (true);

DROP POLICY IF EXISTS "whatsapp sessions insert admin" ON public.whatsapp_sessions;
CREATE POLICY "whatsapp sessions insert admin"
  ON public.whatsapp_sessions FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'ADMIN'
    )
  );

DROP POLICY IF EXISTS "whatsapp sessions update admin" ON public.whatsapp_sessions;
CREATE POLICY "whatsapp sessions update admin"
  ON public.whatsapp_sessions FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'ADMIN'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'ADMIN'
    )
  );

DROP POLICY IF EXISTS "whatsapp qr attempts select authenticated" ON public.whatsapp_qr_attempts;
CREATE POLICY "whatsapp qr attempts select authenticated"
  ON public.whatsapp_qr_attempts FOR SELECT TO authenticated
  USING (true);

DROP POLICY IF EXISTS "whatsapp qr attempts insert admin" ON public.whatsapp_qr_attempts;
CREATE POLICY "whatsapp qr attempts insert admin"
  ON public.whatsapp_qr_attempts FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'ADMIN'
    )
  );

DROP POLICY IF EXISTS "whatsapp qr attempts update admin" ON public.whatsapp_qr_attempts;
CREATE POLICY "whatsapp qr attempts update admin"
  ON public.whatsapp_qr_attempts FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'ADMIN'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'ADMIN'
    )
  );

DROP POLICY IF EXISTS "message attachments select authenticated" ON public.message_attachments;
CREATE POLICY "message attachments select authenticated"
  ON public.message_attachments FOR SELECT TO authenticated
  USING (true);

DROP POLICY IF EXISTS "message attachments insert authenticated" ON public.message_attachments;
CREATE POLICY "message attachments insert authenticated"
  ON public.message_attachments FOR INSERT TO authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "message attachments update authenticated" ON public.message_attachments;
CREATE POLICY "message attachments update authenticated"
  ON public.message_attachments FOR UPDATE TO authenticated
  USING (true)
  WITH CHECK (true);
