CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS public.game_curriculum_missions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    school_id TEXT NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
    title_th TEXT NOT NULL,
    description_th TEXT NOT NULL,
    grade_level TEXT NOT NULL,
    subject TEXT NOT NULL,
    learning_strand_id TEXT,
    mission_type TEXT NOT NULL CHECK (
        mission_type IN ('quiz','lab','homework','attendance','portfolio','cooperative','ai_tutor')
    ),
    target_app_tab TEXT,
    target_score INTEGER NOT NULL DEFAULT 80 CHECK (target_score BETWEEN 0 AND 100),
    exp_reward INTEGER NOT NULL DEFAULT 50 CHECK (exp_reward >= 0),
    gems_reward INTEGER NOT NULL DEFAULT 10 CHECK (gems_reward >= 0),
    skill_tags JSONB NOT NULL DEFAULT '[]'::jsonb,
    is_published BOOLEAN NOT NULL DEFAULT true,
    starts_at TIMESTAMPTZ,
    ends_at TIMESTAMPTZ,
    created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.game_mission_progress (
    school_id TEXT NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
    mission_id UUID NOT NULL REFERENCES public.game_curriculum_missions(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    student_id TEXT,
    status TEXT NOT NULL DEFAULT 'not_started' CHECK (
        status IN ('not_started','in_progress','completed')
    ),
    score INTEGER NOT NULL DEFAULT 0 CHECK (score BETWEEN 0 AND 100),
    attempts INTEGER NOT NULL DEFAULT 0 CHECK (attempts >= 0),
    evidence_urls JSONB NOT NULL DEFAULT '[]'::jsonb,
    teacher_comment TEXT,
    completed_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (school_id, mission_id, user_id)
);

INSERT INTO public.game_curriculum_missions (
    id, school_id, title_th, description_th, grade_level, subject,
    learning_strand_id, mission_type, target_app_tab, target_score,
    exp_reward, gems_reward, skill_tags
)
SELECT
    md5(s.id || ':thai-reading-primary')::uuid,
    s.id,
    'อ่านให้เข้าใจ 1 เรื่องราว',
    'อ่านข้อความสั้นและตอบคำถามอ้างเหตุผลอย่างน้อย 80%',
    'ประถม',
    'ภาษาไทย',
    'thai',
    'quiz',
    'games',
    80,
    80,
    20,
    '["การอ่านจับใจความ","การใช้เหตุผล"]'::jsonb
FROM public.schools s
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.game_curriculum_missions (
    id, school_id, title_th, description_th, grade_level, subject,
    learning_strand_id, mission_type, target_app_tab, target_score,
    exp_reward, gems_reward, skill_tags
)
SELECT
    md5(s.id || ':math-city-primary')::uuid, s.id,
    'วางแผนงบในเมืองจำลอง',
    'แก้โจทย์คณิตและจัดงบรายวันโดยไม่เกินพลังงานหรือยอดเงิน',
    'ประถม', 'คณิตศาสตร์', 'math', 'lab', 'school_farm',
    80, 90, 25, '["การคำนวณ","การวางแผน"]'::jsonb
FROM public.schools s
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.game_curriculum_missions (
    id, school_id, title_th, description_th, grade_level, subject,
    mission_type, target_app_tab, target_score, exp_reward, gems_reward, skill_tags
)
SELECT
    md5(s.id || ':ai-tutor-middle')::uuid, s.id,
    'สื่อสารเชิงวิเคราะห์กับ AI Tutor',
    'ตั้งคำถามต้นเรื่อง เจาะคำถามต่อและสรุปสิ่งที่เรียนรู้ 1 หัวข้อ',
    'มัธยมต้น', 'ทักษะการเรียนรู้', 'ai_tutor', 'socratic_tutor',
    75, 100, 30, '["การตั้งคำถาม","การสรุปสาระ"]'::jsonb
FROM public.schools s
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.game_curriculum_missions (
    id, school_id, title_th, description_th, grade_level, subject,
    learning_strand_id, mission_type, target_app_tab, target_score,
    exp_reward, gems_reward, skill_tags
)
SELECT
    md5(s.id || ':coop-boss-middle')::uuid, s.id,
    'ร่วมทีมพิชิต Boss Raid',
    'ทำงานร่วมกับเพื่อนและส่งคำตอบที่มีเหตุผลในภารกิจทีม',
    'มัธยมต้น', 'วิทยาศาสตร์และเทคโนโลยี', 'science_tech',
    'cooperative', 'boss_raid', 70, 120, 35,
    '["การทำงานเป็นทีม","การแก้ปัญหา"]'::jsonb
FROM public.schools s
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.game_curriculum_missions (
    id, school_id, title_th, description_th, grade_level, subject,
    mission_type, target_app_tab, target_score, exp_reward, gems_reward, skill_tags
)
SELECT
    md5(s.id || ':portfolio-high')::uuid, s.id,
    'จัดทำผลงานเพื่อสื่อสาร',
    'สร้างผลงานวิชาหลักพร้อมคำอธิบายกระบวนการคิดและอัปโหลดเข้าสู่แฟ้มผลงาน',
    'มัธยมปลาย', 'ทุกกลุ่มสาระ', 'portfolio', 'portfolio',
    80, 150, 40, '["Portfolio","การสื่อสาร"]'::jsonb
FROM public.schools s
ON CONFLICT (id) DO NOTHING;

CREATE INDEX IF NOT EXISTS game_mission_progress_school_status_idx
    ON public.game_mission_progress (school_id, status, mission_id);
CREATE INDEX IF NOT EXISTS game_mission_progress_student_idx
    ON public.game_mission_progress (school_id, student_id);

ALTER TABLE public.game_curriculum_missions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.game_mission_progress ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "School members read published curriculum missions" ON public.game_curriculum_missions;
CREATE POLICY "School members read published curriculum missions"
    ON public.game_curriculum_missions FOR SELECT
    USING (
        public.has_school_role(school_id, ARRAY['super_admin','admin','teacher','student','parent'])
        AND (is_published OR public.has_school_role(school_id, ARRAY['super_admin','admin','teacher']))
    );

DROP POLICY IF EXISTS "Staff manage curriculum missions" ON public.game_curriculum_missions;
CREATE POLICY "Staff manage curriculum missions"
    ON public.game_curriculum_missions FOR ALL
    USING (public.has_school_role(school_id, ARRAY['super_admin','admin','teacher']))
    WITH CHECK (public.has_school_role(school_id, ARRAY['super_admin','admin','teacher']));

DROP POLICY IF EXISTS "Users read own mission progress" ON public.game_mission_progress;
CREATE POLICY "Users read own mission progress"
    ON public.game_mission_progress FOR SELECT
    USING (
        user_id = auth.uid()
        OR public.has_school_role(school_id, ARRAY['super_admin','admin','teacher','parent'])
    );

DROP POLICY IF EXISTS "Users start own mission progress" ON public.game_mission_progress;
CREATE POLICY "Users start own mission progress"
    ON public.game_mission_progress FOR INSERT
    WITH CHECK (
        user_id = auth.uid()
        AND public.has_school_role(school_id, ARRAY['super_admin','admin','teacher','student','parent'])
    );

DROP POLICY IF EXISTS "Users update own mission progress" ON public.game_mission_progress;
CREATE POLICY "Users update own mission progress"
    ON public.game_mission_progress FOR UPDATE
    USING (
        user_id = auth.uid()
        OR public.has_school_role(school_id, ARRAY['super_admin','admin','teacher'])
    )
    WITH CHECK (
        user_id = auth.uid()
        OR public.has_school_role(school_id, ARRAY['super_admin','admin','teacher'])
    );

CREATE OR REPLACE FUNCTION public.complete_game_mission(
    p_school_id TEXT,
    p_mission_id UUID,
    p_score INTEGER,
    p_evidence_urls JSONB DEFAULT '[]'::jsonb
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
    v_user UUID := auth.uid();
    v_mission public.game_curriculum_missions%ROWTYPE;
    v_score INTEGER := GREATEST(0, LEAST(100, COALESCE(p_score, 0)));
    v_completed BOOLEAN;
    v_attempts INTEGER;
    v_was_completed BOOLEAN := false;
BEGIN
    IF v_user IS NULL THEN RAISE EXCEPTION 'authentication required'; END IF;
    IF NOT public.has_school_role(p_school_id, ARRAY['super_admin','admin','teacher','student','parent']) THEN
        RAISE EXCEPTION 'not a school member';
    END IF;

    SELECT * INTO v_mission
    FROM public.game_curriculum_missions
    WHERE id = p_mission_id
      AND school_id = p_school_id
      AND is_published
    FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'mission not found or unpublished'; END IF;

    SELECT COALESCE(status = 'completed', false)
    INTO v_was_completed
    FROM public.game_mission_progress
    WHERE school_id = p_school_id
      AND mission_id = p_mission_id
      AND user_id = v_user;

    INSERT INTO public.game_mission_progress (
        school_id, mission_id, user_id, status, score, attempts, evidence_urls, completed_at, updated_at
    ) VALUES (
        p_school_id, p_mission_id, v_user, 'in_progress', v_score, 1,
        CASE WHEN jsonb_typeof(p_evidence_urls) = 'array' THEN p_evidence_urls ELSE '[]'::jsonb END,
        NULL, NOW()
    )
    ON CONFLICT (school_id, mission_id, user_id)
    DO UPDATE SET
        score = GREATEST(public.game_mission_progress.score, v_score),
        attempts = public.game_mission_progress.attempts + 1,
        status = CASE
            WHEN GREATEST(public.game_mission_progress.score, v_score) >= v_mission.target_score
            THEN 'completed'
            ELSE 'in_progress'
        END,
        evidence_urls = CASE
            WHEN jsonb_typeof(p_evidence_urls) = 'array'
            THEN public.game_mission_progress.evidence_urls || p_evidence_urls
            ELSE public.game_mission_progress.evidence_urls
        END,
        completed_at = CASE
            WHEN GREATEST(public.game_mission_progress.score, v_score) >= v_mission.target_score
            THEN COALESCE(public.game_mission_progress.completed_at, NOW())
            ELSE NULL
        END,
        updated_at = NOW()
    RETURNING attempts INTO v_attempts;

    v_completed := v_score >= v_mission.target_score;
    RETURN jsonb_build_object(
        'missionId', p_mission_id,
        'score', v_score,
        'attempts', v_attempts,
        'completed', v_completed,
        'expReward', CASE WHEN v_completed AND NOT v_was_completed THEN v_mission.exp_reward ELSE 0 END,
        'gemsReward', CASE WHEN v_completed AND NOT v_was_completed THEN v_mission.gems_reward ELSE 0 END
    );
END;
$$;

GRANT SELECT, INSERT, UPDATE ON public.game_curriculum_missions TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.game_mission_progress TO authenticated;
GRANT EXECUTE ON FUNCTION public.complete_game_mission(TEXT, UUID, INTEGER, JSONB) TO authenticated;

NOTIFY pgrst, 'reload schema';
