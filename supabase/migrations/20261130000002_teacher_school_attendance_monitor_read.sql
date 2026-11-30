BEGIN;

-- Allow teachers in the same school to read school-wide attendance monitor data
-- (students, teachers, attendance, leave_requests, and attendance selfies),
-- while keeping all INSERT / UPDATE / DELETE write policies strictly scoped.

DROP POLICY IF EXISTS "Members can read school students" ON public.students;
CREATE POLICY "Members can read school students" ON public.students
    FOR SELECT USING (
        school_id IS NOT NULL
        AND (
            public.has_school_role(school_id, ARRAY['super_admin', 'admin', 'teacher'])
            OR public.can_access_student(id)
        )
    );

DROP POLICY IF EXISTS "School members can read teachers" ON public.teachers;
CREATE POLICY "School members can read teachers" ON public.teachers
    FOR SELECT USING (
        school_id IS NOT NULL
        AND public.has_school_role(school_id, ARRAY['super_admin', 'admin', 'teacher', 'student', 'parent'])
    );

DROP POLICY IF EXISTS "Users can read permitted attendance" ON public.attendance;
CREATE POLICY "Users can read permitted attendance" ON public.attendance
    FOR SELECT USING (
        school_id IS NOT NULL
        AND (
            public.has_school_role(school_id, ARRAY['super_admin', 'admin', 'teacher'])
            OR public.is_own_staff_attendance_target(school_id, student_id)
            OR public.can_access_student(student_id)
        )
    );

DROP POLICY IF EXISTS "Teachers read school leave requests for monitor" ON public.leave_requests;
CREATE POLICY "Teachers read school leave requests for monitor" ON public.leave_requests
    FOR SELECT USING (
        school_id IS NOT NULL
        AND public.has_school_role(school_id, ARRAY['teacher'])
    );

DROP POLICY IF EXISTS "Users can read permitted attendance selfies" ON storage.objects;
CREATE POLICY "Users can read permitted attendance selfies" ON storage.objects
    FOR SELECT TO authenticated USING (
        bucket_id = 'attendance-selfies'
        AND (
            (storage.foldername(name))[2] = auth.uid()::text
            OR public.has_school_role(
                (storage.foldername(name))[1],
                ARRAY['super_admin', 'admin', 'teacher']
            )
            OR EXISTS (
                SELECT 1
                FROM public.attendance record
                WHERE record.photo_url = name
                  AND public.can_access_student(record.student_id)
            )
        )
    );

NOTIFY pgrst, 'reload schema';

COMMIT;
