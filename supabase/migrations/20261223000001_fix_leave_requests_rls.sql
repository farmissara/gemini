BEGIN;

-- Fix leave_requests RLS policies so teachers can submit/read their own leave requests
-- whether user_id stores auth.uid() or their linked teachers.id record ID, and so
-- teachers with recordAttendance permission can submit pending leave requests for
-- assigned students. All approval / self-approval protections remain strictly enforced.

DROP POLICY IF EXISTS "Teachers read own leave requests" ON public.leave_requests;
CREATE POLICY "Teachers read own leave requests" ON public.leave_requests
    FOR SELECT USING (
        user_role = 'teacher'
        AND public.has_school_role(school_id, ARRAY['teacher'])
        AND (
            user_id = auth.uid()::TEXT
            OR public.is_own_staff_attendance_target(school_id, user_id)
        )
    );

DROP POLICY IF EXISTS "Teachers submit own leave requests" ON public.leave_requests;
CREATE POLICY "Teachers submit own leave requests" ON public.leave_requests
    FOR INSERT WITH CHECK (
        user_role = 'teacher'
        AND status = 'pending'
        AND public.has_school_role(school_id, ARRAY['teacher'])
        AND (
            user_id = auth.uid()::TEXT
            OR public.is_own_staff_attendance_target(school_id, user_id)
        )
    );

DROP POLICY IF EXISTS "Teachers submit assigned student leave requests" ON public.leave_requests;
CREATE POLICY "Teachers submit assigned student leave requests" ON public.leave_requests
    FOR INSERT WITH CHECK (
        user_role = 'student'
        AND status = 'pending'
        AND public.has_school_role(school_id, ARRAY['teacher'])
        AND public.has_role_permission(school_id, 'recordAttendance')
        AND (
            public.teacher_can_access_student(school_id, user_id, NULL)
            OR (
                leave_scope = 'period_hourly'
                AND course_id IS NOT NULL
                AND public.can_manage_lms_course(school_id, course_id)
            )
        )
    );

NOTIFY pgrst, 'reload schema';

COMMIT;
