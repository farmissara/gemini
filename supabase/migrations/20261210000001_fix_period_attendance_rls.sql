BEGIN;

-- Period-attendance writes are school-scoped staff operations.
-- Keep the policy independent of LMS course assignment and role-permission
-- configuration, both of which can block legitimate roll-call writes.
DO $$
BEGIN
    IF to_regclass('public.period_attendance') IS NOT NULL THEN
        EXECUTE 'DROP POLICY IF EXISTS "School staff manage period attendance" ON public.period_attendance';
        EXECUTE 'CREATE POLICY "School staff manage period attendance"
            ON public.period_attendance
            FOR ALL
            USING (
                public.has_school_role(
                    school_id,
                    ARRAY[''super_admin'', ''admin'', ''teacher'']
                )
            )
            WITH CHECK (
                public.has_school_role(
                    school_id,
                    ARRAY[''super_admin'', ''admin'', ''teacher'']
                )
            )';
    END IF;
END $$;

NOTIFY pgrst, 'reload schema';

COMMIT;
