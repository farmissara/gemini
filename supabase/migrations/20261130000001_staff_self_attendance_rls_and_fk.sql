-- Fix teacher/staff self-attendance RLS, foreign key validation, and selfie storage upload policies.
-- Teachers/staff store their own teacher_id (or auth uid) in public.attendance.student_id,
-- which previously failed both RLS (teacher_can_access_student only checks students) and
-- student-only foreign keys on public.attendance(student_id).

BEGIN;

-- 1. Drop student-only foreign keys on public.attendance so staff attendance can share the table.
DO $$
DECLARE
    fk RECORD;
BEGIN
    FOR fk IN
        SELECT con.conname
        FROM pg_constraint con
        WHERE con.conrelid = 'public.attendance'::regclass
          AND con.contype = 'f'
          AND con.confrelid = 'public.students'::regclass
    LOOP
        EXECUTE format('ALTER TABLE public.attendance DROP CONSTRAINT IF EXISTS %I', fk.conname);
    END LOOP;
END $$;

-- 2. Enforce referential integrity for students, teachers, and active staff user profiles via trigger.
CREATE OR REPLACE FUNCTION public.validate_attendance_target_person()
RETURNS TRIGGER
LANGUAGE PLPGSQL
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    IF NEW.school_id IS NULL OR BTRIM(NEW.school_id) = '' THEN
        RAISE EXCEPTION 'Attendance record requires a valid school_id' USING ERRCODE = '23502';
    END IF;

    IF NEW.student_id IS NULL OR BTRIM(NEW.student_id) = '' THEN
        RAISE EXCEPTION 'Attendance record requires a valid target student_id' USING ERRCODE = '23502';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM public.students s
        WHERE s.id = NEW.student_id
          AND s.school_id = NEW.school_id
    ) THEN
        RETURN NEW;
    END IF;

    IF EXISTS (
        SELECT 1
        FROM public.teachers t
        WHERE t.id = NEW.student_id
          AND t.school_id = NEW.school_id
    ) THEN
        RETURN NEW;
    END IF;

    IF EXISTS (
        SELECT 1
        FROM public.user_profiles p
        WHERE p.id::TEXT = NEW.student_id
          AND p.status = 'active'
          AND p.role IN ('super_admin', 'admin', 'teacher')
          AND (p.role = 'super_admin' OR p.school_id = NEW.school_id)
    ) THEN
        RETURN NEW;
    END IF;

    RAISE EXCEPTION 'Attendance target % does not belong to school %', NEW.student_id, NEW.school_id
        USING ERRCODE = '23503';
END;
$$;

DROP TRIGGER IF EXISTS trg_validate_attendance_target_person ON public.attendance;
CREATE TRIGGER trg_validate_attendance_target_person
    BEFORE INSERT OR UPDATE OF school_id, student_id ON public.attendance
    FOR EACH ROW
    EXECUTE FUNCTION public.validate_attendance_target_person();

-- Preserve ON DELETE CASCADE cleanup when a student or teacher record is deleted.
CREATE OR REPLACE FUNCTION public.cascade_delete_attendance_on_person_delete()
RETURNS TRIGGER
LANGUAGE PLPGSQL
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    DELETE FROM public.attendance
    WHERE school_id = OLD.school_id
      AND student_id = OLD.id;
    RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS trg_students_cascade_attendance_delete ON public.students;
CREATE TRIGGER trg_students_cascade_attendance_delete
    AFTER DELETE ON public.students
    FOR EACH ROW
    EXECUTE FUNCTION public.cascade_delete_attendance_on_person_delete();

DROP TRIGGER IF EXISTS trg_teachers_cascade_attendance_delete ON public.teachers;
CREATE TRIGGER trg_teachers_cascade_attendance_delete
    AFTER DELETE ON public.teachers
    FOR EACH ROW
    EXECUTE FUNCTION public.cascade_delete_attendance_on_person_delete();

-- 3. Allow teachers/staff to verify whether an attendance row targets themselves.
CREATE OR REPLACE FUNCTION public.is_own_staff_attendance_target(
    target_school_id TEXT,
    target_person_id TEXT
)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
    SELECT target_school_id IS NOT NULL
       AND target_person_id IS NOT NULL
       AND auth.uid() IS NOT NULL
       AND public.has_school_role(target_school_id, ARRAY['super_admin', 'admin', 'teacher'])
       AND EXISTS (
           SELECT 1
           FROM public.user_profiles profile
           LEFT JOIN auth.users auth_user ON auth_user.id = profile.id
           WHERE profile.id = auth.uid()
             AND profile.status = 'active'
             AND (profile.role = 'super_admin' OR profile.school_id = target_school_id)
             AND (
                 target_person_id = auth.uid()::TEXT
                 OR EXISTS (
                     SELECT 1
                     FROM public.teachers teacher
                     WHERE teacher.school_id = target_school_id
                       AND teacher.id = target_person_id
                       AND lower(trim(coalesce(teacher.email, ''))) <> ''
                       AND lower(trim(coalesce(teacher.email, ''))) = lower(
                           trim(coalesce(nullif(auth.jwt() ->> 'email', ''), auth_user.email, ''))
                       )
                 )
             )
       )
$$;

REVOKE ALL ON FUNCTION public.is_own_staff_attendance_target(TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_own_staff_attendance_target(TEXT, TEXT) TO authenticated;

-- 4. Update public.attendance RLS policies to allow teachers' own check-in/check-out alongside student scoping.
DROP POLICY IF EXISTS "Users can read permitted attendance" ON public.attendance;
CREATE POLICY "Users can read permitted attendance" ON public.attendance
    FOR SELECT USING (
        school_id IS NOT NULL
        AND (
            public.has_school_role(school_id, ARRAY['super_admin', 'admin'])
            OR (
                public.has_school_role(school_id, ARRAY['teacher'])
                AND (
                    public.is_own_staff_attendance_target(school_id, student_id)
                    OR public.teacher_can_access_student(school_id, student_id, NULL)
                )
            )
            OR public.can_access_student(student_id)
        )
    );

DROP POLICY IF EXISTS "School staff can manage attendance" ON public.attendance;
CREATE POLICY "School staff can manage attendance" ON public.attendance
    FOR ALL USING (
        school_id IS NOT NULL
        AND (
            public.has_school_role(school_id, ARRAY['super_admin', 'admin'])
            OR (
                public.has_school_role(school_id, ARRAY['teacher'])
                AND (
                    public.is_own_staff_attendance_target(school_id, student_id)
                    OR (
                        public.teacher_can_access_student(school_id, student_id, NULL)
                        AND public.has_role_permission(school_id, 'recordAttendance')
                    )
                )
            )
        )
    )
    WITH CHECK (
        school_id IS NOT NULL
        AND (
            public.has_school_role(school_id, ARRAY['super_admin', 'admin'])
            OR (
                public.has_school_role(school_id, ARRAY['teacher'])
                AND (
                    public.is_own_staff_attendance_target(school_id, student_id)
                    OR (
                        public.teacher_can_access_student(school_id, student_id, NULL)
                        AND public.has_role_permission(school_id, 'recordAttendance')
                    )
                )
            )
        )
    );

-- 5. Allow school staff (super_admin, admin, teacher) to upload and clean up their own attendance selfies.
DROP POLICY IF EXISTS "School staff can upload own attendance selfies" ON storage.objects;
CREATE POLICY "School staff can upload own attendance selfies" ON storage.objects
    FOR INSERT TO authenticated WITH CHECK (
        bucket_id = 'attendance-selfies'
        AND COALESCE((storage.foldername(name))[1], '') <> ''
        AND (storage.foldername(name))[2] = auth.uid()::TEXT
        AND public.has_school_role((storage.foldername(name))[1], ARRAY['super_admin', 'admin', 'teacher'])
    );

DROP POLICY IF EXISTS "School staff can remove unattached attendance selfies" ON storage.objects;
CREATE POLICY "School staff can remove unattached attendance selfies" ON storage.objects
    FOR DELETE TO authenticated USING (
        bucket_id = 'attendance-selfies'
        AND COALESCE((storage.foldername(name))[1], '') <> ''
        AND (storage.foldername(name))[2] = auth.uid()::TEXT
        AND public.has_school_role((storage.foldername(name))[1], ARRAY['super_admin', 'admin', 'teacher'])
        AND NOT EXISTS (
            SELECT 1
            FROM public.attendance record
            WHERE record.photo_url = name
        )
    );

NOTIFY pgrst, 'reload schema';

COMMIT;
