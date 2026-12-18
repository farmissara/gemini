-- =========================================================================
-- EduVerse - Supabase PostgreSQL Schema & RLS Policies
-- Compatible with Supabase SQL Editor
-- =========================================================================

-- Enable UUID extension if not enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Revoke the legacy unrestricted policies before any migration can fail.
DO $$
BEGIN
    IF to_regclass('public.schools') IS NOT NULL THEN
        DROP POLICY IF EXISTS "Public schools access" ON public.schools;
    END IF;
    IF to_regclass('public.students') IS NOT NULL THEN
        DROP POLICY IF EXISTS "Public students access" ON public.students;
    END IF;
    IF to_regclass('public.courses') IS NOT NULL THEN
        DROP POLICY IF EXISTS "Public courses access" ON public.courses;
    END IF;
    IF to_regclass('public.grades') IS NOT NULL THEN
        DROP POLICY IF EXISTS "Public grades access" ON public.grades;
    END IF;
    IF to_regclass('public.attendance') IS NOT NULL THEN
        DROP POLICY IF EXISTS "Public attendance access" ON public.attendance;
    END IF;
    IF to_regclass('public.invoices') IS NOT NULL THEN
        DROP POLICY IF EXISTS "Public invoices access" ON public.invoices;
    END IF;
    IF to_regclass('public.announcements') IS NOT NULL THEN
        DROP POLICY IF EXISTS "Public announcements access" ON public.announcements;
    END IF;
END $$;

-- 1. SCHOOLS TABLE
CREATE TABLE IF NOT EXISTS public.schools (
    id TEXT PRIMARY KEY,
    code TEXT NOT NULL UNIQUE,
    name_th TEXT NOT NULL,
    name_en TEXT NOT NULL,
    slug TEXT NOT NULL,
    type TEXT DEFAULT 'public',
    province TEXT DEFAULT 'กรุงเทพมหานคร',
    address TEXT,
    phone TEXT,
    email TEXT,
    logo_url TEXT,
    primary_color TEXT DEFAULT '#0284c7',
    students_count INTEGER DEFAULT 0,
    teachers_count INTEGER DEFAULT 0,
    academic_year TEXT DEFAULT '2569 (2026)',
    current_semester TEXT DEFAULT '1',
    semester_options JSONB NOT NULL DEFAULT '["1", "2", "Summer"]'::jsonb,
    teaching_load_min_periods INTEGER NOT NULL DEFAULT 12 CHECK (teaching_load_min_periods BETWEEN 0 AND 60),
    teaching_load_max_periods INTEGER NOT NULL DEFAULT 22 CHECK (teaching_load_max_periods BETWEEN 0 AND 60),
    grading_system TEXT NOT NULL DEFAULT 'thai' CHECK (grading_system IN ('thai', 'international')),
    staff_position_options JSONB NOT NULL DEFAULT '["นักการภารโรง", "เจ้าหน้าที่ธุรการ", "ครูอัตราจ้าง", "ครูผู้ช่วย", "ครู", "รองผู้อำนวยการ", "ผู้อำนวยการ"]'::jsonb,
    room_options JSONB NOT NULL DEFAULT '[]'::jsonb,
    grade_level_international_mappings JSONB NOT NULL DEFAULT '{}'::jsonb,
    show_primary_course_credits BOOLEAN NOT NULL DEFAULT FALSE,
    line_oa_id TEXT DEFAULT '@eduverse_th',
    status TEXT DEFAULT 'active',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT schools_teaching_load_thresholds_check
        CHECK (teaching_load_min_periods <= teaching_load_max_periods)
);

-- 2. STUDENTS TABLE
CREATE TABLE IF NOT EXISTS public.students (
    id TEXT PRIMARY KEY,
    school_id TEXT REFERENCES public.schools(id) ON DELETE CASCADE,
    student_id_number TEXT NOT NULL,
    national_id TEXT,
    first_name_en TEXT NOT NULL,
    last_name_en TEXT NOT NULL,
    first_name_th TEXT NOT NULL,
    last_name_th TEXT NOT NULL,
    gender TEXT DEFAULT 'other',
    date_of_birth TEXT,
    grade_level TEXT,
    room TEXT,
    status TEXT DEFAULT 'active',
    avatar_url TEXT,
    gpa NUMERIC(3,2) DEFAULT 0.00,
    guardian_name TEXT,
    guardian_relation TEXT,
    guardian_phone TEXT,
    guardian_email TEXT,
    line_user_id TEXT,
    line_linked BOOLEAN DEFAULT false,
    line_notify_enabled BOOLEAN DEFAULT false,
    enrolled_date TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT students_id_school_unique UNIQUE (id, school_id)
);

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conrelid = 'public.students'::regclass
          AND conname = 'students_id_school_unique'
    ) THEN
        ALTER TABLE public.students
            ADD CONSTRAINT students_id_school_unique UNIQUE (id, school_id);
    END IF;
END $$;

-- 3. COURSES TABLE
CREATE TABLE IF NOT EXISTS public.courses (
    id TEXT PRIMARY KEY,
    school_id TEXT REFERENCES public.schools(id) ON DELETE CASCADE,
    code TEXT NOT NULL,
    title_en TEXT NOT NULL,
    title_th TEXT NOT NULL,
    category TEXT DEFAULT 'core',
    course_type TEXT,
    learning_area TEXT,
    credits NUMERIC(3,1) DEFAULT 1.0,
    weekly_hours NUMERIC(5,2),
    total_hours NUMERIC(7,2),
    min_attendance_hours NUMERIC(7,2),
    teacher_name TEXT,
    teacher_email TEXT,
    department TEXT,
    schedule TEXT,
    room TEXT,
    academic_year TEXT,
    semester TEXT DEFAULT '1',
    enrolled_student_ids JSONB DEFAULT '[]'::jsonb,
    description TEXT,
    cover_image TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT courses_id_school_unique UNIQUE (id, school_id)
);

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conrelid = 'public.courses'::regclass
          AND conname = 'courses_id_school_unique'
    ) THEN
        ALTER TABLE public.courses
            ADD CONSTRAINT courses_id_school_unique UNIQUE (id, school_id);
    END IF;
END $$;

-- 3.1 TEACHERS TABLE (HRMS & DPA Staff System)
CREATE TABLE IF NOT EXISTS public.teachers (
    id TEXT PRIMARY KEY,
    school_id TEXT REFERENCES public.schools(id) ON DELETE CASCADE,
    teacher_id_number TEXT NOT NULL,
    full_name_th TEXT NOT NULL,
    full_name_en TEXT NOT NULL,
    gender TEXT DEFAULT 'other',
    email TEXT,
    phone TEXT,
    avatar_url TEXT,
    academic_degree TEXT,
    major TEXT,
    minor TEXT,
    academic_standing TEXT,
    position_title TEXT,
    reports_to_teacher_id TEXT,
    department TEXT,
    teacher_license_no TEXT,
    teaching_subjects JSONB DEFAULT '[]'::jsonb,
    homeroom_classes JSONB DEFAULT '[]'::jsonb,
    teaching_grades JSONB DEFAULT '[]'::jsonb,
    is_school_admin BOOLEAN DEFAULT false,
    line_user_id TEXT,
    line_linked BOOLEAN DEFAULT false,
    other_skills JSONB DEFAULT '[]'::jsonb,
    certifications JSONB DEFAULT '[]'::jsonb,
    teaching_experience_years NUMERIC(4,1) DEFAULT 0,
    pa_score NUMERIC(5,2) DEFAULT 0,
    self_development_plan TEXT,
    pa_portfolio JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT teachers_id_school_unique UNIQUE (id, school_id),
    CONSTRAINT teachers_reports_to_teacher_same_school_fkey
        FOREIGN KEY (reports_to_teacher_id, school_id)
        REFERENCES public.teachers(id, school_id)
        DEFERRABLE INITIALLY DEFERRED,
    CONSTRAINT teachers_no_self_manager CHECK (reports_to_teacher_id IS NULL OR reports_to_teacher_id <> id)
);

ALTER TABLE public.teachers
    ADD COLUMN IF NOT EXISTS pa_portfolio JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE public.teachers
    ADD COLUMN IF NOT EXISTS reports_to_teacher_id TEXT;

CREATE INDEX IF NOT EXISTS idx_teachers_school_reports_to
    ON public.teachers(school_id, reports_to_teacher_id);

-- School-wide bell schedule, including the lunch break (period_number = 0).
CREATE TABLE IF NOT EXISTS public.school_period_times (
    school_id TEXT NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
    period_number SMALLINT NOT NULL CHECK (period_number BETWEEN 0 AND 7),
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    is_break BOOLEAN NOT NULL DEFAULT false,
    PRIMARY KEY (school_id, period_number),
    CHECK (end_time > start_time),
    CHECK ((period_number = 0) = is_break)
);

CREATE TABLE IF NOT EXISTS public.school_campus_gates (
    id TEXT NOT NULL,
    school_id TEXT NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
    name_th TEXT NOT NULL,
    name_en TEXT NOT NULL,
    latitude DOUBLE PRECISION NOT NULL,
    longitude DOUBLE PRECISION NOT NULL,
    radius_meters INTEGER NOT NULL CHECK (radius_meters > 0),
    is_primary BOOLEAN NOT NULL DEFAULT false,
    type TEXT NOT NULL DEFAULT 'main_gate',
    is_active BOOLEAN NOT NULL DEFAULT true,
    PRIMARY KEY (school_id, id)
);

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conrelid = 'public.teachers'::regclass
          AND conname = 'teachers_id_school_unique'
    ) THEN
        ALTER TABLE public.teachers
            ADD CONSTRAINT teachers_id_school_unique UNIQUE (id, school_id);
    END IF;
END $$;

-- 4. GRADES TABLE
CREATE TABLE IF NOT EXISTS public.grades (
    id TEXT PRIMARY KEY,
    school_id TEXT REFERENCES public.schools(id) ON DELETE CASCADE,
    student_id TEXT REFERENCES public.students(id) ON DELETE CASCADE,
    course_id TEXT REFERENCES public.courses(id) ON DELETE CASCADE,
    academic_year TEXT,
    semester TEXT,
    midterm_score NUMERIC(5,2) DEFAULT 0,
    final_score NUMERIC(5,2) DEFAULT 0,
    assignment_score NUMERIC(5,2) DEFAULT 0,
    quiz_score NUMERIC(5,2) DEFAULT 0,
    total_score NUMERIC(5,2) DEFAULT 0,
    letter_grade TEXT DEFAULT 'F',
    grade_point NUMERIC(3,2) DEFAULT 0.00,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT grades_student_school_fk
        FOREIGN KEY (student_id, school_id)
        REFERENCES public.students(id, school_id) ON DELETE CASCADE,
    CONSTRAINT grades_course_school_fk
        FOREIGN KEY (course_id, school_id)
        REFERENCES public.courses(id, school_id) ON DELETE CASCADE
);

-- 5. ATTENDANCE TABLE (stores both student and staff check-in/check-out records;
-- target referential integrity and cascade deletion are enforced via triggers below)
CREATE TABLE IF NOT EXISTS public.attendance (
    id TEXT PRIMARY KEY,
    school_id TEXT NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
    student_id TEXT NOT NULL,
    date TEXT NOT NULL,
    time TEXT NOT NULL,
    status TEXT DEFAULT 'present',
    checkin_method TEXT DEFAULT 'qr_scanner',
    remarks TEXT,
    line_notification_sent BOOLEAN DEFAULT false,
    record_type TEXT NOT NULL DEFAULT 'check_in',
    user_name TEXT,
    photo_url TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.attendance
    ADD COLUMN IF NOT EXISTS record_type TEXT NOT NULL DEFAULT 'check_in',
    ADD COLUMN IF NOT EXISTS user_name TEXT,
    ADD COLUMN IF NOT EXISTS photo_url TEXT;

-- 6. INVOICES TABLE
CREATE TABLE IF NOT EXISTS public.invoices (
    id TEXT PRIMARY KEY,
    school_id TEXT REFERENCES public.schools(id) ON DELETE CASCADE,
    invoice_number TEXT NOT NULL,
    student_id TEXT REFERENCES public.students(id) ON DELETE CASCADE,
    semester TEXT,
    academic_year TEXT,
    issue_date TEXT,
    due_date TEXT,
    total_amount NUMERIC(10,2) DEFAULT 0,
    status TEXT DEFAULT 'pending',
    items JSONB DEFAULT '[]'::jsonb,
    payment_method TEXT,
    paid_at TEXT,
    receipt_number TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT invoices_student_school_fk
        FOREIGN KEY (student_id, school_id)
        REFERENCES public.students(id, school_id) ON DELETE CASCADE
);

-- 7. ANNOUNCEMENTS TABLE
CREATE TABLE IF NOT EXISTS public.announcements (
    id TEXT PRIMARY KEY,
    school_id TEXT REFERENCES public.schools(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    category TEXT DEFAULT 'general',
    target_audience TEXT DEFAULT 'all',
    published_at TEXT,
    author TEXT,
    author_role TEXT,
    pinned BOOLEAN DEFAULT false,
    line_broadcast_sent BOOLEAN DEFAULT false,
    resend_email_sent BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8. SCHOOL ASSIGNMENTS & STUDENT SUBMISSIONS
CREATE TABLE IF NOT EXISTS public.school_assignments (
    id TEXT PRIMARY KEY,
    school_id TEXT NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
    course_id TEXT NOT NULL,
    course_code TEXT NOT NULL DEFAULT '',
    title_th TEXT NOT NULL,
    title_en TEXT NOT NULL DEFAULT '',
    description TEXT NOT NULL DEFAULT '',
    due_date TEXT NOT NULL,
    points NUMERIC(8,2) NOT NULL DEFAULT 0 CHECK (points >= 0),
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'closed')),
    created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT school_assignments_id_school_unique UNIQUE (id, school_id),
    CONSTRAINT school_assignments_course_school_fk
        FOREIGN KEY (course_id, school_id)
        REFERENCES public.courses(id, school_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS public.homework_submissions (
    id TEXT PRIMARY KEY,
    school_id TEXT NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
    assignment_id TEXT NOT NULL,
    student_id TEXT NOT NULL,
    assignment_title TEXT NOT NULL,
    course_code TEXT NOT NULL DEFAULT '',
    course_title_th TEXT NOT NULL DEFAULT '',
    student_name TEXT NOT NULL DEFAULT '',
    student_room TEXT NOT NULL DEFAULT '',
    due_date TEXT NOT NULL,
    submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    status TEXT NOT NULL CHECK (status IN ('submitted', 'late', 'pending', 'graded')),
    file_attachment JSONB,
    text_submission TEXT,
    score NUMERIC(8,2),
    max_score NUMERIC(8,2) NOT NULL DEFAULT 0 CHECK (max_score >= 0),
    teacher_feedback TEXT,
    graded_at TIMESTAMPTZ,
    graded_by TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT homework_submissions_assignment_school_fk
        FOREIGN KEY (assignment_id, school_id)
        REFERENCES public.school_assignments(id, school_id) ON DELETE CASCADE,
    CONSTRAINT homework_submissions_student_school_fk
        FOREIGN KEY (student_id, school_id)
        REFERENCES public.students(id, school_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS school_assignments_school_course_due_idx
    ON public.school_assignments (school_id, course_id, due_date);
CREATE INDEX IF NOT EXISTS homework_submissions_school_assignment_idx
    ON public.homework_submissions (school_id, assignment_id, submitted_at DESC);
CREATE INDEX IF NOT EXISTS homework_submissions_school_student_idx
    ON public.homework_submissions (school_id, student_id, submitted_at DESC);

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conrelid = 'public.grades'::regclass AND conname = 'grades_student_school_fk'
    ) THEN
        ALTER TABLE public.grades
            ADD CONSTRAINT grades_student_school_fk
            FOREIGN KEY (student_id, school_id)
            REFERENCES public.students(id, school_id) ON DELETE CASCADE;
    END IF;
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conrelid = 'public.grades'::regclass AND conname = 'grades_course_school_fk'
    ) THEN
        ALTER TABLE public.grades
            ADD CONSTRAINT grades_course_school_fk
            FOREIGN KEY (course_id, school_id)
            REFERENCES public.courses(id, school_id) ON DELETE CASCADE;
    END IF;
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conrelid = 'public.invoices'::regclass AND conname = 'invoices_student_school_fk'
    ) THEN
        ALTER TABLE public.invoices
            ADD CONSTRAINT invoices_student_school_fk
            FOREIGN KEY (student_id, school_id)
            REFERENCES public.students(id, school_id) ON DELETE CASCADE;
    END IF;
END $$;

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

-- Authenticated identity and school membership. Administrative roles must be
-- assigned by a trusted operator, never from client-provided signup metadata.
CREATE TABLE IF NOT EXISTS public.user_profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    school_id TEXT REFERENCES public.schools(id) ON DELETE CASCADE,
    role TEXT NOT NULL DEFAULT 'student'
        CHECK (role IN ('super_admin', 'admin', 'teacher', 'student', 'parent')),
    student_id TEXT REFERENCES public.students(id) ON DELETE SET NULL,
    full_name_th TEXT NOT NULL DEFAULT '',
    full_name_en TEXT NOT NULL DEFAULT '',
    avatar_url TEXT NOT NULL DEFAULT '',
    email TEXT,
    phone TEXT,
    status TEXT NOT NULL DEFAULT 'active',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (role = 'super_admin' OR school_id IS NOT NULL),
    CONSTRAINT user_profiles_id_school_unique UNIQUE (id, school_id),
    CONSTRAINT user_profiles_status_check CHECK (status IN ('pending', 'active', 'suspended'))
);

ALTER TABLE public.user_profiles
    ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'active',
    ADD COLUMN IF NOT EXISTS email TEXT;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conrelid = 'public.user_profiles'::regclass
          AND conname = 'user_profiles_status_check'
    ) THEN
        ALTER TABLE public.user_profiles
            ADD CONSTRAINT user_profiles_status_check
            CHECK (status IN ('pending', 'active', 'suspended'));
    END IF;
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conrelid = 'public.user_profiles'::regclass
          AND conname = 'user_profiles_id_school_unique'
    ) THEN
        ALTER TABLE public.user_profiles
            ADD CONSTRAINT user_profiles_id_school_unique UNIQUE (id, school_id);
    END IF;
END $$;

CREATE TABLE IF NOT EXISTS public.parent_student_links (
    profile_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
    school_id TEXT NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
    student_id TEXT NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
    PRIMARY KEY (profile_id, student_id),
    CONSTRAINT parent_link_profile_school_fk
        FOREIGN KEY (profile_id, school_id)
        REFERENCES public.user_profiles(id, school_id) ON DELETE CASCADE,
    CONSTRAINT parent_link_student_school_fk
        FOREIGN KEY (student_id, school_id)
        REFERENCES public.students(id, school_id) ON DELETE CASCADE
);

CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS TEXT
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
    SELECT role FROM public.user_profiles WHERE id = auth.uid()
$$;

CREATE OR REPLACE FUNCTION public.current_user_school_id()
RETURNS TEXT
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
    SELECT school_id FROM public.user_profiles WHERE id = auth.uid()
$$;

CREATE OR REPLACE FUNCTION public.has_school_role(target_school_id TEXT, allowed_roles TEXT[])
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.user_profiles
        WHERE id = auth.uid()
          AND status = 'active'
          AND role = ANY (allowed_roles)
          AND (role = 'super_admin' OR school_id = target_school_id)
    )
$$;

CREATE TABLE IF NOT EXISTS public.emergency_incidents (
    id TEXT PRIMARY KEY,
    school_id TEXT NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
    reporter_user_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
    reporter_name TEXT NOT NULL DEFAULT '',
    reporter_role TEXT NOT NULL,
    incident_type TEXT NOT NULL
        CHECK (incident_type IN ('danger', 'medical', 'violence', 'accident', 'other')),
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    location_accuracy_meters INTEGER,
    location_error TEXT,
    target_user_ids TEXT[] NOT NULL DEFAULT '{}',
    target_student_ids TEXT[] NOT NULL DEFAULT '{}',
    evidence_paths TEXT[] NOT NULL DEFAULT '{}',
    evidence_types TEXT[] NOT NULL DEFAULT '{}',
    status TEXT NOT NULL DEFAULT 'open'
        CHECK (status IN ('open', 'acknowledged', 'responding', 'resolved', 'cancelled')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    acknowledged_at TIMESTAMPTZ,
    acknowledged_by UUID REFERENCES public.user_profiles(id) ON DELETE SET NULL,
    resolved_at TIMESTAMPTZ,
    resolved_by UUID REFERENCES public.user_profiles(id) ON DELETE SET NULL,
    resolution_note TEXT
);

CREATE OR REPLACE FUNCTION public.can_access_student(target_student_id TEXT)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.students s
        JOIN public.user_profiles p ON p.id = auth.uid()
        WHERE s.id = target_student_id
          AND p.status = 'active'
          AND (
              p.role = 'super_admin'
              OR (
                  p.role = 'student'
                  AND p.school_id = s.school_id
                  AND p.student_id = s.id
              )
              OR (
                  p.role = 'parent'
                  AND EXISTS (
                  SELECT 1
                  FROM public.parent_student_links l
                  WHERE l.profile_id = p.id AND l.student_id = s.id AND l.school_id = s.school_id
                  )
              )
          )
    )
$$;

CREATE OR REPLACE FUNCTION public.link_student_account(
    target_school_id TEXT,
    target_user_id UUID,
    target_student_id TEXT
)
RETURNS VOID
LANGUAGE PLPGSQL
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    IF NOT public.has_school_role(target_school_id, ARRAY['super_admin', 'admin']) THEN
        RAISE EXCEPTION 'Only school administrators can link student accounts';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM public.user_profiles profile
        WHERE profile.id = target_user_id
          AND profile.school_id = target_school_id
          AND profile.role = 'student'
    ) THEN
        RAISE EXCEPTION 'Student account does not belong to this school';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM public.students student
        WHERE student.id = target_student_id
          AND student.school_id = target_school_id
    ) THEN
        RAISE EXCEPTION 'Student record does not belong to this school';
    END IF;

    UPDATE public.user_profiles
    SET student_id = target_student_id
    WHERE id = target_user_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.handle_auth_user_signup()
RETURNS TRIGGER
LANGUAGE PLPGSQL
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    signup_type TEXT := NEW.raw_user_meta_data ->> 'signup_type';
    requested_school_id TEXT := NEW.raw_user_meta_data ->> 'school_id';
    new_school_id TEXT;
    school_name_th TEXT := NULLIF(BTRIM(NEW.raw_user_meta_data ->> 'school_name_th'), '');
    school_name_en TEXT := NULLIF(BTRIM(NEW.raw_user_meta_data ->> 'school_name_en'), '');
    school_type TEXT := COALESCE(NEW.raw_user_meta_data ->> 'school_type', 'public');
    school_province TEXT := NULLIF(BTRIM(NEW.raw_user_meta_data ->> 'school_province'), '');
    school_slug TEXT;
    school_status TEXT;
BEGIN
    IF signup_type IS NULL AND requested_school_id IS NOT NULL THEN
        signup_type := 'student';
    END IF;
    IF signup_type IS NULL THEN
        RETURN NEW;
    END IF;

    IF signup_type = 'school_admin' THEN
        IF school_name_th IS NULL OR school_province IS NULL THEN
            RAISE EXCEPTION 'School name and province are required';
        END IF;
        IF school_type NOT IN ('public', 'private', 'international', 'demonstration') THEN
            RAISE EXCEPTION 'Invalid school type';
        END IF;

        new_school_id := 'school-' || NEW.id::TEXT;
        school_slug := TRIM(BOTH '-' FROM REGEXP_REPLACE(
            LOWER(COALESCE(school_name_en, 'school')),
            '[^a-z0-9]+',
            '-',
            'g'
        ));
        IF school_slug = '' THEN
            school_slug := 'school';
        END IF;
        school_slug := school_slug || '-' || REPLACE(NEW.id::TEXT, '-', '');
        school_status := CASE WHEN NEW.email_confirmed_at IS NOT NULL THEN 'active' ELSE 'pending' END;

        INSERT INTO public.schools (
            id, code, name_th, name_en, slug, type, province, email, phone, status
        ) VALUES (
            new_school_id,
            'EDU-' || UPPER(REPLACE(NEW.id::TEXT, '-', '')),
            school_name_th,
            COALESCE(school_name_en, school_name_th),
            school_slug,
            school_type,
            school_province,
            NEW.email,
            NULLIF(BTRIM(NEW.raw_user_meta_data ->> 'phone'), ''),
            school_status
        );

        INSERT INTO public.user_profiles (
            id, school_id, role, full_name_th, full_name_en, avatar_url, phone, email, status
        ) VALUES (
            NEW.id,
            new_school_id,
            'admin',
            COALESCE(NULLIF(BTRIM(NEW.raw_user_meta_data ->> 'full_name_th'), ''), school_name_th),
            COALESCE(NULLIF(BTRIM(NEW.raw_user_meta_data ->> 'full_name_en'), ''), school_name_en, school_name_th),
            '',
            NULLIF(BTRIM(NEW.raw_user_meta_data ->> 'phone'), ''),
            NULLIF(lower(trim(NEW.email)), ''),
            school_status
        );
    ELSIF signup_type = 'student' THEN
        IF requested_school_id IS NULL OR NOT EXISTS (
            SELECT 1 FROM public.schools
            WHERE id = requested_school_id AND status = 'active'
        ) THEN
            RAISE EXCEPTION 'A valid active school is required to register';
        END IF;

        INSERT INTO public.user_profiles (
            id, school_id, role, full_name_th, full_name_en, avatar_url, phone, email, status
        ) VALUES (
            NEW.id,
            requested_school_id,
            'student',
            COALESCE(NEW.raw_user_meta_data ->> 'full_name_th', ''),
            COALESCE(NEW.raw_user_meta_data ->> 'full_name_en', ''),
            COALESCE(NEW.raw_user_meta_data ->> 'avatar_url', ''),
            NEW.raw_user_meta_data ->> 'phone',
            NULLIF(lower(trim(NEW.email)), ''),
            'pending'
        );
    ELSE
        RAISE EXCEPTION 'Invalid account registration type';
    END IF;

    RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.activate_verified_school_signup()
RETURNS TRIGGER
LANGUAGE PLPGSQL
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    IF OLD.email_confirmed_at IS NULL AND NEW.email_confirmed_at IS NOT NULL THEN
        UPDATE public.user_profiles
        SET status = 'active'
        WHERE id = NEW.id AND role = 'admin' AND status = 'pending';

        UPDATE public.schools s
        SET status = 'active'
        FROM public.user_profiles p
        WHERE p.id = NEW.id
          AND p.role = 'admin'
          AND p.school_id = s.id
          AND s.status = 'pending';
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created_profile ON auth.users;
CREATE TRIGGER on_auth_user_created_profile
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_auth_user_signup();

CREATE OR REPLACE FUNCTION public.ensure_master_super_admin_profile()
RETURNS TRIGGER
LANGUAGE PLPGSQL
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    IF lower(coalesce(NEW.email, '')) <> 'baanpakkru@gmail.com' THEN
        RETURN NEW;
    END IF;

    INSERT INTO public.user_profiles (
        id, school_id, role, status, full_name_th, full_name_en, avatar_url, phone
    )
    VALUES (
        NEW.id, NULL, 'super_admin', 'active',
        'ผู้ดูแลระบบสูงสุด', 'Super Admin', '', NULL
    )
    ON CONFLICT (id) DO UPDATE
    SET school_id = NULL, role = 'super_admin', status = 'active';

    RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.ensure_master_super_admin_profile() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS on_auth_master_super_admin_created ON auth.users;
CREATE TRIGGER on_auth_master_super_admin_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.ensure_master_super_admin_profile();

DROP TRIGGER IF EXISTS on_auth_user_email_confirmed ON auth.users;
CREATE TRIGGER on_auth_user_email_confirmed
    AFTER UPDATE OF email_confirmed_at ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.activate_verified_school_signup();

CREATE OR REPLACE FUNCTION public.sync_user_profile_email()
RETURNS TRIGGER
LANGUAGE PLPGSQL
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
    FOR EACH ROW EXECUTE FUNCTION public.sync_user_profile_email();

DROP FUNCTION IF EXISTS public.create_student_profile_for_signup();

-- Indexes for high performance
CREATE INDEX IF NOT EXISTS idx_students_school ON public.students(school_id);
CREATE INDEX IF NOT EXISTS idx_courses_school ON public.courses(school_id);
CREATE INDEX IF NOT EXISTS idx_grades_student ON public.grades(student_id);
CREATE INDEX IF NOT EXISTS idx_attendance_student_date ON public.attendance(student_id, date);
CREATE INDEX IF NOT EXISTS idx_invoices_student ON public.invoices(student_id);
CREATE INDEX IF NOT EXISTS idx_announcements_school ON public.announcements(school_id);
CREATE INDEX IF NOT EXISTS idx_profiles_school ON public.user_profiles(school_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_user_profiles_unique_student_link
    ON public.user_profiles(student_id)
    WHERE role = 'student' AND student_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_parent_links_student ON public.parent_student_links(student_id);
CREATE INDEX IF NOT EXISTS idx_emergency_incidents_school_created
    ON public.emergency_incidents(school_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_emergency_incidents_status
    ON public.emergency_incidents(school_id, status);

-- Enable Row Level Security (RLS) on all tables
ALTER TABLE public.schools ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.grades ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.parent_student_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.school_period_times ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.school_campus_gates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.emergency_incidents ENABLE ROW LEVEL SECURITY;

-- Remove the previous unrestricted policies and replace them with membership-
-- and role-scoped policies. RLS is fail-closed until a user has a profile.
DO $$
BEGIN
    DROP POLICY IF EXISTS "Public schools access" ON public.schools;
    DROP POLICY IF EXISTS "Public students access" ON public.students;
    DROP POLICY IF EXISTS "Public courses access" ON public.courses;
    DROP POLICY IF EXISTS "Public grades access" ON public.grades;
    DROP POLICY IF EXISTS "Public attendance access" ON public.attendance;
    DROP POLICY IF EXISTS "Public invoices access" ON public.invoices;
    DROP POLICY IF EXISTS "Public announcements access" ON public.announcements;
END $$;

DROP POLICY IF EXISTS "School members can read their school" ON public.schools;
CREATE POLICY "School members can read their school" ON public.schools
    FOR SELECT USING (
        status = 'active' AND auth.uid() IS NULL
        OR public.has_school_role(id, ARRAY['super_admin', 'admin', 'teacher', 'student', 'parent'])
    );
DROP POLICY IF EXISTS "School admins can update their school" ON public.schools;
CREATE POLICY "School admins can update their school" ON public.schools
    FOR UPDATE USING (public.has_school_role(id, ARRAY['super_admin', 'admin']))
    WITH CHECK (public.has_school_role(id, ARRAY['super_admin', 'admin']));

DROP POLICY IF EXISTS "Users can read permitted profiles" ON public.user_profiles;
CREATE POLICY "Users can read permitted profiles" ON public.user_profiles
    FOR SELECT USING (
        id = auth.uid()
        OR public.has_school_role(school_id, ARRAY['super_admin', 'admin', 'teacher'])
    );
DROP POLICY IF EXISTS "Users can update their own profile" ON public.user_profiles;
CREATE POLICY "Users can update their own profile" ON public.user_profiles
    FOR UPDATE USING (id = auth.uid()) WITH CHECK (id = auth.uid());

DROP POLICY IF EXISTS "Members can read school students" ON public.students;
CREATE POLICY "Members can read school students" ON public.students
    FOR SELECT USING (
        school_id IS NOT NULL
        AND (
        public.has_school_role(school_id, ARRAY['super_admin', 'admin', 'teacher'])
        OR public.can_access_student(id)
        )
    );
DROP POLICY IF EXISTS "School staff can add students" ON public.students;
CREATE POLICY "School staff can add students" ON public.students
    FOR INSERT WITH CHECK (
        school_id IS NOT NULL
        AND public.has_school_role(school_id, ARRAY['super_admin', 'admin'])
    );
DROP POLICY IF EXISTS "School admins can update students" ON public.students;
CREATE POLICY "School admins can update students" ON public.students
    FOR UPDATE USING (school_id IS NOT NULL AND public.has_school_role(school_id, ARRAY['super_admin', 'admin']))
    WITH CHECK (school_id IS NOT NULL AND public.has_school_role(school_id, ARRAY['super_admin', 'admin']));
DROP POLICY IF EXISTS "School admins can delete students" ON public.students;
CREATE POLICY "School admins can delete students" ON public.students
    FOR DELETE USING (school_id IS NOT NULL AND public.has_school_role(school_id, ARRAY['super_admin', 'admin']));

DROP POLICY IF EXISTS "School members can read courses" ON public.courses;
CREATE POLICY "School members can read courses" ON public.courses
    FOR SELECT USING (
        school_id IS NOT NULL
        AND public.has_school_role(school_id, ARRAY['super_admin', 'admin', 'teacher', 'student', 'parent'])
    );
DROP POLICY IF EXISTS "School staff can manage courses" ON public.courses;
CREATE POLICY "School staff can manage courses" ON public.courses
    FOR ALL USING (school_id IS NOT NULL AND public.has_school_role(school_id, ARRAY['super_admin', 'admin', 'teacher']))
    WITH CHECK (school_id IS NOT NULL AND public.has_school_role(school_id, ARRAY['super_admin', 'admin', 'teacher']));

ALTER TABLE public.school_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.homework_submissions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "School members can read assignments" ON public.school_assignments;
CREATE POLICY "School members can read assignments" ON public.school_assignments
    FOR SELECT USING (
        public.has_school_role(school_id, ARRAY['super_admin', 'admin', 'teacher', 'student', 'parent'])
    );
DROP POLICY IF EXISTS "School staff manage assignments" ON public.school_assignments;
CREATE POLICY "School staff manage assignments" ON public.school_assignments
    FOR ALL USING (
        public.has_school_role(school_id, ARRAY['super_admin', 'admin', 'teacher'])
    )
    WITH CHECK (
        public.has_school_role(school_id, ARRAY['super_admin', 'admin', 'teacher'])
    );

DROP POLICY IF EXISTS "Users can read permitted homework submissions" ON public.homework_submissions;
CREATE POLICY "Users can read permitted homework submissions" ON public.homework_submissions
    FOR SELECT USING (
        public.has_school_role(school_id, ARRAY['super_admin', 'admin', 'teacher'])
        OR (
            school_id = public.current_user_school_id()
            AND public.can_access_student(student_id)
        )
    );
DROP POLICY IF EXISTS "Students can submit own homework" ON public.homework_submissions;
CREATE POLICY "Students can submit own homework" ON public.homework_submissions
    FOR INSERT WITH CHECK (
        public.current_user_role() = 'student'
        AND school_id = public.current_user_school_id()
        AND public.can_access_student(student_id)
        AND status IN ('submitted', 'late')
        AND score IS NULL
        AND graded_at IS NULL
        AND EXISTS (
            SELECT 1
            FROM public.school_assignments assignment
            WHERE assignment.id = homework_submissions.assignment_id
              AND assignment.school_id = homework_submissions.school_id
              AND assignment.status = 'active'
        )
    );
DROP POLICY IF EXISTS "School staff manage homework submissions" ON public.homework_submissions;
CREATE POLICY "School staff manage homework submissions" ON public.homework_submissions
    FOR ALL USING (
        public.has_school_role(school_id, ARRAY['super_admin', 'admin', 'teacher'])
    )
    WITH CHECK (
        public.has_school_role(school_id, ARRAY['super_admin', 'admin', 'teacher'])
    );

DROP POLICY IF EXISTS "School members can read teachers" ON public.teachers;
CREATE POLICY "School members can read teachers" ON public.teachers
    FOR SELECT USING (
        school_id IS NOT NULL
        AND public.has_school_role(school_id, ARRAY['super_admin', 'admin', 'teacher', 'student', 'parent'])
    );
DROP POLICY IF EXISTS "School staff can add teachers" ON public.teachers;
CREATE POLICY "School staff can add teachers" ON public.teachers
    FOR INSERT WITH CHECK (
        school_id IS NOT NULL
        AND public.has_school_role(school_id, ARRAY['super_admin', 'admin'])
    );
DROP POLICY IF EXISTS "School staff can update teachers" ON public.teachers;
CREATE POLICY "School staff can update teachers" ON public.teachers
    FOR UPDATE USING (school_id IS NOT NULL AND public.has_school_role(school_id, ARRAY['super_admin', 'admin']))
    WITH CHECK (school_id IS NOT NULL AND public.has_school_role(school_id, ARRAY['super_admin', 'admin']));
DROP POLICY IF EXISTS "School staff can delete teachers" ON public.teachers;
CREATE POLICY "School staff can delete teachers" ON public.teachers
    FOR DELETE USING (school_id IS NOT NULL AND public.has_school_role(school_id, ARRAY['super_admin', 'admin']));

DROP POLICY IF EXISTS "School members can read school period times" ON public.school_period_times;
CREATE POLICY "School members can read school period times" ON public.school_period_times
    FOR SELECT USING (
        public.has_school_role(school_id, ARRAY['super_admin', 'admin', 'teacher', 'student', 'parent'])
    );
DROP POLICY IF EXISTS "School staff can manage school period times" ON public.school_period_times;
CREATE POLICY "School staff can manage school period times" ON public.school_period_times
    FOR ALL USING (
        public.has_school_role(school_id, ARRAY['super_admin', 'admin', 'teacher'])
    )
    WITH CHECK (
        public.has_school_role(school_id, ARRAY['super_admin', 'admin', 'teacher'])
    );

DROP POLICY IF EXISTS "School members can read campus gates" ON public.school_campus_gates;
CREATE POLICY "School members can read campus gates" ON public.school_campus_gates
    FOR SELECT USING (
        public.has_school_role(school_id, ARRAY['super_admin', 'admin', 'teacher', 'student', 'parent'])
    );
DROP POLICY IF EXISTS "School staff can manage campus gates" ON public.school_campus_gates;
CREATE POLICY "School staff can manage campus gates" ON public.school_campus_gates
    FOR ALL USING (
        public.has_school_role(school_id, ARRAY['super_admin', 'admin', 'teacher'])
    )
    WITH CHECK (
        public.has_school_role(school_id, ARRAY['super_admin', 'admin', 'teacher'])
    );

DROP POLICY IF EXISTS "Emergency reporters can create incidents" ON public.emergency_incidents;
CREATE POLICY "Emergency reporters can create incidents"
    ON public.emergency_incidents
    FOR INSERT
    WITH CHECK (
        reporter_user_id = auth.uid()
        AND EXISTS (
            SELECT 1
            FROM public.user_profiles profile
            WHERE profile.id = auth.uid()
              AND profile.status = 'active'
              AND profile.school_id = emergency_incidents.school_id
        )
    );
DROP POLICY IF EXISTS "Emergency staff can manage incidents" ON public.emergency_incidents;
CREATE POLICY "Emergency staff can manage incidents"
    ON public.emergency_incidents
    FOR ALL
    USING (
        public.has_school_role(school_id, ARRAY['super_admin', 'admin', 'teacher'])
    )
    WITH CHECK (
        public.has_school_role(school_id, ARRAY['super_admin', 'admin', 'teacher'])
    );
DROP POLICY IF EXISTS "Emergency reporters can read own incident" ON public.emergency_incidents;
CREATE POLICY "Emergency reporters can read own incident"
    ON public.emergency_incidents
    FOR SELECT
    USING (reporter_user_id = auth.uid());
DROP POLICY IF EXISTS "Emergency parents can read child incidents" ON public.emergency_incidents;
CREATE POLICY "Emergency parents can read child incidents"
    ON public.emergency_incidents
    FOR SELECT
    USING (
        EXISTS (
            SELECT 1
            FROM public.user_profiles profile
            WHERE profile.id = auth.uid()
              AND profile.status = 'active'
              AND profile.role = 'parent'
              AND profile.school_id = emergency_incidents.school_id
              AND (
                  (
                      profile.student_id IS NOT NULL
                      AND profile.student_id = ANY (emergency_incidents.target_student_ids)
                  )
                  OR EXISTS (
                      SELECT 1
                      FROM public.parent_student_links link
                      WHERE link.profile_id = auth.uid()
                        AND link.school_id = emergency_incidents.school_id
                        AND link.student_id = ANY (emergency_incidents.target_student_ids)
                  )
              )
        )
    );
DROP POLICY IF EXISTS "Emergency reporters can cancel own open incident" ON public.emergency_incidents;
CREATE POLICY "Emergency reporters can cancel own open incident"
    ON public.emergency_incidents
    FOR UPDATE
    USING (
        reporter_user_id = auth.uid()
        AND status = 'open'
    )
    WITH CHECK (
        reporter_user_id = auth.uid()
        AND status = 'cancelled'
    );

CREATE OR REPLACE FUNCTION public.enforce_emergency_incident_update_rules()
RETURNS TRIGGER
LANGUAGE PLPGSQL
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    IF public.has_school_role(OLD.school_id, ARRAY['super_admin', 'admin', 'teacher']) THEN
        RETURN NEW;
    END IF;

    IF auth.uid() IS DISTINCT FROM OLD.reporter_user_id THEN
        RAISE EXCEPTION 'Only assigned school staff or the original reporter can update this incident';
    END IF;

    IF OLD.status <> 'open' OR NEW.status <> 'cancelled' THEN
        RAISE EXCEPTION 'Reporters can only cancel an open emergency incident';
    END IF;

    IF NEW.id IS DISTINCT FROM OLD.id
        OR NEW.school_id IS DISTINCT FROM OLD.school_id
        OR NEW.reporter_user_id IS DISTINCT FROM OLD.reporter_user_id
        OR NEW.reporter_name IS DISTINCT FROM OLD.reporter_name
        OR NEW.reporter_role IS DISTINCT FROM OLD.reporter_role
        OR NEW.incident_type IS DISTINCT FROM OLD.incident_type
        OR NEW.latitude IS DISTINCT FROM OLD.latitude
        OR NEW.longitude IS DISTINCT FROM OLD.longitude
        OR NEW.location_accuracy_meters IS DISTINCT FROM OLD.location_accuracy_meters
        OR NEW.location_error IS DISTINCT FROM OLD.location_error
        OR NEW.target_user_ids IS DISTINCT FROM OLD.target_user_ids
        OR NEW.target_student_ids IS DISTINCT FROM OLD.target_student_ids
        OR NEW.evidence_paths IS DISTINCT FROM OLD.evidence_paths
        OR NEW.evidence_types IS DISTINCT FROM OLD.evidence_types
        OR NEW.created_at IS DISTINCT FROM OLD.created_at
        OR NEW.acknowledged_at IS DISTINCT FROM OLD.acknowledged_at
        OR NEW.acknowledged_by IS DISTINCT FROM OLD.acknowledged_by THEN
        RAISE EXCEPTION 'Reporters cannot modify immutable emergency incident fields';
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_emergency_incident_update_rules ON public.emergency_incidents;
CREATE TRIGGER trg_enforce_emergency_incident_update_rules
    BEFORE UPDATE ON public.emergency_incidents
    FOR EACH ROW
    EXECUTE FUNCTION public.enforce_emergency_incident_update_rules();

ALTER TABLE public.emergency_incidents REPLICA IDENTITY FULL;

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
        IF NOT EXISTS (
            SELECT 1
            FROM pg_publication_tables
            WHERE pubname = 'supabase_realtime'
              AND schemaname = 'public'
              AND tablename = 'emergency_incidents'
        ) THEN
            ALTER PUBLICATION supabase_realtime ADD TABLE public.emergency_incidents;
        END IF;
    END IF;
END $$;

DROP POLICY IF EXISTS "Users can read permitted grades" ON public.grades;
CREATE POLICY "Users can read permitted grades" ON public.grades
    FOR SELECT USING (
        school_id IS NOT NULL
        AND (
        public.has_school_role(school_id, ARRAY['super_admin', 'admin', 'teacher'])
        OR public.can_access_student(student_id)
        )
    );
DROP POLICY IF EXISTS "School staff can manage grades" ON public.grades;
CREATE POLICY "School staff can manage grades" ON public.grades
    FOR ALL USING (school_id IS NOT NULL AND public.has_school_role(school_id, ARRAY['super_admin', 'admin', 'teacher']))
    WITH CHECK (school_id IS NOT NULL AND public.has_school_role(school_id, ARRAY['super_admin', 'admin', 'teacher']));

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
DROP POLICY IF EXISTS "School staff can manage attendance" ON public.attendance;
CREATE POLICY "School staff can manage attendance" ON public.attendance
    FOR ALL USING (
        school_id IS NOT NULL
        AND (
            public.has_school_role(school_id, ARRAY['super_admin', 'admin', 'teacher'])
            OR public.is_own_staff_attendance_target(school_id, student_id)
        )
    )
    WITH CHECK (
        school_id IS NOT NULL
        AND (
            public.has_school_role(school_id, ARRAY['super_admin', 'admin', 'teacher'])
            OR public.is_own_staff_attendance_target(school_id, student_id)
        )
    );
DROP POLICY IF EXISTS "Students can record their own selfie attendance" ON public.attendance;
CREATE POLICY "Students can record their own selfie attendance" ON public.attendance
    FOR INSERT WITH CHECK (
        public.current_user_role() = 'student'
        AND school_id = public.current_user_school_id()
        AND public.can_access_student(student_id)
        AND record_type IN ('check_in', 'check_out')
        AND checkin_method = 'selfie_geofence'
        AND status IN ('present', 'late')
        AND date = (CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Bangkok')::date::text
        AND user_name = (
            SELECT profile.full_name_th
            FROM public.user_profiles profile
            WHERE profile.id = auth.uid()
        )
        AND split_part(photo_url, '/', 1) = public.current_user_school_id()
        AND split_part(photo_url, '/', 2) = auth.uid()::text
        AND split_part(photo_url, '/', 3) = id || '.jpg'
    );

DROP POLICY IF EXISTS "Users can read permitted invoices" ON public.invoices;
CREATE POLICY "Users can read permitted invoices" ON public.invoices
    FOR SELECT USING (
        school_id IS NOT NULL
        AND (
        public.has_school_role(school_id, ARRAY['super_admin', 'admin'])
        OR public.can_access_student(student_id)
        )
    );
DROP POLICY IF EXISTS "School admins can manage invoices" ON public.invoices;
CREATE POLICY "School admins can manage invoices" ON public.invoices
    FOR ALL USING (school_id IS NOT NULL AND public.has_school_role(school_id, ARRAY['super_admin', 'admin']))
    WITH CHECK (school_id IS NOT NULL AND public.has_school_role(school_id, ARRAY['super_admin', 'admin']));

DROP POLICY IF EXISTS "School members can read announcements" ON public.announcements;
CREATE POLICY "School members can read announcements" ON public.announcements
    FOR SELECT USING (
        school_id IS NOT NULL
        AND (
        public.has_school_role(school_id, ARRAY['super_admin', 'admin', 'teacher'])
        OR (
            target_audience = 'all'
            AND public.has_school_role(school_id, ARRAY['student', 'parent'])
        )
        OR (
            target_audience = 'students'
            AND public.has_school_role(school_id, ARRAY['student'])
        )
        OR (
            target_audience = 'parents'
            AND public.has_school_role(school_id, ARRAY['parent'])
        )
        )
    );
DROP POLICY IF EXISTS "School staff can manage announcements" ON public.announcements;
CREATE POLICY "School staff can manage announcements" ON public.announcements
    FOR ALL USING (school_id IS NOT NULL AND public.has_school_role(school_id, ARRAY['super_admin', 'admin', 'teacher']))
    WITH CHECK (school_id IS NOT NULL AND public.has_school_role(school_id, ARRAY['super_admin', 'admin', 'teacher']));

DROP POLICY IF EXISTS "Users can read permitted parent links" ON public.parent_student_links;
CREATE POLICY "Users can read permitted parent links" ON public.parent_student_links
    FOR SELECT USING (
        profile_id = auth.uid()
        OR public.has_school_role(school_id, ARRAY['super_admin', 'admin', 'teacher'])
    );
DROP POLICY IF EXISTS "School admins can manage parent links" ON public.parent_student_links;
CREATE POLICY "School admins can manage parent links" ON public.parent_student_links
    FOR ALL USING (public.has_school_role(school_id, ARRAY['super_admin', 'admin']))
    WITH CHECK (public.has_school_role(school_id, ARRAY['super_admin', 'admin']));

REVOKE ALL ON public.schools, public.students, public.courses, public.grades,
    public.attendance, public.invoices, public.announcements,
    public.user_profiles, public.parent_student_links FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.schools TO anon;
GRANT SELECT ON public.schools, public.students, public.courses, public.grades,
    public.attendance, public.invoices, public.announcements,
    public.user_profiles, public.parent_student_links TO authenticated;
GRANT UPDATE ON public.schools TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.students, public.courses, public.grades,
    public.attendance, public.invoices, public.announcements,
    public.parent_student_links TO authenticated;
GRANT UPDATE (full_name_th, full_name_en, avatar_url, phone)
    ON public.user_profiles TO authenticated;

REVOKE EXECUTE ON FUNCTION public.handle_auth_user_signup() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.activate_verified_school_signup() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.current_user_role() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.current_user_school_id() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.has_school_role(TEXT, TEXT[]) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.can_access_student(TEXT) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.link_student_account(TEXT, UUID, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.current_user_role() TO authenticated;
GRANT EXECUTE ON FUNCTION public.current_user_school_id() TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_school_role(TEXT, TEXT[]) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.can_access_student(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.link_student_account(TEXT, UUID, TEXT) TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.school_period_times TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.school_campus_gates TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.emergency_incidents TO authenticated;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('attendance-selfies', 'attendance-selfies', false, 5242880, ARRAY['image/jpeg'])
ON CONFLICT (id) DO UPDATE
SET public = false,
    file_size_limit = 5242880,
    allowed_mime_types = ARRAY['image/jpeg'];

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'emergency-evidence',
    'emergency-evidence',
    false,
    41943040,
    ARRAY[
        'image/jpeg', 'image/png', 'image/webp', 'image/heic',
        'video/mp4', 'video/webm', 'video/quicktime',
        'audio/mpeg', 'audio/mp4', 'audio/webm', 'audio/ogg', 'audio/aac'
    ]
)
ON CONFLICT (id) DO UPDATE
SET public = false,
    file_size_limit = 41943040,
    allowed_mime_types = ARRAY[
        'image/jpeg', 'image/png', 'image/webp', 'image/heic',
        'video/mp4', 'video/webm', 'video/quicktime',
        'audio/mpeg', 'audio/mp4', 'audio/webm', 'audio/ogg', 'audio/aac'
    ];

DROP POLICY IF EXISTS "Emergency reporters upload own evidence" ON storage.objects;
CREATE POLICY "Emergency reporters upload own evidence"
    ON storage.objects
    FOR INSERT TO authenticated
    WITH CHECK (
        bucket_id = 'emergency-evidence'
        AND (storage.foldername(name))[1] = public.current_user_school_id()
        AND (storage.foldername(name))[2] = auth.uid()::TEXT
    );

DROP POLICY IF EXISTS "Emergency evidence read by authorized recipients" ON storage.objects;
CREATE POLICY "Emergency evidence read by authorized recipients"
    ON storage.objects
    FOR SELECT TO authenticated
    USING (
        bucket_id = 'emergency-evidence'
        AND (
            public.has_school_role((storage.foldername(name))[1], ARRAY['super_admin', 'admin', 'teacher'])
            OR (storage.foldername(name))[2] = auth.uid()::TEXT
            OR EXISTS (
                SELECT 1
                FROM public.emergency_incidents incident
                JOIN public.parent_student_links link
                  ON link.profile_id = auth.uid()
                 AND link.school_id = incident.school_id
                WHERE incident.id = (storage.foldername(name))[3]
                  AND link.student_id = ANY (incident.target_student_ids)
            )
        )
    );

DROP POLICY IF EXISTS "Students can upload own attendance selfies" ON storage.objects;
CREATE POLICY "Students can upload own attendance selfies" ON storage.objects
    FOR INSERT TO authenticated WITH CHECK (
        bucket_id = 'attendance-selfies'
        AND (storage.foldername(name))[1] = public.current_user_school_id()
        AND (storage.foldername(name))[2] = auth.uid()::text
        AND public.current_user_role() = 'student'
        AND EXISTS (
            SELECT 1
            FROM public.user_profiles profile
            WHERE profile.id = auth.uid()
              AND profile.status = 'active'
              AND profile.role = 'student'
              AND profile.school_id = (storage.foldername(name))[1]
              AND profile.student_id IS NOT NULL
        )
    );
DROP POLICY IF EXISTS "Students can remove unattached attendance selfies" ON storage.objects;
CREATE POLICY "Students can remove unattached attendance selfies" ON storage.objects
    FOR DELETE TO authenticated USING (
        bucket_id = 'attendance-selfies'
        AND (storage.foldername(name))[2] = auth.uid()::text
        AND NOT EXISTS (
            SELECT 1
            FROM public.attendance record
            WHERE record.photo_url = name
        )
    );
DROP POLICY IF EXISTS "School staff can upload own attendance selfies" ON storage.objects;
CREATE POLICY "School staff can upload own attendance selfies" ON storage.objects
    FOR INSERT TO authenticated WITH CHECK (
        bucket_id = 'attendance-selfies'
        AND COALESCE((storage.foldername(name))[1], '') <> ''
        AND (storage.foldername(name))[2] = auth.uid()::text
        AND public.has_school_role((storage.foldername(name))[1], ARRAY['super_admin', 'admin', 'teacher'])
    );
DROP POLICY IF EXISTS "School staff can remove unattached attendance selfies" ON storage.objects;
CREATE POLICY "School staff can remove unattached attendance selfies" ON storage.objects
    FOR DELETE TO authenticated USING (
        bucket_id = 'attendance-selfies'
        AND COALESCE((storage.foldername(name))[1], '') <> ''
        AND (storage.foldername(name))[2] = auth.uid()::text
        AND public.has_school_role((storage.foldername(name))[1], ARRAY['super_admin', 'admin', 'teacher'])
        AND NOT EXISTS (
            SELECT 1
            FROM public.attendance record
            WHERE record.photo_url = name
        )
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

ALTER TABLE public.schools
    ADD COLUMN IF NOT EXISTS logo_url TEXT;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('school-logos', 'school-logos', true, 2097152, ARRAY['image/png', 'image/jpeg', 'image/webp'])
ON CONFLICT (id) DO UPDATE
SET public = true,
    file_size_limit = 2097152,
    allowed_mime_types = ARRAY['image/png', 'image/jpeg', 'image/webp'];

DROP POLICY IF EXISTS "Users can read school logos" ON storage.objects;
CREATE POLICY "Users can read school logos"
    ON storage.objects
    FOR SELECT TO authenticated
    USING (bucket_id = 'school-logos');

DROP POLICY IF EXISTS "School admins upload school logos" ON storage.objects;
CREATE POLICY "School admins upload school logos"
    ON storage.objects
    FOR INSERT TO authenticated
    WITH CHECK (
        bucket_id = 'school-logos'
        AND public.has_school_role((storage.foldername(name))[1], ARRAY['admin', 'super_admin'])
    );

DROP POLICY IF EXISTS "School admins update school logos" ON storage.objects;
CREATE POLICY "School admins update school logos"
    ON storage.objects
    FOR UPDATE TO authenticated
    USING (
        bucket_id = 'school-logos'
        AND public.has_school_role((storage.foldername(name))[1], ARRAY['admin', 'super_admin'])
    )
    WITH CHECK (
        bucket_id = 'school-logos'
        AND public.has_school_role((storage.foldername(name))[1], ARRAY['admin', 'super_admin'])
    );

DROP POLICY IF EXISTS "School admins delete school logos" ON storage.objects;
CREATE POLICY "School admins delete school logos"
    ON storage.objects
    FOR DELETE TO authenticated
    USING (
        bucket_id = 'school-logos'
        AND public.has_school_role((storage.foldername(name))[1], ARRAY['admin', 'super_admin'])
    );

-- Super Admin registration review. Run the corresponding migration on
-- databases that already have this schema installed.
ALTER TABLE public.schools
    ADD COLUMN IF NOT EXISTS approved_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS approved_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS approval_method TEXT;

CREATE OR REPLACE FUNCTION public.list_pending_school_registrations()
RETURNS TABLE (
    user_id UUID,
    school_id TEXT,
    email TEXT,
    full_name_th TEXT,
    full_name_en TEXT,
    school_name_th TEXT,
    school_name_en TEXT,
    province TEXT,
    registration_created_at TIMESTAMPTZ,
    email_confirmed BOOLEAN
)
LANGUAGE PLPGSQL
STABLE
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM public.user_profiles actor
        WHERE actor.id = auth.uid()
          AND actor.role = 'super_admin'
          AND actor.status = 'active'
    ) THEN
        RAISE EXCEPTION 'Active Super Admin access required' USING ERRCODE = '42501';
    END IF;

    RETURN QUERY
    SELECT
        profile.id,
        school.id,
        account.email::TEXT,
        profile.full_name_th,
        profile.full_name_en,
        school.name_th,
        school.name_en,
        school.province,
        account.created_at,
        account.email_confirmed_at IS NOT NULL
    FROM public.user_profiles profile
    JOIN public.schools school ON school.id = profile.school_id
    JOIN auth.users account ON account.id = profile.id
    WHERE profile.role = 'admin'
      AND profile.status = 'pending'
      AND school.status = 'pending'
    ORDER BY account.created_at;
END;
$$;

CREATE OR REPLACE FUNCTION public.approve_pending_school_registration(target_user_id UUID)
RETURNS VOID
LANGUAGE PLPGSQL
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
    actor_id UUID := auth.uid();
    target_school_id TEXT;
    target_email_confirmed BOOLEAN;
BEGIN
    IF actor_id IS NULL OR NOT EXISTS (
        SELECT 1
        FROM public.user_profiles actor
        WHERE actor.id = actor_id
          AND actor.role = 'super_admin'
          AND actor.status = 'active'
    ) THEN
        RAISE EXCEPTION 'Active Super Admin access required' USING ERRCODE = '42501';
    END IF;

    SELECT profile.school_id, account.email_confirmed_at IS NOT NULL
    INTO target_school_id, target_email_confirmed
    FROM public.user_profiles profile
    JOIN public.schools school ON school.id = profile.school_id
    JOIN auth.users account ON account.id = profile.id
    WHERE profile.id = target_user_id
      AND profile.role = 'admin'
      AND profile.status = 'pending'
      AND school.status = 'pending'
    FOR UPDATE OF profile, school, account;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'No pending school registration found for this account';
    END IF;

    IF NOT target_email_confirmed THEN
        UPDATE auth.users
        SET email_confirmed_at = NOW(),
            updated_at = NOW()
        WHERE id = target_user_id
          AND email_confirmed_at IS NULL;
    END IF;

    UPDATE public.user_profiles
    SET status = 'active'
    WHERE id = target_user_id
      AND school_id = target_school_id
      AND role = 'admin'
      AND status = 'pending';

    UPDATE public.schools
    SET status = 'active',
        approved_at = NOW(),
        approved_by = actor_id,
        approval_method = CASE
            WHEN target_email_confirmed THEN 'admin_approved'
            ELSE 'admin_confirmed_email'
        END
    WHERE id = target_school_id;
END;
$$;

REVOKE ALL ON FUNCTION public.list_pending_school_registrations() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.approve_pending_school_registration(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.list_pending_school_registrations() TO authenticated;
GRANT EXECUTE ON FUNCTION public.approve_pending_school_registration(UUID) TO authenticated;

CREATE OR REPLACE FUNCTION public.delete_school_permanently(target_school_id TEXT)
RETURNS VOID
LANGUAGE PLPGSQL
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
BEGIN
    IF auth.uid() IS NULL OR NOT EXISTS (
        SELECT 1
        FROM public.user_profiles actor
        WHERE actor.id = auth.uid()
          AND actor.role = 'super_admin'
          AND actor.status = 'active'
    ) THEN
        RAISE EXCEPTION 'Active Super Admin access required' USING ERRCODE = '42501';
    END IF;

    IF target_school_id IS NULL OR BTRIM(target_school_id) = '' THEN
        RAISE EXCEPTION 'A school ID is required';
    END IF;

    PERFORM 1
    FROM public.schools
    WHERE id = target_school_id
    FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'School not found';
    END IF;

    DELETE FROM auth.users account
    USING public.user_profiles profile
    WHERE profile.id = account.id
      AND profile.school_id = target_school_id;

    DELETE FROM public.schools
    WHERE id = target_school_id;
END;
$$;

REVOKE ALL ON FUNCTION public.delete_school_permanently(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.delete_school_permanently(TEXT) TO authenticated;

-- Persistent Super Admin settings, global role enforcement, account/audit/count
-- RPCs, and registration cancellation are installed by
-- migrations/20261119_super_admin_module_hardening.sql.
-- Short school login codes, uniqueness enforcement, and availability checks
-- are installed by migrations/20261119_short_school_login_codes.sql.

-- Career Quest AI (เส้นทางสู่อาชีพในฝัน)
CREATE TABLE IF NOT EXISTS public.student_career_quests (
    school_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    student_id TEXT,
    student_name TEXT NOT NULL DEFAULT 'นักเรียน',
    grade_level TEXT,
    active_career_id TEXT,
    pinned_careers JSONB NOT NULL DEFAULT '[]'::jsonb,
    vibe_quiz_answers JSONB NOT NULL DEFAULT '[]'::jsonb,
    vibe_matches JSONB NOT NULL DEFAULT '[]'::jsonb,
    completed_quest_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
    roleplay_runs_count INTEGER NOT NULL DEFAULT 0,
    latest_roleplay_skills JSONB,
    coach_messages JSONB NOT NULL DEFAULT '[]'::jsonb,
    career_exp INTEGER NOT NULL DEFAULT 0,
    unlocked_titles JSONB NOT NULL DEFAULT '[]'::jsonb,
    equipped_career_title TEXT,
    share_with_teachers_parents BOOLEAN NOT NULL DEFAULT true,
    last_readiness_percent INTEGER NOT NULL DEFAULT 0,
    last_readiness_level TEXT NOT NULL DEFAULT 'Lv.1 นักสำรวจ',
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (school_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_student_career_quests_school_share
    ON public.student_career_quests (school_id, share_with_teachers_parents, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_student_career_quests_student
    ON public.student_career_quests (school_id, student_id);

ALTER TABLE public.student_career_quests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "student_career_quests_all" ON public.student_career_quests;
CREATE POLICY "student_career_quests_all"
    ON public.student_career_quests
    FOR ALL
    TO anon, authenticated
    USING (true)
    WITH CHECK (true);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.student_career_quests TO anon, authenticated;

-- Leveled Purchasable Packages, Full Feature Gating & Student AI Control
ALTER TABLE public.schools
    ADD COLUMN IF NOT EXISTS package_tier TEXT DEFAULT 'level_1',
    ADD COLUMN IF NOT EXISTS feature_flags JSONB NOT NULL DEFAULT '{}'::jsonb,
    ADD COLUMN IF NOT EXISTS ai_student_enabled BOOLEAN NOT NULL DEFAULT FALSE;

CREATE TABLE IF NOT EXISTS public.package_catalog (
    id TEXT PRIMARY KEY CHECK (id IN ('level_1', 'level_2', 'level_3', 'level_4')),
    level_number INTEGER NOT NULL CHECK (level_number BETWEEN 1 AND 4),
    name_th TEXT NOT NULL,
    name_en TEXT NOT NULL,
    audience_th TEXT NOT NULL DEFAULT '',
    audience_en TEXT NOT NULL DEFAULT '',
    description_th TEXT NOT NULL DEFAULT '',
    yearly_price_thb INTEGER NOT NULL DEFAULT 0 CHECK (yearly_price_thb >= 0),
    monthly_price_thb INTEGER NOT NULL DEFAULT 0 CHECK (monthly_price_thb >= 0),
    max_students INTEGER NOT NULL DEFAULT 500 CHECK (max_students >= 1),
    is_available BOOLEAN NOT NULL DEFAULT TRUE,
    highlight_badge_th TEXT,
    features JSONB NOT NULL DEFAULT '{}'::jsonb,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.package_catalog ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated users can read package catalog" ON public.package_catalog;
CREATE POLICY "Authenticated users can read package catalog"
    ON public.package_catalog FOR SELECT TO authenticated
    USING (TRUE);

DROP POLICY IF EXISTS "Super admin manages package catalog" ON public.package_catalog;
CREATE POLICY "Super admin manages package catalog"
    ON public.package_catalog FOR ALL TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.user_profiles p
            WHERE p.id = auth.uid() AND p.role = 'super_admin' AND p.status = 'active'
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.user_profiles p
            WHERE p.id = auth.uid() AND p.role = 'super_admin' AND p.status = 'active'
        )
    );

GRANT SELECT, INSERT, UPDATE, DELETE ON public.package_catalog TO authenticated;

INSERT INTO public.package_catalog (
    id, level_number, name_th, name_en, audience_th, audience_en, description_th,
    yearly_price_thb, monthly_price_thb, max_students, is_available, highlight_badge_th, features
) VALUES
(
    'level_1', 1, 'Level 1 · Starter Core', 'Level 1 · Starter Core',
    'สำหรับโรงเรียนขนาดเล็ก / เริ่มต้นงานวิชาการดิจิทัล',
    'For small schools starting core SIS & grading',
    'ครบชุดงานทะเบียนนักเรียน ครู รายวิชา ตารางสอน ปพ.5-ปพ.1 การบ้าน บัตรนักเรียน และประกาศ',
    4900, 490, 500, TRUE, NULL,
    '{"students":true,"teachers":true,"courses":true,"timetable":true,"gradebook":true,"homework":true,"announcements":true,"student_id_cards":true,"attendance":false,"mobile_checkin":false,"behavior_sdq":false,"infirmary":false,"billing":false,"portfolio":false,"parent_portal":false,"lms_classroom":false,"central_exam_hub":false,"executive_warning":false,"subject_labs":false,"games_3d":false,"boss_raid":false,"study_streak":false,"hall_of_fame":false,"ai_diagnostic":false,"socratic_tutor":false,"realworld_quests":false,"career_quest":false}'::jsonb
),
(
    'level_2', 2, 'Level 2 · Standard Campus', 'Level 2 · Standard Campus',
    'สำหรับโรงเรียนที่ต้องการระบบเช็คชื่อ ดูแลช่วยเหลือ & การเงิน',
    'For growing schools adding care, GPS check-in & billing',
    'เพิ่มระบบเช็คชื่อ QR/GPS มือถือ ใบลา ห้องพยาบาล SDQ การเงิน PromptPay แฟ้มผลงาน และพอร์ทัลผู้ปกครอง',
    11900, 1190, 1500, TRUE, NULL,
    '{"students":true,"teachers":true,"courses":true,"timetable":true,"gradebook":true,"homework":true,"announcements":true,"student_id_cards":true,"attendance":true,"mobile_checkin":true,"behavior_sdq":true,"infirmary":true,"billing":true,"portfolio":true,"parent_portal":true,"lms_classroom":false,"central_exam_hub":false,"executive_warning":false,"subject_labs":false,"games_3d":false,"boss_raid":false,"study_streak":false,"hall_of_fame":false,"ai_diagnostic":false,"socratic_tutor":false,"realworld_quests":false,"career_quest":false}'::jsonb
),
(
    'level_3', 3, 'Level 3 · Pro Learning & Arcade', 'Level 3 · Pro Learning & Arcade',
    'สำหรับโรงเรียนยุคใหม่เน้น Active Learning & แล็บจำลอง',
    'For interactive classrooms, LMS, exams & 3D labs',
    'เพิ่ม LMS ห้องเรียนออนไลน์ คลังข้อสอบ 8 สาระ พยากรณ์กลุ่มเสี่ยง เกมแข่งขัน 3D และห้องแล็บเสมือนจริง',
    19900, 1990, 3000, TRUE, 'ยอดนิยม',
    '{"students":true,"teachers":true,"courses":true,"timetable":true,"gradebook":true,"homework":true,"announcements":true,"student_id_cards":true,"attendance":true,"mobile_checkin":true,"behavior_sdq":true,"infirmary":true,"billing":true,"portfolio":true,"parent_portal":true,"lms_classroom":true,"central_exam_hub":true,"executive_warning":true,"subject_labs":true,"games_3d":true,"boss_raid":true,"study_streak":true,"hall_of_fame":true,"ai_diagnostic":false,"socratic_tutor":false,"realworld_quests":false,"career_quest":false}'::jsonb
),
(
    'level_4', 4, 'Level 4 · Enterprise AI Complete', 'Level 4 · Enterprise AI Complete',
    'สำหรับโรงเรียนชั้นนำครบทุกโมดูล + ชุด AI เต็มรูปแบบ',
    'All-inclusive campus suite with Career Quest AI & Tutors',
    'เปิดใช้ทุกโมดูล 100% พร้อม Career Quest AI, Socratic Tutor, AI Diagnostic และ Snap & Solve เต็มระบบ',
    29900, 2990, 5000, TRUE, 'ครบทุกฟีเจอร์',
    '{"students":true,"teachers":true,"courses":true,"timetable":true,"gradebook":true,"homework":true,"announcements":true,"student_id_cards":true,"attendance":true,"mobile_checkin":true,"behavior_sdq":true,"infirmary":true,"billing":true,"portfolio":true,"parent_portal":true,"lms_classroom":true,"central_exam_hub":true,"executive_warning":true,"subject_labs":true,"games_3d":true,"boss_raid":true,"study_streak":true,"hall_of_fame":true,"ai_diagnostic":true,"socratic_tutor":true,"realworld_quests":true,"career_quest":true}'::jsonb
)
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.school_package_orders (
    id TEXT PRIMARY KEY,
    school_id TEXT NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
    school_name TEXT NOT NULL,
    target_level TEXT NOT NULL CHECK (target_level IN ('level_1', 'level_2', 'level_3', 'level_4')),
    target_level_name_th TEXT NOT NULL DEFAULT '',
    billing_cycle TEXT NOT NULL DEFAULT 'yearly' CHECK (billing_cycle IN ('monthly', 'yearly')),
    list_price_thb INTEGER NOT NULL DEFAULT 0,
    promo_code TEXT,
    discount_thb INTEGER NOT NULL DEFAULT 0,
    final_amount_thb INTEGER NOT NULL DEFAULT 0,
    payment_method TEXT NOT NULL DEFAULT 'promptpay' CHECK (payment_method IN ('promptpay', 'invoice')),
    slip_url TEXT,
    transfer_note TEXT,
    requested_by_name TEXT NOT NULL DEFAULT '',
    requested_by_email TEXT,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    review_note TEXT,
    reviewed_by TEXT,
    reviewed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_school_package_orders_school
    ON public.school_package_orders(school_id, created_at DESC);

ALTER TABLE public.school_package_orders ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "School admins read own package orders" ON public.school_package_orders;
CREATE POLICY "School admins read own package orders"
    ON public.school_package_orders FOR SELECT TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.user_profiles p
            WHERE p.id = auth.uid()
              AND p.status = 'active'
              AND (p.role = 'super_admin' OR (p.role = 'admin' AND p.school_id = school_package_orders.school_id))
        )
    );

DROP POLICY IF EXISTS "School admins submit own package orders" ON public.school_package_orders;
CREATE POLICY "School admins submit own package orders"
    ON public.school_package_orders FOR INSERT TO authenticated
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.user_profiles p
            WHERE p.id = auth.uid()
              AND p.status = 'active'
              AND (p.role = 'super_admin' OR (p.role = 'admin' AND p.school_id = school_package_orders.school_id))
        )
    );

DROP POLICY IF EXISTS "Super admin updates package orders" ON public.school_package_orders;
CREATE POLICY "Super admin updates package orders"
    ON public.school_package_orders FOR UPDATE TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.user_profiles p
            WHERE p.id = auth.uid() AND p.role = 'super_admin' AND p.status = 'active'
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.user_profiles p
            WHERE p.id = auth.uid() AND p.role = 'super_admin' AND p.status = 'active'
        )
    );

GRANT SELECT, INSERT, UPDATE ON public.school_package_orders TO authenticated;
