-- =========================================================================
-- EduVerse: Freemium Level 1 Default + Package Upgrade Security Guardrails
-- Idempotent migration (safe to run multiple times in Supabase SQL Editor)
-- =========================================================================

BEGIN;

-- 1. Ensure newly registered schools start on Level 1 Free Starter by default
--    and student AI access starts disabled until Level 4 / AI unlock.
ALTER TABLE public.schools
  ALTER COLUMN package_tier SET DEFAULT 'level_1',
  ALTER COLUMN ai_student_enabled SET DEFAULT FALSE;

-- 2. Update default Level 1 catalog entry to Free Starter (0 THB, 200 students)
--    only if it still holds the original default seed values.
UPDATE public.package_catalog
SET
  name_th = 'Level 1 · Free Starter',
  name_en = 'Level 1 · Free Starter',
  audience_th = 'ใช้งานฟรีเริ่มต้นสำหรับโรงเรียนขนาดเล็ก / ทดลองใช้งานจริง',
  audience_en = 'Free forever starter plan for small schools',
  description_th = 'เปิดใช้งานฟรีตลอดชีพ: ทะเบียนนักเรียน (สูงสุด 200 คน), ครู, รายวิชา, ตารางสอน, ปพ.5-ปพ.1, การบ้าน, บัตรนักเรียน และประกาศ',
  yearly_price_thb = 0,
  monthly_price_thb = 0,
  max_students = 200,
  highlight_badge_th = 'ฟรีเริ่มต้น',
  updated_at = NOW()
WHERE id = 'level_1'
  AND yearly_price_thb = 4900
  AND monthly_price_thb = 490;

-- 3. Prevent non-super_admin users from self-upgrading package_tier or
--    unlocking higher-tier modules in public.schools.feature_flags.
--    Note: Super Admin (and service_role / SQL migrations) retain full ability
--    to grant or customize any package tier and modules for any school
--    (e.g. scholarship / underprivileged schools).
CREATE OR REPLACE FUNCTION public.guard_school_package_tier_update()
RETURNS TRIGGER
LANGUAGE PLPGSQL
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_is_super_admin BOOLEAN := FALSE;
  v_old_tier TEXT;
  v_new_tier TEXT;
  v_flag_tier TEXT;
  v_catalog_features JSONB := '{}'::jsonb;
  v_module_keys TEXT[] := ARRAY[
    'students', 'teachers', 'courses', 'timetable', 'gradebook', 'homework',
    'announcements', 'student_id_cards', 'attendance', 'mobile_checkin',
    'behavior_sdq', 'infirmary', 'billing', 'portfolio', 'parent_portal',
    'lms_classroom', 'central_exam_hub', 'executive_warning', 'subject_labs',
    'games_3d', 'boss_raid', 'study_streak', 'hall_of_fame',
    'ai_diagnostic', 'socratic_tutor', 'realworld_quests', 'career_quest'
  ];
  v_key TEXT;
  v_new_val BOOLEAN;
  v_old_val BOOLEAN;
  v_catalog_val BOOLEAN;
  v_has_ai_unlocked BOOLEAN := FALSE;
BEGIN
  -- Allow service_role, database migrations, and internal server triggers
  IF v_uid IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT EXISTS (
    SELECT 1
    FROM public.user_profiles p
    WHERE p.id = v_uid
      AND p.role = 'super_admin'
      AND p.status = 'active'
  ) INTO v_is_super_admin;

  IF v_is_super_admin THEN
    RETURN NEW;
  END IF;

  v_old_tier := CASE LOWER(COALESCE(NULLIF(BTRIM(OLD.package_tier), ''), 'level_1'))
    WHEN 'starter' THEN 'level_1'
    WHEN 'standard' THEN 'level_2'
    WHEN 'pro' THEN 'level_3'
    WHEN 'enterprise' THEN 'level_4'
    ELSE LOWER(COALESCE(NULLIF(BTRIM(OLD.package_tier), ''), 'level_1'))
  END;

  v_new_tier := CASE LOWER(COALESCE(NULLIF(BTRIM(NEW.package_tier), ''), 'level_1'))
    WHEN 'starter' THEN 'level_1'
    WHEN 'standard' THEN 'level_2'
    WHEN 'pro' THEN 'level_3'
    WHEN 'enterprise' THEN 'level_4'
    ELSE LOWER(COALESCE(NULLIF(BTRIM(NEW.package_tier), ''), 'level_1'))
  END;

  IF v_new_tier IS DISTINCT FROM v_old_tier THEN
    RAISE EXCEPTION 'Only super_admin can change school package_tier';
  END IF;

  IF (NEW.feature_flags ? 'tier') AND NULLIF(BTRIM(NEW.feature_flags ->> 'tier'), '') IS NOT NULL THEN
    v_flag_tier := CASE LOWER(BTRIM(NEW.feature_flags ->> 'tier'))
      WHEN 'starter' THEN 'level_1'
      WHEN 'standard' THEN 'level_2'
      WHEN 'pro' THEN 'level_3'
      WHEN 'enterprise' THEN 'level_4'
      ELSE LOWER(BTRIM(NEW.feature_flags ->> 'tier'))
    END;
    IF v_flag_tier IS DISTINCT FROM v_old_tier THEN
      RAISE EXCEPTION 'Only super_admin can change school package tier in feature_flags';
    END IF;
  END IF;

  SELECT COALESCE(pc.features, '{}'::jsonb)
  INTO v_catalog_features
  FROM public.package_catalog pc
  WHERE pc.id = v_old_tier;

  v_catalog_features := COALESCE(v_catalog_features, '{}'::jsonb);

  IF NEW.feature_flags IS DISTINCT FROM OLD.feature_flags THEN
    FOREACH v_key IN ARRAY v_module_keys LOOP
      v_new_val := COALESCE((NEW.feature_flags ->> v_key)::boolean, FALSE);
      IF v_new_val THEN
        v_old_val := COALESCE((OLD.feature_flags ->> v_key)::boolean, FALSE);
        v_catalog_val := COALESCE((v_catalog_features ->> v_key)::boolean, FALSE);
        IF NOT v_old_val AND NOT v_catalog_val THEN
          RAISE EXCEPTION 'Only super_admin can unlock higher-tier module %', v_key;
        END IF;
      END IF;
    END LOOP;
  END IF;

  IF COALESCE(NEW.ai_student_enabled, FALSE) = TRUE
     AND COALESCE(OLD.ai_student_enabled, FALSE) = FALSE THEN
    v_has_ai_unlocked :=
      COALESCE((OLD.feature_flags ->> 'ai_diagnostic')::boolean, (v_catalog_features ->> 'ai_diagnostic')::boolean, FALSE)
      OR COALESCE((OLD.feature_flags ->> 'socratic_tutor')::boolean, (v_catalog_features ->> 'socratic_tutor')::boolean, FALSE)
      OR COALESCE((OLD.feature_flags ->> 'realworld_quests')::boolean, (v_catalog_features ->> 'realworld_quests')::boolean, FALSE)
      OR COALESCE((OLD.feature_flags ->> 'career_quest')::boolean, (v_catalog_features ->> 'career_quest')::boolean, FALSE);
    IF NOT v_has_ai_unlocked THEN
      RAISE EXCEPTION 'AI modules must be unlocked before enabling student AI access';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.guard_school_package_tier_update() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_guard_school_package_tier_update ON public.schools;
CREATE TRIGGER trg_guard_school_package_tier_update
  BEFORE UPDATE ON public.schools
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_school_package_tier_update();

NOTIFY pgrst, 'reload schema';

COMMIT;
