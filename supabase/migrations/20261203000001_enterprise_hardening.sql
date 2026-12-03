BEGIN;

-- Enterprise Hardening Migration:
-- 1. Distributed scheduler leader locks (multi-instance cron deduplication)
-- 2. Idempotent payment webhook events
-- 3. Notification delivery audit logs
-- 4. Optimistic updated_at stamps and composite pagination indexes

CREATE TABLE IF NOT EXISTS public.system_scheduler_locks (
  lock_name TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.system_scheduler_locks ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.system_scheduler_locks FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.system_scheduler_locks TO service_role;

CREATE OR REPLACE FUNCTION public.claim_scheduler_lock(
  p_lock_name TEXT,
  p_owner_id TEXT,
  p_ttl_seconds INTEGER DEFAULT 120
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_expires_at TIMESTAMPTZ := now() + make_interval(secs => GREATEST(5, LEAST(3600, COALESCE(p_ttl_seconds, 120))));
  v_owner TEXT;
BEGIN
  INSERT INTO public.system_scheduler_locks (lock_name, owner_id, expires_at, updated_at)
  VALUES (p_lock_name, p_owner_id, v_expires_at, now())
  ON CONFLICT (lock_name) DO UPDATE
    SET owner_id = EXCLUDED.owner_id,
        expires_at = EXCLUDED.expires_at,
        updated_at = now()
    WHERE public.system_scheduler_locks.expires_at <= now()
       OR public.system_scheduler_locks.owner_id = EXCLUDED.owner_id
  RETURNING owner_id INTO v_owner;

  RETURN v_owner = p_owner_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.release_scheduler_lock(
  p_lock_name TEXT,
  p_owner_id TEXT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_deleted INTEGER;
BEGIN
  DELETE FROM public.system_scheduler_locks
  WHERE lock_name = p_lock_name AND owner_id = p_owner_id;
  GET DIAGNOSTICS v_deleted = ROW_COUNT;
  RETURN v_deleted > 0;
END;
$$;

REVOKE ALL ON FUNCTION public.claim_scheduler_lock(TEXT, TEXT, INTEGER) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.release_scheduler_lock(TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_scheduler_lock(TEXT, TEXT, INTEGER) TO service_role;
GRANT EXECUTE ON FUNCTION public.release_scheduler_lock(TEXT, TEXT) TO service_role;

CREATE TABLE IF NOT EXISTS public.payment_webhook_events (
  event_id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL,
  school_id TEXT NOT NULL,
  provider TEXT NOT NULL DEFAULT 'promptpay_gateway',
  amount_thb NUMERIC,
  status TEXT NOT NULL DEFAULT 'processed',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_payment_webhook_events_order
  ON public.payment_webhook_events (school_id, order_id);

ALTER TABLE public.payment_webhook_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.payment_webhook_events FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.payment_webhook_events TO service_role;

CREATE TABLE IF NOT EXISTS public.notification_delivery_logs (
  id BIGSERIAL PRIMARY KEY,
  school_id TEXT NOT NULL,
  channel TEXT NOT NULL CHECK (channel IN ('web_push', 'email_fallback')),
  category TEXT NOT NULL DEFAULT 'system',
  attempted_count INTEGER NOT NULL DEFAULT 0,
  delivered_count INTEGER NOT NULL DEFAULT 0,
  failed_count INTEGER NOT NULL DEFAULT 0,
  error_summary TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_notification_delivery_logs_school_created
  ON public.notification_delivery_logs (school_id, created_at DESC);

ALTER TABLE public.notification_delivery_logs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.notification_delivery_logs FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.notification_delivery_logs TO authenticated;
GRANT ALL ON TABLE public.notification_delivery_logs TO service_role;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'notification_delivery_logs'
      AND policyname = 'School admins read notification delivery logs'
  ) THEN
    CREATE POLICY "School admins read notification delivery logs"
      ON public.notification_delivery_logs
      FOR SELECT
      TO authenticated
      USING (
        EXISTS (
          SELECT 1
          FROM public.user_profiles up
          WHERE up.id = auth.uid()
            AND up.status = 'active'
            AND (
              up.role = 'super_admin'
              OR (up.role IN ('admin', 'teacher') AND up.school_id = notification_delivery_logs.school_id)
            )
        )
      );
  END IF;
END $$;

-- Optimistic updated_at timestamps for concurrent staff editing tables
CREATE OR REPLACE FUNCTION public.touch_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

ALTER TABLE IF EXISTS public.grades
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT now();

ALTER TABLE IF EXISTS public.timetable_slots
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT now();

DROP TRIGGER IF EXISTS trg_grades_touch_updated_at ON public.grades;
CREATE TRIGGER trg_grades_touch_updated_at
  BEFORE UPDATE ON public.grades
  FOR EACH ROW
  EXECUTE FUNCTION public.touch_updated_at_column();

DROP TRIGGER IF EXISTS trg_timetable_slots_touch_updated_at ON public.timetable_slots;
CREATE TRIGGER trg_timetable_slots_touch_updated_at
  BEFORE UPDATE ON public.timetable_slots
  FOR EACH ROW
  EXECUTE FUNCTION public.touch_updated_at_column();

-- Composite indexes for server-side paginated search and filtering
CREATE INDEX IF NOT EXISTS idx_students_school_grade_room_code
  ON public.students (school_id, grade_level, room, student_id_number);

CREATE INDEX IF NOT EXISTS idx_attendance_school_date_time
  ON public.attendance (school_id, date DESC, time DESC);

CREATE INDEX IF NOT EXISTS idx_grades_school_year_sem_course
  ON public.grades (school_id, academic_year DESC, semester DESC, course_id);

NOTIFY pgrst, 'reload schema';

COMMIT;
