DO $$
DECLARE
    table_name TEXT;
BEGIN
    FOREACH table_name IN ARRAY ARRAY[
        'game_mission_progress',
        'game_guilds',
        'game_guild_members',
        'game_tournament_entries'
    ] LOOP
        IF NOT COALESCE((
            SELECT relrowsecurity
            FROM pg_class
            WHERE oid = format('public.%I', table_name)::regclass
        ), false) THEN
            RAISE EXCEPTION 'RLS must be enabled on public.%', table_name;
        END IF;
    END LOOP;

    IF has_table_privilege('authenticated', 'public.game_mission_progress', 'INSERT')
       OR has_table_privilege('authenticated', 'public.game_mission_progress', 'UPDATE')
       OR has_table_privilege('authenticated', 'public.game_mission_progress', 'DELETE')
       OR has_table_privilege('authenticated', 'public.game_guilds', 'INSERT')
       OR has_table_privilege('authenticated', 'public.game_guilds', 'UPDATE')
       OR has_table_privilege('authenticated', 'public.game_guilds', 'DELETE')
       OR has_table_privilege('authenticated', 'public.game_guild_members', 'INSERT')
       OR has_table_privilege('authenticated', 'public.game_guild_members', 'UPDATE')
       OR has_table_privilege('authenticated', 'public.game_guild_members', 'DELETE')
       OR has_table_privilege('authenticated', 'public.game_tournament_entries', 'INSERT')
       OR has_table_privilege('authenticated', 'public.game_tournament_entries', 'UPDATE')
       OR has_table_privilege('authenticated', 'public.game_tournament_entries', 'DELETE') THEN
        RAISE EXCEPTION 'Authenticated users must not write mission, guild, or tournament integrity fields directly';
    END IF;

    IF to_regprocedure('public.complete_game_mission(text,uuid,integer,jsonb)') IS NOT NULL THEN
        RAISE EXCEPTION 'Unreviewed mission completion RPC must not remain available';
    END IF;

    IF has_function_privilege(
        'anon',
        'public.submit_game_mission_for_review(text,uuid,text)',
        'EXECUTE'
    ) OR has_function_privilege(
        'anon',
        'public.review_game_mission_submission(text,uuid,uuid,boolean,text)',
        'EXECUTE'
    ) OR has_function_privilege(
        'anon',
        'public.claim_game_mission_reward(text,uuid)',
        'EXECUTE'
    ) THEN
        RAISE EXCEPTION 'Anonymous users must not execute curriculum mission functions';
    END IF;
END;
$$;
