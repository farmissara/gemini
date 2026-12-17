BEGIN;

ALTER TABLE public.user_profiles
    ADD COLUMN IF NOT EXISTS email TEXT;

UPDATE public.user_profiles profile
SET email = lower(trim(account.email))
FROM auth.users account
WHERE account.id = profile.id
  AND lower(trim(coalesce(account.email, ''))) <> ''
  AND (profile.email IS DISTINCT FROM lower(trim(account.email)));

CREATE OR REPLACE FUNCTION public.sync_user_profile_email()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    UPDATE public.user_profiles
    SET email = NULLIF(lower(trim(NEW.email)), '')
    WHERE id = NEW.id;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_email_sync ON auth.users;
CREATE TRIGGER on_auth_user_email_sync
    AFTER INSERT OR UPDATE OF email ON auth.users
    FOR EACH ROW
    EXECUTE FUNCTION public.sync_user_profile_email();

NOTIFY pgrst, 'reload schema';

COMMIT;
