CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS public.game_guilds (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    school_id TEXT NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
    name_th TEXT NOT NULL,
    grade_level TEXT,
    owner_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','archived')),
    member_limit INTEGER NOT NULL DEFAULT 40 CHECK (member_limit BETWEEN 2 AND 500),
    guild_xp INTEGER NOT NULL DEFAULT 0 CHECK (guild_xp >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.game_guild_members (
    guild_id UUID NOT NULL REFERENCES public.game_guilds(id) ON DELETE CASCADE,
    school_id TEXT NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    student_id TEXT,
    role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('owner','mentor','member')),
    contribution_xp INTEGER NOT NULL DEFAULT 0 CHECK (contribution_xp >= 0),
    joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (guild_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.game_tournaments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    school_id TEXT NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
    title_th TEXT NOT NULL,
    subject TEXT NOT NULL DEFAULT 'ทุกกลุ่มสาระ',
    grade_level TEXT,
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','lobby','running','finished','cancelled')),
    host_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    join_code TEXT NOT NULL UNIQUE,
    starts_at TIMESTAMPTZ,
    ends_at TIMESTAMPTZ,
    question_count INTEGER NOT NULL DEFAULT 10 CHECK (question_count BETWEEN 1 AND 50),
    rules JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.game_tournament_entries (
    tournament_id UUID NOT NULL REFERENCES public.game_tournaments(id) ON DELETE CASCADE,
    school_id TEXT NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    student_id TEXT,
    display_name TEXT NOT NULL,
    guild_id UUID REFERENCES public.game_guilds(id) ON DELETE SET NULL,
    score INTEGER NOT NULL DEFAULT 0 CHECK (score >= 0),
    correct_count INTEGER NOT NULL DEFAULT 0 CHECK (correct_count >= 0),
    streak_best INTEGER NOT NULL DEFAULT 0 CHECK (streak_best >= 0),
    rank_position INTEGER,
    joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (tournament_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.game_learning_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    school_id TEXT NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    student_id TEXT,
    event_type TEXT NOT NULL CHECK (
        event_type IN (
            'mission_started','mission_completed','mission_failed',
            'ai_tutor_query','ai_tutor_completed','tournament_joined',
            'tournament_answer','tournament_finished','guild_joined',
            'guild_contributed','offline_sync'
        )
    ),
    mission_id UUID,
    tournament_id UUID,
    guild_id UUID,
    score INTEGER,
    payload JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS game_guilds_school_idx ON public.game_guilds(school_id, status);
CREATE INDEX IF NOT EXISTS game_guild_members_school_user_idx ON public.game_guild_members(school_id, user_id);
CREATE INDEX IF NOT EXISTS game_tournaments_school_status_idx ON public.game_tournaments(school_id, status);
CREATE INDEX IF NOT EXISTS game_tournament_entries_score_idx ON public.game_tournament_entries(tournament_id, score DESC);
CREATE INDEX IF NOT EXISTS game_learning_events_school_created_idx ON public.game_learning_events(school_id, created_at DESC);
CREATE INDEX IF NOT EXISTS game_learning_events_student_idx ON public.game_learning_events(school_id, student_id, created_at DESC);

ALTER TABLE public.game_guilds ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.game_guild_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.game_tournaments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.game_tournament_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.game_learning_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "School members read guilds" ON public.game_guilds;
CREATE POLICY "School members read guilds"
    ON public.game_guilds FOR SELECT
    USING (public.has_school_role(school_id, ARRAY['super_admin','admin','teacher','student','parent']));

DROP POLICY IF EXISTS "School members create guilds" ON public.game_guilds;
CREATE POLICY "School members create guilds"
    ON public.game_guilds FOR INSERT
    WITH CHECK (
        owner_user_id = auth.uid()
        AND public.has_school_role(school_id, ARRAY['super_admin','admin','teacher','student'])
    );

DROP POLICY IF EXISTS "Guild owner mentors update guild" ON public.game_guilds;
CREATE POLICY "Guild owner mentors update guild"
    ON public.game_guilds FOR UPDATE
    USING (
        owner_user_id = auth.uid()
        OR public.has_school_role(school_id, ARRAY['super_admin','admin','teacher'])
    )
    WITH CHECK (
        owner_user_id = auth.uid()
        OR public.has_school_role(school_id, ARRAY['super_admin','admin','teacher'])
    );

DROP POLICY IF EXISTS "Members read guild membership" ON public.game_guild_members;
CREATE POLICY "Members read guild membership"
    ON public.game_guild_members FOR SELECT
    USING (
        user_id = auth.uid()
        OR public.has_school_role(school_id, ARRAY['super_admin','admin','teacher','parent'])
    );

DROP POLICY IF EXISTS "Users join guild" ON public.game_guild_members;
CREATE POLICY "Users join guild"
    ON public.game_guild_members FOR INSERT
    WITH CHECK (
        user_id = auth.uid()
        AND public.has_school_role(school_id, ARRAY['super_admin','admin','teacher','student'])
    );

DROP POLICY IF EXISTS "Users update own guild membership" ON public.game_guild_members;
CREATE POLICY "Users update own guild membership"
    ON public.game_guild_members FOR UPDATE
    USING (
        user_id = auth.uid()
        OR public.has_school_role(school_id, ARRAY['super_admin','admin','teacher'])
    )
    WITH CHECK (
        user_id = auth.uid()
        OR public.has_school_role(school_id, ARRAY['super_admin','admin','teacher'])
    );

DROP POLICY IF EXISTS "School members read tournaments" ON public.game_tournaments;
CREATE POLICY "School members read tournaments"
    ON public.game_tournaments FOR SELECT
    USING (public.has_school_role(school_id, ARRAY['super_admin','admin','teacher','student','parent']));

DROP POLICY IF EXISTS "Staff host tournaments" ON public.game_tournaments;
CREATE POLICY "Staff host tournaments"
    ON public.game_tournaments FOR ALL
    USING (public.has_school_role(school_id, ARRAY['super_admin','admin','teacher']))
    WITH CHECK (public.has_school_role(school_id, ARRAY['super_admin','admin','teacher']));

DROP POLICY IF EXISTS "Tournament entries visible by school" ON public.game_tournament_entries;
CREATE POLICY "Tournament entries visible by school"
    ON public.game_tournament_entries FOR SELECT
    USING (
        user_id = auth.uid()
        OR public.has_school_role(school_id, ARRAY['super_admin','admin','teacher','parent'])
    );

DROP POLICY IF EXISTS "Users join tournaments" ON public.game_tournament_entries;
CREATE POLICY "Users join tournaments"
    ON public.game_tournament_entries FOR INSERT
    WITH CHECK (
        user_id = auth.uid()
        AND public.has_school_role(school_id, ARRAY['super_admin','admin','teacher','student'])
    );

DROP POLICY IF EXISTS "Users update own tournament entry" ON public.game_tournament_entries;
CREATE POLICY "Users update own tournament entry"
    ON public.game_tournament_entries FOR UPDATE
    USING (
        user_id = auth.uid()
        OR public.has_school_role(school_id, ARRAY['super_admin','admin','teacher'])
    )
    WITH CHECK (
        user_id = auth.uid()
        OR public.has_school_role(school_id, ARRAY['super_admin','admin','teacher'])
    );

DROP POLICY IF EXISTS "Users read own learning events" ON public.game_learning_events;
CREATE POLICY "Users read own learning events"
    ON public.game_learning_events FOR SELECT
    USING (
        user_id = auth.uid()
        OR public.has_school_role(school_id, ARRAY['super_admin','admin','teacher','parent'])
    );

DROP POLICY IF EXISTS "Users create learning events" ON public.game_learning_events;
CREATE POLICY "Users create learning events"
    ON public.game_learning_events FOR INSERT
    WITH CHECK (
        user_id = auth.uid()
        AND public.has_school_role(school_id, ARRAY['super_admin','admin','teacher','student','parent'])
    );

CREATE OR REPLACE FUNCTION public.create_game_tournament(
    p_school_id TEXT,
    p_title TEXT,
    p_subject TEXT DEFAULT 'ทุกกลุ่มสาระ',
    p_grade_level TEXT DEFAULT NULL,
    p_question_count INTEGER DEFAULT 10
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
    v_user UUID := auth.uid();
    v_join_code TEXT;
    v_id UUID;
BEGIN
    IF v_user IS NULL THEN RAISE EXCEPTION 'authentication required'; END IF;
    IF NOT public.has_school_role(p_school_id, ARRAY['super_admin','admin','teacher']) THEN
        RAISE EXCEPTION 'only staff can create tournaments';
    END IF;
    LOOP
        v_join_code := lpad(floor(random() * 1000000)::TEXT, 6, '0');
        EXIT WHEN NOT EXISTS (SELECT 1 FROM public.game_tournaments WHERE join_code = v_join_code);
    END LOOP;
    INSERT INTO public.game_tournaments (
        school_id, title_th, subject, grade_level, status, host_user_id,
        join_code, question_count
    ) VALUES (
        p_school_id, p_title, p_subject, p_grade_level, 'lobby', v_user,
        v_join_code, GREATEST(1, LEAST(50, COALESCE(p_question_count, 10)))
    ) RETURNING id INTO v_id;

    INSERT INTO public.game_learning_events (
        school_id, user_id, event_type, tournament_id, payload
    ) VALUES (
        p_school_id, v_user, 'tournament_joined', v_id,
        jsonb_build_object('role','host','title',p_title)
    );

    RETURN jsonb_build_object('id', v_id, 'joinCode', v_join_code, 'status', 'lobby');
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
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
    v_user UUID := auth.uid();
    v_tournament public.game_tournaments%ROWTYPE;
BEGIN
    IF v_user IS NULL THEN RAISE EXCEPTION 'authentication required'; END IF;
    IF NOT public.has_school_role(p_school_id, ARRAY['super_admin','admin','teacher','student','parent']) THEN
        RAISE EXCEPTION 'not a school member';
    END IF;
    SELECT * INTO v_tournament
    FROM public.game_tournaments
    WHERE school_id = p_school_id
      AND join_code = regexp_replace(coalesce(p_join_code,''), '[^0-9]', '', 'g')
      AND status IN ('lobby','running')
    LIMIT 1;
    IF NOT FOUND THEN RAISE EXCEPTION 'tournament not found'; END IF;

    INSERT INTO public.game_tournament_entries (
        tournament_id, school_id, user_id, display_name, guild_id
    ) VALUES (
        v_tournament.id, p_school_id, v_user, left(p_display_name, 80),
        p_guild_id
    )
    ON CONFLICT (tournament_id, user_id) DO UPDATE SET
        display_name = EXCLUDED.display_name,
        guild_id = EXCLUDED.guild_id,
        updated_at = NOW();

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

GRANT SELECT, INSERT, UPDATE ON public.game_guilds TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.game_guild_members TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.game_tournaments TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.game_tournament_entries TO authenticated;
GRANT SELECT, INSERT ON public.game_learning_events TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_game_tournament(TEXT,TEXT,TEXT,TEXT,INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION public.join_game_tournament(TEXT,TEXT,TEXT,UUID) TO authenticated;

NOTIFY pgrst, 'reload schema';
