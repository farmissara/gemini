BEGIN;

CREATE TABLE IF NOT EXISTS public.emergency_incidents (
    id TEXT PRIMARY KEY,
    school_id TEXT NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
    reporter_user_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
    reporter_name TEXT NOT NULL DEFAULT '',
    reporter_role TEXT NOT NULL,
    incident_type TEXT NOT NULL
        CHECK (incident_type IN ('danger', 'medical', 'violence', 'accident', 'other')),
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    location_accuracy_meters INTEGER,
    location_error TEXT,
    target_user_ids TEXT[] NOT NULL DEFAULT '{}',
    target_student_ids TEXT[] NOT NULL DEFAULT '{}',
    status TEXT NOT NULL DEFAULT 'open'
        CHECK (status IN ('open', 'acknowledged', 'responding', 'resolved', 'cancelled')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    acknowledged_at TIMESTAMPTZ,
    acknowledged_by UUID REFERENCES public.user_profiles(id) ON DELETE SET NULL,
    resolved_at TIMESTAMPTZ,
    resolved_by UUID REFERENCES public.user_profiles(id) ON DELETE SET NULL,
    resolution_note TEXT
);

ALTER TABLE public.emergency_incidents
    ADD COLUMN IF NOT EXISTS location_error TEXT,
    ADD COLUMN IF NOT EXISTS target_user_ids TEXT[] NOT NULL DEFAULT '{}',
    ADD COLUMN IF NOT EXISTS target_student_ids TEXT[] NOT NULL DEFAULT '{}',
    ADD COLUMN IF NOT EXISTS evidence_paths TEXT[] NOT NULL DEFAULT '{}',
    ADD COLUMN IF NOT EXISTS evidence_types TEXT[] NOT NULL DEFAULT '{}';

ALTER TABLE public.emergency_incidents ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Emergency reporters can create incidents" ON public.emergency_incidents;
CREATE POLICY "Emergency reporters can create incidents"
    ON public.emergency_incidents
    FOR INSERT
    WITH CHECK (
        reporter_user_id = auth.uid()
        AND EXISTS (
            SELECT 1
            FROM public.user_profiles profile
            WHERE profile.id = auth.uid()
              AND profile.status = 'active'
              AND profile.school_id = emergency_incidents.school_id
        )
    );

DROP POLICY IF EXISTS "Emergency staff can manage incidents" ON public.emergency_incidents;
CREATE POLICY "Emergency staff can manage incidents"
    ON public.emergency_incidents
    FOR ALL
    USING (
        public.has_school_role(school_id, ARRAY['super_admin', 'admin', 'teacher'])
    )
    WITH CHECK (
        public.has_school_role(school_id, ARRAY['super_admin', 'admin', 'teacher'])
    );

DROP POLICY IF EXISTS "Emergency reporters can read own incident" ON public.emergency_incidents;
CREATE POLICY "Emergency reporters can read own incident"
    ON public.emergency_incidents
    FOR SELECT
    USING (reporter_user_id = auth.uid());

CREATE INDEX IF NOT EXISTS idx_emergency_incidents_school_created
    ON public.emergency_incidents(school_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_emergency_incidents_status
    ON public.emergency_incidents(school_id, status);

GRANT SELECT, INSERT, UPDATE ON public.emergency_incidents TO authenticated;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'emergency-evidence',
    'emergency-evidence',
    false,
    41943040,
    ARRAY[
        'image/jpeg', 'image/png', 'image/webp', 'image/heic',
        'video/mp4', 'video/webm', 'video/quicktime',
        'audio/mpeg', 'audio/mp4', 'audio/webm', 'audio/ogg', 'audio/aac'
    ]
)
ON CONFLICT (id) DO UPDATE
SET public = false,
    file_size_limit = 41943040,
    allowed_mime_types = ARRAY[
        'image/jpeg', 'image/png', 'image/webp', 'image/heic',
        'video/mp4', 'video/webm', 'video/quicktime',
        'audio/mpeg', 'audio/mp4', 'audio/webm', 'audio/ogg', 'audio/aac'
    ];

DROP POLICY IF EXISTS "Emergency reporters upload own evidence" ON storage.objects;
CREATE POLICY "Emergency reporters upload own evidence"
    ON storage.objects
    FOR INSERT TO authenticated
    WITH CHECK (
        bucket_id = 'emergency-evidence'
        AND (storage.foldername(name))[1] = public.current_user_school_id()
        AND (storage.foldername(name))[2] = auth.uid()::TEXT
    );

DROP POLICY IF EXISTS "Emergency evidence read by authorized recipients" ON storage.objects;
CREATE POLICY "Emergency evidence read by authorized recipients"
    ON storage.objects
    FOR SELECT TO authenticated
    USING (
        bucket_id = 'emergency-evidence'
        AND (
            public.has_school_role((storage.foldername(name))[1], ARRAY['super_admin', 'admin', 'teacher'])
            OR (storage.foldername(name))[2] = auth.uid()::TEXT
            OR EXISTS (
                SELECT 1
                FROM public.emergency_incidents incident
                JOIN public.parent_student_links link
                  ON link.profile_id = auth.uid()
                 AND link.school_id = incident.school_id
                WHERE incident.id = (storage.foldername(name))[3]
                  AND link.student_id = ANY (incident.target_student_ids)
            )
        )
    );

NOTIFY pgrst, 'reload schema';

COMMIT;
