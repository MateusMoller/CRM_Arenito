ALTER TABLE public.conversations
  ADD COLUMN IF NOT EXISTS profile_name TEXT,
  ADD COLUMN IF NOT EXISTS profile_picture_url TEXT;

