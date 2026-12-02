BEGIN;

CREATE TABLE IF NOT EXISTS public.app_push_subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    profile_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
    school_id TEXT REFERENCES public.schools(id) ON DELETE CASCADE,
    role TEXT NOT NULL CHECK (role IN ('super_admin', 'admin', 'teacher', 'student', 'parent')),
    endpoint TEXT NOT NULL UNIQUE,
    p256dh TEXT NOT NULL,
    auth TEXT NOT NULL,
    device_label TEXT,
    enabled BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_app_push_subscriptions_profile
    ON public.app_push_subscriptions(profile_id);

CREATE INDEX IF NOT EXISTS idx_app_push_subscriptions_school_role
    ON public.app_push_subscriptions(school_id, role)
    WHERE enabled = true;

ALTER TABLE public.app_push_subscriptions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage their own app push subscriptions"
    ON public.app_push_subscriptions;
CREATE POLICY "Users manage their own app push subscriptions"
    ON public.app_push_subscriptions
    FOR ALL
    USING (
        profile_id = auth.uid()
        AND EXISTS (
            SELECT 1 FROM public.user_profiles profile
            WHERE profile.id = auth.uid()
              AND profile.status = 'active'
        )
    )
    WITH CHECK (
        profile_id = auth.uid()
        AND EXISTS (
            SELECT 1 FROM public.user_profiles profile
            WHERE profile.id = auth.uid()
              AND profile.status = 'active'
        )
    );

REVOKE ALL ON public.app_push_subscriptions FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.app_push_subscriptions TO authenticated;
GRANT ALL ON public.app_push_subscriptions TO service_role;

NOTIFY pgrst, 'reload schema';

COMMIT;
