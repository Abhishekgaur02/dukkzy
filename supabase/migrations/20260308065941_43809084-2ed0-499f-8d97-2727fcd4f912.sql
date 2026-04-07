ALTER TABLE public.user_profiles ADD COLUMN IF NOT EXISTS is_suspended boolean NOT NULL DEFAULT false;
ALTER TABLE public.stores ADD COLUMN IF NOT EXISTS is_suspended boolean NOT NULL DEFAULT false;