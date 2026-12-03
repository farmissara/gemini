BEGIN;

-- ============================================================================
-- 1. UNIFIED SCHOOL PORTAL LOGIN RESOLUTION (STUDENTS + PARENTS WITHOUT EMAIL)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.resolve_portal_login_email(
    target_school_id TEXT,
    identifier TEXT,
    target_role TEXT DEFAULT 'student'
)
RETURNS TEXT
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
    clean_role TEXT := LOWER(BTRIM(COALESCE(target_role, 'student')));
    clean_ident TEXT := LOWER(BTRIM(COALESCE(identifier, '')));
    digits_ident TEXT := REGEXP_REPLACE(clean_ident, '[^0-9]', '', 'g');
    matched_email TEXT;
BEGIN
    IF clean_ident = '' OR target_school_id IS NULL OR BTRIM(target_school_id) = '' THEN
        RETURN NULL;
    END IF;

    IF clean_role = 'parent' THEN
        SELECT candidate.email
        INTO matched_email
        FROM (
            SELECT
                u.email::TEXT AS email,
                CASE
                    WHEN LENGTH(digits_ident) >= 8
                         AND REGEXP_REPLACE(COALESCE(p.phone, ''), '[^0-9]', '', 'g') = digits_ident
                        THEN 0
                    WHEN LOWER(BTRIM(COALESCE(p.phone, ''))) = clean_ident
                        THEN 0
                    ELSE 1
                END AS match_priority,
                p.created_at
            FROM public.schools s
            JOIN public.user_profiles p
                ON p.school_id = s.id
               AND p.role = 'parent'
               AND p.status = 'active'
            JOIN auth.users u ON u.id = p.id
            WHERE s.id = target_school_id
              AND s.status = 'active'
              AND (
                  (LENGTH(digits_ident) >= 8 AND REGEXP_REPLACE(COALESCE(p.phone, ''), '[^0-9]', '', 'g') = digits_ident)
                  OR (COALESCE(p.phone, '') <> '' AND LOWER(BTRIM(p.phone)) = clean_ident)
                  OR EXISTS (
                      SELECT 1
                      FROM public.parent_student_links link
                      JOIN public.students st
                          ON st.id = link.student_id
                         AND st.school_id = link.school_id
                      WHERE link.profile_id = p.id
                        AND link.school_id = target_school_id
                        AND (
                            LOWER(BTRIM(st.student_id_number)) = clean_ident
                            OR (
                                LENGTH(digits_ident) >= 8
                                AND REGEXP_REPLACE(COALESCE(st.guardian_phone, ''), '[^0-9]', '', 'g') = digits_ident
                            )
                        )
                  )
                  OR EXISTS (
                      SELECT 1
                      FROM public.students st_direct
                      WHERE st_direct.id = p.student_id
                        AND st_direct.school_id = target_school_id
                        AND LOWER(BTRIM(st_direct.student_id_number)) = clean_ident
                  )
              )
            ORDER BY match_priority ASC, p.created_at ASC
            LIMIT 1
        ) candidate;

        RETURN matched_email;
    END IF;

    -- Default: student sign-in by student_id_number
    SELECT u.email::TEXT
    INTO matched_email
    FROM public.students st
    JOIN public.schools s ON s.id = st.school_id
    JOIN public.user_profiles p ON p.student_id = st.id AND p.school_id = st.school_id
    JOIN auth.users u ON u.id = p.id
    WHERE st.school_id = target_school_id
      AND s.status = 'active'
      AND COALESCE(s.student_login_identifier_type, 'both') IN ('student_id_only', 'both')
      AND p.role = 'student'
      AND p.status = 'active'
      AND LOWER(BTRIM(st.student_id_number)) = clean_ident
    LIMIT 1;

    RETURN matched_email;
END;
$$;

REVOKE ALL ON FUNCTION public.resolve_portal_login_email(TEXT, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.resolve_portal_login_email(TEXT, TEXT, TEXT) TO anon, authenticated;

-- ============================================================================
-- 2. ALLOW BOTH STUDENTS AND PARENTS TO COMPLETE FIRST-LOGIN PASSWORD CHANGE
-- ============================================================================
CREATE OR REPLACE FUNCTION public.complete_student_password_change()
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
BEGIN
    UPDATE public.user_profiles profile
    SET must_change_password = FALSE,
        temporary_password_issued_at = NULL,
        temporary_password_expires_at = NULL
    FROM auth.users account
    WHERE profile.id = auth.uid()
      AND profile.id = account.id
      AND profile.role IN ('student', 'parent')
      AND profile.status = 'active'
      AND profile.must_change_password
      AND profile.temporary_password_issued_at IS NOT NULL
      AND account.updated_at > profile.temporary_password_issued_at;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'A new password must be set before this account can be activated.';
    END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.complete_student_password_change() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.complete_student_password_change() TO authenticated;

-- ============================================================================
-- 3. MASK SYNTHETIC INTERNAL EMAILS IN STAFF/PARENT ACCOUNT LISTING
-- ============================================================================
CREATE OR REPLACE FUNCTION public.list_school_staff_parent_accounts(target_school_id TEXT)
RETURNS TABLE (
    id UUID,
    school_id TEXT,
    role TEXT,
    full_name_th TEXT,
    full_name_en TEXT,
    email TEXT,
    phone TEXT,
    status TEXT,
    linked_student_ids TEXT[],
    created_at TIMESTAMPTZ
)
LANGUAGE PLPGSQL
STABLE
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
BEGIN
    IF NOT public.has_school_role(target_school_id, ARRAY['super_admin', 'admin']) THEN
        RAISE EXCEPTION 'Only school administrators can view staff and parent accounts';
    END IF;

    RETURN QUERY
    SELECT
        p.id,
        p.school_id,
        p.role,
        p.full_name_th,
        p.full_name_en,
        CASE
            WHEN u.email LIKE '%@accounts.eduverse.invalid' THEN NULL
            ELSE u.email::TEXT
        END AS email,
        p.phone,
        p.status,
        COALESCE(
            (
                SELECT ARRAY_AGG(l.student_id)
                FROM public.parent_student_links l
                WHERE l.profile_id = p.id
                  AND l.school_id = p.school_id
            ),
            ARRAY[]::TEXT[]
        ) AS linked_student_ids,
        p.created_at
    FROM public.user_profiles p
    LEFT JOIN auth.users u ON u.id = p.id
    WHERE p.school_id = target_school_id
      AND p.role IN ('teacher', 'parent')
    ORDER BY
        CASE WHEN p.status = 'pending' THEN 0 WHEN p.status = 'active' THEN 1 ELSE 2 END,
        p.role,
        p.created_at DESC;
END;
$$;

REVOKE ALL ON FUNCTION public.list_school_staff_parent_accounts(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.list_school_staff_parent_accounts(TEXT) TO authenticated;

NOTIFY pgrst, 'reload schema';

COMMIT;
