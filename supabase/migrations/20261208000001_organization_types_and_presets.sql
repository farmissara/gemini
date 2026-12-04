-- =========================================================================
-- BaanPakKru / OrgVerse: Multi-Organization Types, Auto-Presets & RPC Updates
-- Idempotent migration (safe to run multiple times in Supabase SQL Editor)
-- =========================================================================

BEGIN;

-- 1. Add organization_type column + CHECK constraint on public.schools
ALTER TABLE public.schools
  ADD COLUMN IF NOT EXISTS organization_type TEXT NOT NULL DEFAULT 'school';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'schools_organization_type_check'
      AND conrelid = 'public.schools'::regclass
  ) THEN
    ALTER TABLE public.schools
      ADD CONSTRAINT schools_organization_type_check
      CHECK (organization_type IN ('school', 'training_center', 'company', 'government'));
  END IF;
END $$;

-- 2. Update auth signup trigger to validate organization_type and seed default presets
CREATE OR REPLACE FUNCTION public.handle_auth_user_signup()
RETURNS TRIGGER
LANGUAGE PLPGSQL
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  signup_type TEXT := NEW.raw_user_meta_data ->> 'signup_type';
  invitation_id UUID;
  student_inv public.student_account_invitations%ROWTYPE;
  staff_inv public.staff_parent_invitations%ROWTYPE;
  student_record public.students%ROWTYPE;
  new_school_id TEXT;
  school_name_th TEXT := NULLIF(BTRIM(NEW.raw_user_meta_data ->> 'school_name_th'), '');
  school_name_en TEXT := NULLIF(BTRIM(NEW.raw_user_meta_data ->> 'school_name_en'), '');
  school_type TEXT := COALESCE(NEW.raw_user_meta_data ->> 'school_type', 'public');
  org_type TEXT := COALESCE(NULLIF(BTRIM(NEW.raw_user_meta_data ->> 'organization_type'), ''), 'school');
  school_province TEXT := NULLIF(BTRIM(NEW.raw_user_meta_data ->> 'school_province'), '');
  school_slug TEXT;
  school_status TEXT;
  initial_flags JSONB := '{}'::jsonb;
BEGIN
  IF signup_type IS NULL THEN
    RETURN NEW;
  END IF;

  IF signup_type = 'school_admin' THEN
    IF school_name_th IS NULL OR school_province IS NULL THEN
      RAISE EXCEPTION 'School name and province are required';
    END IF;
    IF school_type NOT IN ('public', 'private', 'international', 'demonstration') THEN
      RAISE EXCEPTION 'Invalid school type';
    END IF;
    IF org_type NOT IN ('school', 'training_center', 'company', 'government') THEN
      RAISE EXCEPTION 'Invalid organization type';
    END IF;

    IF org_type = 'training_center' THEN
      initial_flags := jsonb_build_object(
        'tier', 'level_1',
        'parent_portal', false,
        'behavior_sdq', false,
        'infirmary', false,
        'school_farm', false,
        'boss_raid', false
      );
    ELSIF org_type IN ('company', 'government') THEN
      initial_flags := jsonb_build_object(
        'tier', 'level_1',
        'parent_portal', false,
        'behavior_sdq', false,
        'infirmary', false,
        'subject_labs', false,
        'games_3d', false,
        'boss_raid', false,
        'study_streak', false,
        'school_farm', false,
        'hall_of_fame', false,
        'socratic_tutor', false,
        'realworld_quests', false,
        'career_quest', false
      );
    ELSE
      initial_flags := '{}'::jsonb;
    END IF;

    new_school_id := 'school-' || NEW.id::TEXT;
    school_slug := TRIM(BOTH '-' FROM REGEXP_REPLACE(
      LOWER(COALESCE(school_name_en, 'school')),
      '[^a-z0-9]+',
      '-',
      'g'
    ));
    IF school_slug = '' THEN
      school_slug := 'school';
    END IF;
    school_slug := school_slug || '-' || REPLACE(NEW.id::TEXT, '-', '');
    school_status := CASE WHEN NEW.email_confirmed_at IS NOT NULL THEN 'active' ELSE 'pending' END;

    INSERT INTO public.schools (
      id, code, name_th, name_en, slug, type, organization_type, province, email, phone, status, feature_flags
    ) VALUES (
      new_school_id,
      'EDU-' || UPPER(REPLACE(NEW.id::TEXT, '-', '')),
      school_name_th,
      COALESCE(school_name_en, school_name_th),
      school_slug,
      school_type,
      org_type,
      school_province,
      NEW.email,
      NULLIF(BTRIM(NEW.raw_user_meta_data ->> 'phone'), ''),
      school_status,
      initial_flags
    );

    INSERT INTO public.user_profiles (
      id, school_id, role, full_name_th, full_name_en, phone, status
    ) VALUES (
      NEW.id,
      new_school_id,
      'admin',
      COALESCE(NULLIF(BTRIM(NEW.raw_user_meta_data ->> 'full_name_th'), ''), school_name_th),
      COALESCE(NULLIF(BTRIM(NEW.raw_user_meta_data ->> 'full_name_en'), ''), school_name_en, school_name_th),
      NULLIF(BTRIM(NEW.raw_user_meta_data ->> 'phone'), ''),
      school_status
    );
  ELSIF signup_type = 'student_invite' THEN
    BEGIN
      invitation_id := (NEW.raw_user_meta_data ->> 'invitation_id')::UUID;
    EXCEPTION WHEN invalid_text_representation THEN
      RAISE EXCEPTION 'Invalid student invitation';
    END;

    SELECT *
    INTO student_inv
    FROM public.student_account_invitations
    WHERE id = invitation_id
    FOR UPDATE;

    IF NOT FOUND
       OR student_inv.accepted_at IS NOT NULL
       OR student_inv.expires_at <= NOW()
       OR LOWER(student_inv.invited_email) <> LOWER(COALESCE(NEW.email, '')) THEN
      RAISE EXCEPTION 'Student invitation is invalid or expired';
    END IF;

    SELECT *
    INTO student_record
    FROM public.students
    WHERE id = student_inv.student_id
      AND school_id = student_inv.school_id;

    IF NOT FOUND OR NOT EXISTS (
      SELECT 1 FROM public.schools
      WHERE id = student_inv.school_id AND status = 'active'
    ) THEN
      RAISE EXCEPTION 'Student or school is no longer active';
    END IF;

    INSERT INTO public.user_profiles (
      id, school_id, role, student_id, full_name_th, full_name_en, avatar_url, status
    ) VALUES (
      NEW.id,
      student_inv.school_id,
      'student',
      student_inv.student_id,
      CONCAT_WS(' ', student_record.first_name_th, student_record.last_name_th),
      CONCAT_WS(' ', student_record.first_name_en, student_record.last_name_en),
      COALESCE(student_record.avatar_url, ''),
      CASE WHEN NEW.email_confirmed_at IS NULL THEN 'pending' ELSE 'active' END
    );

    UPDATE public.student_account_invitations
    SET accepted_at = NOW(), accepted_by = NEW.id
    WHERE id = student_inv.id;
  ELSIF signup_type IN ('teacher_invite', 'parent_invite') THEN
    BEGIN
      invitation_id := (NEW.raw_user_meta_data ->> 'invitation_id')::UUID;
    EXCEPTION WHEN invalid_text_representation THEN
      RAISE EXCEPTION 'Invalid staff/parent invitation';
    END;

    SELECT *
    INTO staff_inv
    FROM public.staff_parent_invitations
    WHERE id = invitation_id
    FOR UPDATE;

    IF NOT FOUND
       OR staff_inv.accepted_at IS NOT NULL
       OR staff_inv.expires_at <= NOW()
       OR LOWER(staff_inv.invited_email) <> LOWER(COALESCE(NEW.email, '')) THEN
      RAISE EXCEPTION 'Staff/Parent invitation is invalid or expired';
    END IF;

    IF NOT EXISTS (
      SELECT 1 FROM public.schools
      WHERE id = staff_inv.school_id AND status = 'active'
    ) THEN
      RAISE EXCEPTION 'School is no longer active';
    END IF;

    INSERT INTO public.user_profiles (
      id, school_id, role, full_name_th, full_name_en, status
    ) VALUES (
      NEW.id,
      staff_inv.school_id,
      staff_inv.invite_role,
      COALESCE(NULLIF(BTRIM(staff_inv.full_name_th), ''), NEW.email),
      COALESCE(NULLIF(BTRIM(staff_inv.full_name_en), ''), NULLIF(BTRIM(staff_inv.full_name_th), ''), NEW.email),
      CASE WHEN NEW.email_confirmed_at IS NULL THEN 'pending' ELSE 'active' END
    );

    IF staff_inv.invite_role = 'parent' AND staff_inv.student_id IS NOT NULL THEN
      INSERT INTO public.parent_student_links (profile_id, school_id, student_id)
      VALUES (NEW.id, staff_inv.school_id, staff_inv.student_id)
      ON CONFLICT DO NOTHING;
    END IF;

    UPDATE public.staff_parent_invitations
    SET accepted_at = NOW(), accepted_by = NEW.id
    WHERE id = staff_inv.id;
  ELSE
    RAISE EXCEPTION 'Invalid account registration type';
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.handle_auth_user_signup() FROM PUBLIC, anon, authenticated;

-- 3. Return organization_type from public portal lookup RPC
DROP FUNCTION IF EXISTS public.get_school_login_portal_info(TEXT, TEXT, TEXT);

CREATE FUNCTION public.get_school_login_portal_info(
  lookup_school_id TEXT DEFAULT NULL,
  lookup_school_code TEXT DEFAULT NULL,
  lookup_slug TEXT DEFAULT NULL
)
RETURNS TABLE (
  id TEXT,
  code TEXT,
  name_th TEXT,
  name_en TEXT,
  slug TEXT,
  organization_type TEXT,
  logo_url TEXT,
  primary_color TEXT,
  student_login_identifier_type TEXT,
  custom_login_slug TEXT,
  student_default_password_type TEXT,
  student_default_password_note TEXT,
  student_id_min_length INTEGER,
  student_id_max_length INTEGER,
  student_id_digits_only BOOLEAN,
  student_id_example TEXT,
  student_short_id_password_prefix TEXT
)
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT
    s.id::TEXT,
    s.code,
    s.name_th,
    s.name_en,
    s.slug,
    COALESCE(s.organization_type, 'school'),
    s.logo_url,
    s.primary_color,
    COALESCE(s.student_login_identifier_type, 'both'),
    s.custom_login_slug,
    COALESCE(s.student_default_password_type, 'student_id'),
    s.student_default_password_note,
    COALESCE(s.student_id_min_length, 4),
    COALESCE(s.student_id_max_length, 12),
    COALESCE(s.student_id_digits_only, FALSE),
    NULLIF(BTRIM(s.student_id_example), ''),
    NULLIF(BTRIM(s.student_short_id_password_prefix), '')
  FROM public.schools s
  WHERE s.status = 'active'
    AND (
      (lookup_school_id IS NOT NULL AND s.id::TEXT = lookup_school_id)
      OR (lookup_school_code IS NOT NULL AND LOWER(s.code) = LOWER(lookup_school_code))
      OR (lookup_slug IS NOT NULL AND (
        LOWER(COALESCE(s.custom_login_slug, '')) = LOWER(lookup_slug)
        OR LOWER(s.slug) = LOWER(lookup_slug)
      ))
    )
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.get_school_login_portal_info(TEXT, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_school_login_portal_info(TEXT, TEXT, TEXT) TO anon, authenticated;

-- 4. Return organization_type from Super Admin pending registrations RPC
DROP FUNCTION IF EXISTS public.list_pending_school_registrations();

CREATE FUNCTION public.list_pending_school_registrations()
RETURNS TABLE (
  user_id UUID,
  school_id TEXT,
  email TEXT,
  full_name_th TEXT,
  full_name_en TEXT,
  school_name_th TEXT,
  school_name_en TEXT,
  organization_type TEXT,
  province TEXT,
  registration_created_at TIMESTAMPTZ,
  email_confirmed BOOLEAN
)
LANGUAGE PLPGSQL
STABLE
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM public.user_profiles actor
    WHERE actor.id = auth.uid()
      AND actor.role = 'super_admin'
      AND actor.status = 'active'
  ) THEN
    RAISE EXCEPTION 'Active Super Admin access required' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT
    profile.id,
    school.id,
    account.email::TEXT,
    profile.full_name_th,
    profile.full_name_en,
    school.name_th,
    school.name_en,
    COALESCE(school.organization_type, 'school'),
    school.province,
    account.created_at,
    account.email_confirmed_at IS NOT NULL
  FROM public.user_profiles profile
  JOIN public.schools school ON school.id = profile.school_id
  JOIN auth.users account ON account.id = profile.id
  WHERE profile.role = 'admin'
    AND profile.status = 'pending'
    AND school.status = 'pending'
  ORDER BY account.created_at;
END;
$$;

REVOKE ALL ON FUNCTION public.list_pending_school_registrations() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.list_pending_school_registrations() TO authenticated;

NOTIFY pgrst, 'reload schema';

COMMIT;
