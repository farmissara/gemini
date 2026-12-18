BEGIN;

-- Allow parents linked to target_student_ids to read their child's emergency incidents
DROP POLICY IF EXISTS "Emergency parents can read child incidents" ON public.emergency_incidents;
CREATE POLICY "Emergency parents can read child incidents"
    ON public.emergency_incidents
    FOR SELECT
    USING (
        EXISTS (
            SELECT 1
            FROM public.user_profiles profile
            WHERE profile.id = auth.uid()
              AND profile.status = 'active'
              AND profile.role = 'parent'
              AND profile.school_id = emergency_incidents.school_id
              AND (
                  (
                      profile.student_id IS NOT NULL
                      AND profile.student_id = ANY (emergency_incidents.target_student_ids)
                  )
                  OR EXISTS (
                      SELECT 1
                      FROM public.parent_student_links link
                      WHERE link.profile_id = auth.uid()
                        AND link.school_id = emergency_incidents.school_id
                        AND link.student_id = ANY (emergency_incidents.target_student_ids)
                  )
              )
        )
    );

-- Allow original reporter to cancel their own incident while it is still open
DROP POLICY IF EXISTS "Emergency reporters can cancel own open incident" ON public.emergency_incidents;
CREATE POLICY "Emergency reporters can cancel own open incident"
    ON public.emergency_incidents
    FOR UPDATE
    USING (
        reporter_user_id = auth.uid()
        AND status = 'open'
    )
    WITH CHECK (
        reporter_user_id = auth.uid()
        AND status = 'cancelled'
    );

-- Guard immutable fields when a non-staff reporter cancels an open emergency incident
CREATE OR REPLACE FUNCTION public.enforce_emergency_incident_update_rules()
RETURNS TRIGGER
LANGUAGE PLPGSQL
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    IF public.has_school_role(OLD.school_id, ARRAY['super_admin', 'admin', 'teacher']) THEN
        RETURN NEW;
    END IF;

    IF auth.uid() IS DISTINCT FROM OLD.reporter_user_id THEN
        RAISE EXCEPTION 'Only assigned school staff or the original reporter can update this incident';
    END IF;

    IF OLD.status <> 'open' OR NEW.status <> 'cancelled' THEN
        RAISE EXCEPTION 'Reporters can only cancel an open emergency incident';
    END IF;

    IF NEW.id IS DISTINCT FROM OLD.id
        OR NEW.school_id IS DISTINCT FROM OLD.school_id
        OR NEW.reporter_user_id IS DISTINCT FROM OLD.reporter_user_id
        OR NEW.reporter_name IS DISTINCT FROM OLD.reporter_name
        OR NEW.reporter_role IS DISTINCT FROM OLD.reporter_role
        OR NEW.incident_type IS DISTINCT FROM OLD.incident_type
        OR NEW.latitude IS DISTINCT FROM OLD.latitude
        OR NEW.longitude IS DISTINCT FROM OLD.longitude
        OR NEW.location_accuracy_meters IS DISTINCT FROM OLD.location_accuracy_meters
        OR NEW.location_error IS DISTINCT FROM OLD.location_error
        OR NEW.target_user_ids IS DISTINCT FROM OLD.target_user_ids
        OR NEW.target_student_ids IS DISTINCT FROM OLD.target_student_ids
        OR NEW.evidence_paths IS DISTINCT FROM OLD.evidence_paths
        OR NEW.evidence_types IS DISTINCT FROM OLD.evidence_types
        OR NEW.created_at IS DISTINCT FROM OLD.created_at
        OR NEW.acknowledged_at IS DISTINCT FROM OLD.acknowledged_at
        OR NEW.acknowledged_by IS DISTINCT FROM OLD.acknowledged_by THEN
        RAISE EXCEPTION 'Reporters cannot modify immutable emergency incident fields';
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_emergency_incident_update_rules ON public.emergency_incidents;
CREATE TRIGGER trg_enforce_emergency_incident_update_rules
    BEFORE UPDATE ON public.emergency_incidents
    FOR EACH ROW
    EXECUTE FUNCTION public.enforce_emergency_incident_update_rules();

-- Enable Supabase Realtime events for emergency_incidents
ALTER TABLE public.emergency_incidents REPLICA IDENTITY FULL;

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
        IF NOT EXISTS (
            SELECT 1
            FROM pg_publication_tables
            WHERE pubname = 'supabase_realtime'
              AND schemaname = 'public'
              AND tablename = 'emergency_incidents'
        ) THEN
            ALTER PUBLICATION supabase_realtime ADD TABLE public.emergency_incidents;
        END IF;
    END IF;
END $$;

NOTIFY pgrst, 'reload schema';

COMMIT;
