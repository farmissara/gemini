DROP POLICY IF EXISTS "Users read own learning events" ON public.game_learning_events;

CREATE POLICY "Users read own learning events"
    ON public.game_learning_events FOR SELECT
    USING (
        user_id = auth.uid()
        OR public.has_school_role(school_id, ARRAY['super_admin','admin','teacher'])
    );
