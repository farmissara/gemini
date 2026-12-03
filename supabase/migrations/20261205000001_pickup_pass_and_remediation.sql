-- Migration: Parent Pickup Pass (QR/OTP) & Exam Remediation Logs (MS Make-up Hours)
BEGIN;

CREATE TABLE IF NOT EXISTS public.school_pickup_passes (
    id TEXT PRIMARY KEY,
    school_id TEXT NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
    student_id TEXT NOT NULL,
    student_id_number TEXT,
    student_name TEXT NOT NULL,
    grade_room TEXT NOT NULL DEFAULT '',
    pass_code TEXT NOT NULL,
    pickup_type TEXT NOT NULL CHECK (pickup_type IN ('regular_delegate', 'early_dismissal', 'infirmary_pickup')),
    delegate_name TEXT NOT NULL,
    delegate_relation TEXT NOT NULL DEFAULT '',
    delegate_phone TEXT NOT NULL DEFAULT '',
    reason TEXT DEFAULT '',
    pickup_date DATE NOT NULL,
    valid_until TIMESTAMPTZ NOT NULL,
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'verified', 'cancelled', 'expired')),
    created_by_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    created_by_name TEXT NOT NULL DEFAULT '',
    verified_at TIMESTAMPTZ,
    verified_by_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    verified_by_name TEXT,
    verified_location TEXT CHECK (verified_location IN ('gate', 'infirmary', 'homeroom')),
    verification_note TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT school_pickup_passes_student_school_fk
        FOREIGN KEY (student_id, school_id)
        REFERENCES public.students(id, school_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_school_pickup_passes_school_date_status
    ON public.school_pickup_passes (school_id, pickup_date DESC, status);

CREATE INDEX IF NOT EXISTS idx_school_pickup_passes_code
    ON public.school_pickup_passes (school_id, pass_code);

ALTER TABLE public.school_pickup_passes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "School staff and linked parents read pickup passes" ON public.school_pickup_passes;
CREATE POLICY "School staff and linked parents read pickup passes"
    ON public.school_pickup_passes
    FOR SELECT
    USING (
        public.has_school_role(school_id, ARRAY['super_admin', 'admin', 'teacher'])
        OR public.can_access_student(student_id)
    );

DROP POLICY IF EXISTS "School staff and linked parents insert pickup passes" ON public.school_pickup_passes;
CREATE POLICY "School staff and linked parents insert pickup passes"
    ON public.school_pickup_passes
    FOR INSERT
    WITH CHECK (
        public.has_school_role(school_id, ARRAY['super_admin', 'admin', 'teacher'])
        OR (
            public.can_access_student(student_id)
            AND created_by_user_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "School staff manage and parents cancel pickup passes" ON public.school_pickup_passes;
CREATE POLICY "School staff manage and parents cancel pickup passes"
    ON public.school_pickup_passes
    FOR UPDATE
    USING (
        public.has_school_role(school_id, ARRAY['super_admin', 'admin', 'teacher'])
        OR (
            public.can_access_student(student_id)
            AND created_by_user_id = auth.uid()
        )
    )
    WITH CHECK (
        public.has_school_role(school_id, ARRAY['super_admin', 'admin', 'teacher'])
        OR (
            public.can_access_student(student_id)
            AND status IN ('active', 'cancelled')
        )
    );

GRANT SELECT, INSERT, UPDATE ON public.school_pickup_passes TO authenticated;

CREATE TABLE IF NOT EXISTS public.exam_remediation_logs (
    id TEXT PRIMARY KEY,
    school_id TEXT NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
    student_id TEXT NOT NULL,
    course_id TEXT NOT NULL,
    course_code TEXT DEFAULT '',
    course_title_th TEXT DEFAULT '',
    remediation_type TEXT NOT NULL CHECK (remediation_type IN ('makeup_class', 'assignment_credit', 'medical_waiver')),
    credited_hours INTEGER NOT NULL CHECK (credited_hours > 0 AND credited_hours <= 100),
    activity_title TEXT NOT NULL,
    notes TEXT DEFAULT '',
    completed_date DATE NOT NULL,
    status TEXT NOT NULL DEFAULT 'approved' CHECK (status IN ('pending', 'approved', 'rejected')),
    recorded_by_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    recorded_by_name TEXT NOT NULL DEFAULT '',
    approved_by_name TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT exam_remediation_logs_student_school_fk
        FOREIGN KEY (student_id, school_id)
        REFERENCES public.students(id, school_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_exam_remediation_logs_school_student
    ON public.exam_remediation_logs (school_id, student_id, course_id);

ALTER TABLE public.exam_remediation_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "School staff and linked families read exam remediations" ON public.exam_remediation_logs;
CREATE POLICY "School staff and linked families read exam remediations"
    ON public.exam_remediation_logs
    FOR SELECT
    USING (
        public.has_school_role(school_id, ARRAY['super_admin', 'admin', 'teacher'])
        OR public.can_access_student(student_id)
    );

DROP POLICY IF EXISTS "School staff manage exam remediations" ON public.exam_remediation_logs;
CREATE POLICY "School staff manage exam remediations"
    ON public.exam_remediation_logs
    FOR ALL
    USING (
        public.has_school_role(school_id, ARRAY['super_admin', 'admin', 'teacher'])
    )
    WITH CHECK (
        public.has_school_role(school_id, ARRAY['super_admin', 'admin', 'teacher'])
    );

GRANT SELECT, INSERT, UPDATE, DELETE ON public.exam_remediation_logs TO authenticated;

NOTIFY pgrst, 'reload schema';

COMMIT;
