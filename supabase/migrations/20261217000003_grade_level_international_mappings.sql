ALTER TABLE public.schools
  ADD COLUMN IF NOT EXISTS grade_level_international_mappings JSONB NOT NULL DEFAULT '{}'::jsonb;
