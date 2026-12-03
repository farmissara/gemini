BEGIN;

CREATE INDEX IF NOT EXISTS idx_attendance_school_date_student
    ON public.attendance (school_id, date DESC, student_id);

CREATE INDEX IF NOT EXISTS idx_leave_requests_school_status_dates
    ON public.leave_requests (school_id, status, start_date, end_date);

NOTIFY pgrst, 'reload schema';

COMMIT;
