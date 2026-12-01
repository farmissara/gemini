ALTER TABLE public.game_mission_progress
    ADD COLUMN IF NOT EXISTS submission_note TEXT,
    ADD COLUMN IF NOT EXISTS submitted_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS reviewed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS reward_claimed_at TIMESTAMPTZ;

ALTER TABLE public.game_mission_progress
    DROP CONSTRAINT IF EXISTS game_mission_progress_status_check;
ALTER TABLE public.game_mission_progress
    ADD CONSTRAINT game_mission_progress_status_check
    CHECK (status IN ('not_started','in_progress','pending_review','completed'));

UPDATE public.game_mission_progress
SET status = 'pending_review',
    score = 0,
    completed_at = NULL,
    submission_note = 'รายการเดิมต้องส่งให้ครูตรวจสอบอีกครั้ง',
    submitted_at = COALESCE(submitted_at, NOW())
WHERE status = 'completed'
  AND reviewed_by IS NULL;

CREATE INDEX IF NOT EXISTS game_mission_progress_review_queue_idx
    ON public.game_mission_progress (school_id, status, submitted_at);

DROP POLICY IF EXISTS "Users start own mission progress" ON public.game_mission_progress;
DROP POLICY IF EXISTS "Users update own mission progress" ON public.game_mission_progress;
DROP POLICY IF EXISTS "Users read own mission progress" ON public.game_mission_progress;
CREATE POLICY "Users read own mission progress"
    ON public.game_mission_progress FOR SELECT
    USING (
        user_id = auth.uid()
        OR public.has_school_role(school_id, ARRAY['super_admin','admin','teacher'])
        OR (student_id IS NOT NULL AND public.can_access_student(student_id))
    );
REVOKE INSERT, UPDATE, DELETE ON public.game_mission_progress FROM authenticated;
GRANT SELECT ON public.game_mission_progress TO authenticated;

DROP FUNCTION IF EXISTS public.complete_game_mission(TEXT, UUID, INTEGER, JSONB);

CREATE OR REPLACE FUNCTION public.submit_game_mission_for_review(
    p_school_id TEXT,
    p_mission_id UUID,
    p_submission_note TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, auth, pg_temp
AS $$
DECLARE
    v_user UUID := auth.uid();
    v_mission public.game_curriculum_missions%ROWTYPE;
    v_status TEXT;
    v_student_id TEXT;
    v_attempts INTEGER;
BEGIN
    IF v_user IS NULL THEN RAISE EXCEPTION 'authentication required'; END IF;
    IF NOT public.has_school_role(p_school_id, ARRAY['student']) THEN
        RAISE EXCEPTION 'student role required';
    END IF;
    IF length(BTRIM(COALESCE(p_submission_note, ''))) < 20
       OR length(BTRIM(COALESCE(p_submission_note, ''))) > 2000 THEN
        RAISE EXCEPTION 'submission note must be between 20 and 2000 characters';
    END IF;

    SELECT * INTO v_mission
    FROM public.game_curriculum_missions
    WHERE id = p_mission_id
      AND school_id = p_school_id
      AND is_published
      AND (starts_at IS NULL OR starts_at <= NOW())
      AND (ends_at IS NULL OR ends_at >= NOW());
    IF NOT FOUND THEN RAISE EXCEPTION 'mission not found or unavailable'; END IF;

    SELECT progress.status INTO v_status
    FROM public.game_mission_progress progress
    WHERE progress.school_id = p_school_id
      AND progress.mission_id = p_mission_id
      AND progress.user_id = v_user
    FOR UPDATE;
    IF FOUND AND v_status = 'completed' THEN RAISE EXCEPTION 'mission already completed'; END IF;
    IF FOUND AND v_status = 'pending_review' THEN RAISE EXCEPTION 'submission is already awaiting review'; END IF;

    SELECT profile.student_id INTO v_student_id
    FROM public.user_profiles profile
    WHERE profile.id = v_user
      AND profile.school_id = p_school_id;

    INSERT INTO public.game_mission_progress (
        school_id, mission_id, user_id, student_id, status, score, attempts,
        submission_note, submitted_at, completed_at, reviewed_by, reviewed_at,
        reward_claimed_at, teacher_comment, updated_at
    ) VALUES (
        p_school_id, p_mission_id, v_user, v_student_id, 'pending_review', 0, 1,
        BTRIM(p_submission_note), NOW(), NULL, NULL, NULL, NULL, NULL, NOW()
    )
    ON CONFLICT (school_id, mission_id, user_id)
    DO UPDATE SET
        student_id = EXCLUDED.student_id,
        status = 'pending_review',
        score = 0,
        attempts = public.game_mission_progress.attempts + 1,
        submission_note = EXCLUDED.submission_note,
        submitted_at = NOW(),
        completed_at = NULL,
        reviewed_by = NULL,
        reviewed_at = NULL,
        reward_claimed_at = NULL,
        teacher_comment = NULL,
        updated_at = NOW()
    RETURNING attempts INTO v_attempts;

    RETURN jsonb_build_object(
        'missionId', p_mission_id,
        'status', 'pending_review',
        'attempts', v_attempts
    );
END;
$$;

CREATE OR REPLACE FUNCTION public.review_game_mission_submission(
    p_school_id TEXT,
    p_mission_id UUID,
    p_user_id UUID,
    p_approved BOOLEAN,
    p_comment TEXT DEFAULT ''
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, auth, pg_temp
AS $$
DECLARE
    v_reviewer UUID := auth.uid();
    v_mission public.game_curriculum_missions%ROWTYPE;
    v_status TEXT;
BEGIN
    IF v_reviewer IS NULL THEN RAISE EXCEPTION 'authentication required'; END IF;
    IF NOT public.has_school_role(p_school_id, ARRAY['super_admin','admin','teacher']) THEN
        RAISE EXCEPTION 'school staff role required';
    END IF;

    SELECT * INTO v_mission
    FROM public.game_curriculum_missions
    WHERE id = p_mission_id
      AND school_id = p_school_id;
    IF NOT FOUND THEN RAISE EXCEPTION 'mission not found'; END IF;

    SELECT progress.status INTO v_status
    FROM public.game_mission_progress progress
    WHERE progress.school_id = p_school_id
      AND progress.mission_id = p_mission_id
      AND progress.user_id = p_user_id
    FOR UPDATE;
    IF NOT FOUND OR v_status <> 'pending_review' THEN
        RAISE EXCEPTION 'submission is not awaiting review';
    END IF;

    UPDATE public.game_mission_progress
    SET status = CASE WHEN p_approved THEN 'completed' ELSE 'in_progress' END,
        score = CASE WHEN p_approved THEN v_mission.target_score ELSE 0 END,
        completed_at = CASE WHEN p_approved THEN NOW() ELSE NULL END,
        reviewed_by = v_reviewer,
        reviewed_at = NOW(),
        reward_claimed_at = NULL,
        teacher_comment = LEFT(BTRIM(COALESCE(p_comment, '')), 1000),
        updated_at = NOW()
    WHERE school_id = p_school_id
      AND mission_id = p_mission_id
      AND user_id = p_user_id;

    RETURN jsonb_build_object(
        'status', CASE WHEN p_approved THEN 'completed' ELSE 'in_progress' END,
        'expReward', CASE WHEN p_approved THEN v_mission.exp_reward ELSE 0 END,
        'gemsReward', CASE WHEN p_approved THEN v_mission.gems_reward ELSE 0 END
    );
END;
$$;

CREATE OR REPLACE FUNCTION public.claim_game_mission_reward(
    p_school_id TEXT,
    p_mission_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, auth, pg_temp
AS $$
DECLARE
    v_user UUID := auth.uid();
    v_claimed_at TIMESTAMPTZ;
    v_exp INTEGER;
    v_gems INTEGER;
BEGIN
    IF v_user IS NULL THEN RAISE EXCEPTION 'authentication required'; END IF;
    IF NOT public.has_school_role(p_school_id, ARRAY['student']) THEN
        RAISE EXCEPTION 'student role required';
    END IF;

    SELECT progress.reward_claimed_at, mission.exp_reward, mission.gems_reward
    INTO v_claimed_at, v_exp, v_gems
    FROM public.game_mission_progress progress
    JOIN public.game_curriculum_missions mission
      ON mission.id = progress.mission_id
     AND mission.school_id = progress.school_id
    WHERE progress.school_id = p_school_id
      AND progress.mission_id = p_mission_id
      AND progress.user_id = v_user
      AND progress.status = 'completed'
    FOR UPDATE OF progress;
    IF NOT FOUND THEN RAISE EXCEPTION 'completed mission not found'; END IF;
    IF v_claimed_at IS NOT NULL THEN
        RETURN jsonb_build_object('claimed', false, 'expReward', 0, 'gemsReward', 0);
    END IF;

    UPDATE public.game_mission_progress
    SET reward_claimed_at = NOW(), updated_at = NOW()
    WHERE school_id = p_school_id
      AND mission_id = p_mission_id
      AND user_id = v_user;

    RETURN jsonb_build_object(
        'claimed', true,
        'expReward', v_exp,
        'gemsReward', v_gems,
        'claimedAt', NOW()
    );
END;
$$;

REVOKE ALL ON FUNCTION public.submit_game_mission_for_review(TEXT, UUID, TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.review_game_mission_submission(TEXT, UUID, UUID, BOOLEAN, TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.claim_game_mission_reward(TEXT, UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.submit_game_mission_for_review(TEXT, UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.review_game_mission_submission(TEXT, UUID, UUID, BOOLEAN, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.claim_game_mission_reward(TEXT, UUID) TO authenticated;

DROP POLICY IF EXISTS "Users join guild" ON public.game_guild_members;
DROP POLICY IF EXISTS "Users update own guild membership" ON public.game_guild_members;
DROP POLICY IF EXISTS "Guild owner mentors update guild" ON public.game_guilds;
DROP POLICY IF EXISTS "Users join tournaments" ON public.game_tournament_entries;
DROP POLICY IF EXISTS "Users update own tournament entry" ON public.game_tournament_entries;
DROP POLICY IF EXISTS "School members create guilds" ON public.game_guilds;
DROP POLICY IF EXISTS "Tournament entries visible by school" ON public.game_tournament_entries;
CREATE POLICY "Tournament entries visible by school"
    ON public.game_tournament_entries FOR SELECT
    USING (
        public.has_school_role(school_id, ARRAY['super_admin','admin','teacher','student','parent'])
    );

REVOKE INSERT, UPDATE, DELETE ON public.game_guilds FROM authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.game_guild_members FROM authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.game_tournament_entries FROM authenticated;
GRANT SELECT ON public.game_guilds, public.game_guild_members, public.game_tournament_entries TO authenticated;

CREATE OR REPLACE FUNCTION public.create_game_guild(
    p_school_id TEXT,
    p_name_th TEXT,
    p_grade_level TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, auth, pg_temp
AS $$
DECLARE
    v_user UUID := auth.uid();
    v_id UUID;
BEGIN
    IF v_user IS NULL THEN RAISE EXCEPTION 'authentication required'; END IF;
    IF NOT public.has_school_role(p_school_id, ARRAY['super_admin','admin','teacher']) THEN
        RAISE EXCEPTION 'school staff role required';
    END IF;
    IF length(BTRIM(COALESCE(p_name_th, ''))) NOT BETWEEN 1 AND 80 THEN
        RAISE EXCEPTION 'guild name must be between 1 and 80 characters';
    END IF;

    INSERT INTO public.game_guilds (school_id, name_th, grade_level, owner_user_id)
    VALUES (p_school_id, BTRIM(p_name_th), NULLIF(BTRIM(COALESCE(p_grade_level, '')), ''), v_user)
    RETURNING id INTO v_id;

    RETURN jsonb_build_object('id', v_id, 'schoolId', p_school_id, 'nameTh', BTRIM(p_name_th));
END;
$$;

CREATE OR REPLACE FUNCTION public.join_game_guild(
    p_school_id TEXT,
    p_guild_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, auth, pg_temp
AS $$
DECLARE
    v_user UUID := auth.uid();
    v_guild public.game_guilds%ROWTYPE;
    v_student_id TEXT;
    v_already_member BOOLEAN;
BEGIN
    IF v_user IS NULL THEN RAISE EXCEPTION 'authentication required'; END IF;
    IF NOT public.has_school_role(p_school_id, ARRAY['super_admin','admin','teacher','student']) THEN
        RAISE EXCEPTION 'school membership required';
    END IF;

    SELECT * INTO v_guild
    FROM public.game_guilds
    WHERE id = p_guild_id
      AND school_id = p_school_id
      AND status = 'active'
    FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'guild not found or unavailable'; END IF;

    SELECT EXISTS (
        SELECT 1 FROM public.game_guild_members
        WHERE guild_id = p_guild_id AND user_id = v_user
    ) INTO v_already_member;
    IF NOT v_already_member AND (
        SELECT COUNT(*) FROM public.game_guild_members WHERE guild_id = p_guild_id
    ) >= v_guild.member_limit THEN
        RAISE EXCEPTION 'guild is full';
    END IF;

    SELECT profile.student_id INTO v_student_id
    FROM public.user_profiles profile
    WHERE profile.id = v_user AND profile.school_id = p_school_id;

    INSERT INTO public.game_guild_members (guild_id, school_id, user_id, student_id, role)
    VALUES (p_guild_id, p_school_id, v_user, v_student_id, 'member')
    ON CONFLICT (guild_id, user_id) DO NOTHING;

    RETURN jsonb_build_object('joined', true, 'alreadyMember', v_already_member);
END;
$$;

CREATE OR REPLACE FUNCTION public.join_game_tournament(
    p_school_id TEXT,
    p_join_code TEXT,
    p_display_name TEXT,
    p_guild_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, auth, pg_temp
AS $$
DECLARE
    v_user UUID := auth.uid();
    v_tournament public.game_tournaments%ROWTYPE;
BEGIN
    IF v_user IS NULL THEN RAISE EXCEPTION 'authentication required'; END IF;
    IF NOT public.has_school_role(p_school_id, ARRAY['super_admin','admin','teacher','student','parent']) THEN
        RAISE EXCEPTION 'not a school member';
    END IF;
    IF length(BTRIM(COALESCE(p_display_name, ''))) NOT BETWEEN 1 AND 80 THEN
        RAISE EXCEPTION 'display name must be between 1 and 80 characters';
    END IF;

    SELECT * INTO v_tournament
    FROM public.game_tournaments
    WHERE school_id = p_school_id
      AND join_code = regexp_replace(COALESCE(p_join_code, ''), '[^0-9]', '', 'g')
      AND status IN ('lobby','running')
    LIMIT 1;
    IF NOT FOUND THEN RAISE EXCEPTION 'tournament not found'; END IF;

    IF p_guild_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM public.game_guild_members
        WHERE guild_id = p_guild_id
          AND school_id = p_school_id
          AND user_id = v_user
    ) THEN
        RAISE EXCEPTION 'join the guild before assigning it to the tournament';
    END IF;

    INSERT INTO public.game_tournament_entries (
        tournament_id, school_id, user_id, display_name, guild_id
    ) VALUES (
        v_tournament.id, p_school_id, v_user, BTRIM(p_display_name), p_guild_id
    )
    ON CONFLICT (tournament_id, user_id) DO NOTHING;

    INSERT INTO public.game_learning_events (
        school_id, user_id, event_type, tournament_id, guild_id
    ) VALUES (
        p_school_id, v_user, 'tournament_joined', v_tournament.id, p_guild_id
    );

    RETURN jsonb_build_object(
        'id', v_tournament.id,
        'title', v_tournament.title_th,
        'status', v_tournament.status
    );
END;
$$;

REVOKE ALL ON FUNCTION public.create_game_guild(TEXT, TEXT, TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.join_game_guild(TEXT, UUID) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.join_game_tournament(TEXT, TEXT, TEXT, UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_game_guild(TEXT, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.join_game_guild(TEXT, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.join_game_tournament(TEXT, TEXT, TEXT, UUID) TO authenticated;

NOTIFY pgrst, 'reload schema';
