BEGIN;

CREATE TABLE IF NOT EXISTS public.timetable_day_overrides (
    id TEXT PRIMARY KEY,
    school_id TEXT NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
    date TEXT NOT NULL CHECK (date ~ '^\d{4}-\d{2}-\d{2}$'),
    is_closed BOOLEAN NOT NULL DEFAULT TRUE,
    substitute_for_weekday TEXT CHECK (
        substitute_for_weekday IS NULL
        OR substitute_for_weekday IN ('mon', 'tue', 'wed', 'thu', 'fri')
    ),
    effective_slot_ids TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    reason TEXT NOT NULL DEFAULT '',
    created_by TEXT,
    approved_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT timetable_day_override_open_requires_substitute
        CHECK (
            is_closed
            OR (
                substitute_for_weekday IS NOT NULL
                AND COALESCE(cardinality(effective_slot_ids), 0) > 0
            )
        )
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_timetable_day_overrides_school_date
    ON public.timetable_day_overrides (school_id, date);

CREATE OR REPLACE FUNCTION public.validate_timetable_day_override()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    invalid_slot_count INTEGER;
BEGIN
    IF NEW.is_closed THEN
        NEW.substitute_for_weekday := NULL;
        NEW.effective_slot_ids := ARRAY[]::TEXT[];
        RETURN NEW;
    END IF;

    IF NEW.substitute_for_weekday IS NULL THEN
        RAISE EXCEPTION 'An open timetable day requires a substitute weekday'
            USING ERRCODE = '23514';
    END IF;

    IF NEW.effective_slot_ids IS NULL
       OR cardinality(NEW.effective_slot_ids) = 0 THEN
        RAISE EXCEPTION 'An open timetable day requires at least one timetable slot'
            USING ERRCODE = '23514';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM unnest(NEW.effective_slot_ids) AS slot_id
        GROUP BY slot_id
        HAVING COUNT(*) > 1
    ) THEN
        RAISE EXCEPTION 'A timetable day override cannot contain duplicate slot IDs'
            USING ERRCODE = '23514';
    END IF;

    SELECT COUNT(*)
      INTO invalid_slot_count
      FROM unnest(NEW.effective_slot_ids) AS slot_id
     WHERE NOT EXISTS (
         SELECT 1
         FROM public.timetable_slots slot
         WHERE slot.id = slot_id
           AND slot.school_id = NEW.school_id
           AND slot.day_of_week = NEW.substitute_for_weekday
     );

    IF invalid_slot_count > 0 THEN
        RAISE EXCEPTION 'Every effective timetable slot must belong to the school and substitute weekday'
            USING ERRCODE = '23503';
    END IF;

    IF NEW.created_by IS NULL THEN
        NEW.created_by := auth.uid()::TEXT;
    END IF;
    IF NEW.approved_at IS NULL THEN
        NEW.approved_at := NOW();
    END IF;
    NEW.updated_at := NOW();

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_validate_timetable_day_override
    ON public.timetable_day_overrides;
CREATE TRIGGER trg_validate_timetable_day_override
    BEFORE INSERT OR UPDATE ON public.timetable_day_overrides
    FOR EACH ROW
    EXECUTE FUNCTION public.validate_timetable_day_override();

ALTER TABLE public.timetable_day_overrides ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "School members read timetable day overrides" ON public.timetable_day_overrides;
CREATE POLICY "School members read timetable day overrides"
    ON public.timetable_day_overrides
    FOR SELECT
    USING (
        public.has_school_role(
            school_id,
            ARRAY['super_admin', 'admin', 'teacher', 'student', 'parent']
        )
    );

DROP POLICY IF EXISTS "School admins manage timetable day overrides" ON public.timetable_day_overrides;
CREATE POLICY "School admins manage timetable day overrides"
    ON public.timetable_day_overrides
    FOR ALL
    USING (
        public.has_school_role(school_id, ARRAY['super_admin', 'admin'])
    )
    WITH CHECK (
        public.has_school_role(school_id, ARRAY['super_admin', 'admin'])
    );

REVOKE ALL ON public.timetable_day_overrides FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.timetable_day_overrides TO authenticated;

NOTIFY pgrst, 'reload schema';

COMMIT;
