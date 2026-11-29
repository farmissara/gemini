-- Expand school_campus_records for School Farm 3D, Life City, P2P Market, and Co-op Goals
ALTER TABLE public.school_campus_records
    DROP CONSTRAINT IF EXISTS school_campus_records_record_kind_check;

ALTER TABLE public.school_campus_records
    ADD CONSTRAINT school_campus_records_record_kind_check CHECK (
        record_kind IN (
            'consent_form',
            'consent_response',
            'risk_intervention',
            'lab_completion',
            'study_streak_pass',
            'school_farm',
            'life_city',
            'city_p2p',
            'city_coop'
        )
    );

DROP POLICY IF EXISTS "School members read permitted campus records" ON public.school_campus_records;
CREATE POLICY "School members read permitted campus records" ON public.school_campus_records
    FOR SELECT USING (
        public.has_school_role(school_id, ARRAY['super_admin', 'admin', 'teacher'])
        OR (
            record_kind IN ('consent_form', 'school_farm', 'life_city', 'city_p2p', 'city_coop')
            AND public.has_school_role(school_id, ARRAY['super_admin', 'admin', 'teacher', 'student', 'parent'])
        )
        OR (
            owner_user_id = auth.uid()
            AND public.has_school_role(school_id, ARRAY['super_admin', 'admin', 'teacher', 'student', 'parent'])
        )
        OR (student_id IS NOT NULL AND public.can_access_student(student_id))
    );

DROP POLICY IF EXISTS "Parents submit own consent responses" ON public.school_campus_records;
CREATE POLICY "Parents submit own consent responses" ON public.school_campus_records
    FOR INSERT WITH CHECK (
        (
            record_kind = 'consent_response'
            AND student_id IS NOT NULL
            AND public.can_access_student(student_id)
            AND (owner_user_id IS NULL OR owner_user_id = auth.uid())
        )
        OR (
            record_kind IN ('lab_completion', 'study_streak_pass', 'school_farm', 'life_city')
            AND owner_user_id = auth.uid()
            AND public.has_school_role(school_id, ARRAY['super_admin', 'admin', 'teacher', 'student', 'parent'])
        )
        OR (
            record_kind IN ('city_p2p', 'city_coop')
            AND public.has_school_role(school_id, ARRAY['super_admin', 'admin', 'teacher', 'student', 'parent'])
        )
    );

DROP POLICY IF EXISTS "Parents and students update own campus records" ON public.school_campus_records;
CREATE POLICY "Parents and students update own campus records" ON public.school_campus_records
    FOR UPDATE USING (
        (
            record_kind = 'consent_response'
            AND student_id IS NOT NULL
            AND public.can_access_student(student_id)
        )
        OR (
            record_kind IN ('lab_completion', 'study_streak_pass', 'school_farm', 'life_city')
            AND owner_user_id = auth.uid()
            AND public.has_school_role(school_id, ARRAY['super_admin', 'admin', 'teacher', 'student', 'parent'])
        )
        OR (
            record_kind IN ('city_p2p', 'city_coop')
            AND public.has_school_role(school_id, ARRAY['super_admin', 'admin', 'teacher', 'student', 'parent'])
        )
    )
    WITH CHECK (
        (
            record_kind = 'consent_response'
            AND student_id IS NOT NULL
            AND public.can_access_student(student_id)
            AND (owner_user_id IS NULL OR owner_user_id = auth.uid())
        )
        OR (
            record_kind IN ('lab_completion', 'study_streak_pass', 'school_farm', 'life_city')
            AND owner_user_id = auth.uid()
            AND public.has_school_role(school_id, ARRAY['super_admin', 'admin', 'teacher', 'student', 'parent'])
        )
        OR (
            record_kind IN ('city_p2p', 'city_coop')
            AND public.has_school_role(school_id, ARRAY['super_admin', 'admin', 'teacher', 'student', 'parent'])
        )
    );

NOTIFY pgrst, 'reload schema';
