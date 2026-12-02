-- Migration: School HR Deep Profiles, Duty Roster, Support Operations (Library, Assets, Admissions),
-- PDPA Consent Tracking, and Automated Cloud Backup Policies & Snapshots

ALTER TABLE public.teachers
  ADD COLUMN IF NOT EXISTS teacher_license_expiry DATE,
  ADD COLUMN IF NOT EXISTS employment_type TEXT,
  ADD COLUMN IF NOT EXISTS start_working_date DATE,
  ADD COLUMN IF NOT EXISTS annual_leave_quotas JSONB DEFAULT '{"sickDays": 60, "personalDays": 15, "otherDays": 30}'::jsonb;

-- 1. Teacher Duty Roster
CREATE TABLE IF NOT EXISTS public.school_hr_duty_shifts (
  id TEXT PRIMARY KEY,
  school_id TEXT NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  shift_date DATE NOT NULL,
  shift_name_th TEXT NOT NULL,
  location_th TEXT NOT NULL DEFAULT '',
  role_in_shift TEXT NOT NULL DEFAULT 'gate',
  teacher_id TEXT NOT NULL,
  teacher_name TEXT NOT NULL DEFAULT '',
  time_range TEXT NOT NULL DEFAULT '07:00 - 08:30',
  status TEXT NOT NULL DEFAULT 'scheduled',
  notes TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_school_hr_duty_shifts_school_date
  ON public.school_hr_duty_shifts (school_id, shift_date DESC);

-- 2. Library Catalog & Loans
CREATE TABLE IF NOT EXISTS public.school_library_books (
  id TEXT PRIMARY KEY,
  school_id TEXT NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  isbn TEXT NOT NULL DEFAULT '',
  title TEXT NOT NULL,
  author TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'ทั่วไป',
  shelf_code TEXT NOT NULL DEFAULT '',
  total_copies INTEGER NOT NULL DEFAULT 1,
  available_copies INTEGER NOT NULL DEFAULT 1,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.school_library_loans (
  id TEXT PRIMARY KEY,
  school_id TEXT NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  book_id TEXT NOT NULL REFERENCES public.school_library_books(id) ON DELETE CASCADE,
  book_title TEXT NOT NULL,
  borrower_type TEXT NOT NULL DEFAULT 'student',
  borrower_id TEXT NOT NULL,
  borrower_name TEXT NOT NULL,
  borrowed_at DATE NOT NULL,
  due_at DATE NOT NULL,
  returned_at DATE,
  status TEXT NOT NULL DEFAULT 'borrowed',
  notes TEXT
);

CREATE INDEX IF NOT EXISTS idx_school_library_loans_school_status
  ON public.school_library_loans (school_id, status);

-- 3. School Assets & Inventory
CREATE TABLE IF NOT EXISTS public.school_assets (
  id TEXT PRIMARY KEY,
  school_id TEXT NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  asset_code TEXT NOT NULL,
  name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'education',
  location TEXT NOT NULL DEFAULT '',
  custodian_name TEXT NOT NULL DEFAULT '',
  acquired_date DATE,
  unit_value NUMERIC(12, 2) NOT NULL DEFAULT 0,
  quantity INTEGER NOT NULL DEFAULT 1,
  condition TEXT NOT NULL DEFAULT 'normal',
  notes TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_school_assets_school
  ON public.school_assets (school_id, category);

-- 4. Student Admissions & Entrance Exams
CREATE TABLE IF NOT EXISTS public.school_admissions (
  id TEXT PRIMARY KEY,
  school_id TEXT NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  application_no TEXT NOT NULL,
  academic_year TEXT NOT NULL DEFAULT '',
  prefix_th TEXT NOT NULL DEFAULT '',
  first_name_th TEXT NOT NULL,
  last_name_th TEXT NOT NULL,
  national_id TEXT,
  date_of_birth DATE,
  gender TEXT NOT NULL DEFAULT 'other',
  applying_grade_level TEXT NOT NULL,
  program_track TEXT,
  previous_school TEXT,
  guardian_name TEXT NOT NULL DEFAULT '',
  guardian_phone TEXT NOT NULL DEFAULT '',
  exam_score NUMERIC(6, 2),
  documents_complete BOOLEAN NOT NULL DEFAULT FALSE,
  status TEXT NOT NULL DEFAULT 'applied',
  enrolled_student_id TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_school_admissions_school_status
  ON public.school_admissions (school_id, status);

-- 5. PDPA Consents
CREATE TABLE IF NOT EXISTS public.school_pdpa_consents (
  id TEXT PRIMARY KEY,
  school_id TEXT NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  student_id TEXT NOT NULL,
  guardian_name TEXT NOT NULL DEFAULT '',
  guardian_relation TEXT NOT NULL DEFAULT 'ผู้ปกครอง',
  purposes JSONB NOT NULL DEFAULT '{}'::jsonb,
  consent_date DATE NOT NULL DEFAULT CURRENT_DATE,
  note TEXT,
  updated_by TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (school_id, student_id)
);

CREATE INDEX IF NOT EXISTS idx_school_pdpa_consents_school
  ON public.school_pdpa_consents (school_id, student_id);

-- 6. Automated Cloud Backup Policies & Snapshot Metadata
CREATE TABLE IF NOT EXISTS public.school_backup_policies (
  school_id TEXT PRIMARY KEY,
  enabled BOOLEAN NOT NULL DEFAULT FALSE,
  frequency TEXT NOT NULL DEFAULT 'daily',
  day_of_week INTEGER NOT NULL DEFAULT 0,
  run_hour_utc INTEGER NOT NULL DEFAULT 19,
  retention_count INTEGER NOT NULL DEFAULT 14,
  include_storage BOOLEAN NOT NULL DEFAULT TRUE,
  last_run_at TIMESTAMPTZ,
  last_run_status TEXT NOT NULL DEFAULT 'never',
  last_run_message TEXT,
  updated_by TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.school_backup_snapshots (
  id TEXT PRIMARY KEY,
  school_id TEXT NOT NULL,
  scope_type TEXT NOT NULL DEFAULT 'school',
  trigger_type TEXT NOT NULL DEFAULT 'scheduled',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by TEXT NOT NULL DEFAULT '',
  size_bytes INTEGER NOT NULL DEFAULT 0,
  sha256 TEXT NOT NULL DEFAULT '',
  table_counts JSONB NOT NULL DEFAULT '{}'::jsonb,
  storage_files_count INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'ready',
  payload_json JSONB,
  notes TEXT
);

CREATE INDEX IF NOT EXISTS idx_school_backup_snapshots_school_created
  ON public.school_backup_snapshots (school_id, created_at DESC);

-- Enable Row Level Security
ALTER TABLE public.school_hr_duty_shifts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.school_library_books ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.school_library_loans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.school_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.school_admissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.school_pdpa_consents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.school_backup_policies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.school_backup_snapshots ENABLE ROW LEVEL SECURITY;

-- Tenant-scoped Policies (Staff in same school or Super Admin)
DROP POLICY IF EXISTS school_hr_duty_shifts_tenant_all ON public.school_hr_duty_shifts;
CREATE POLICY school_hr_duty_shifts_tenant_all ON public.school_hr_duty_shifts
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.user_profiles up
      WHERE up.id = auth.uid() AND up.status = 'active'
        AND (up.role = 'super_admin' OR (up.school_id = school_hr_duty_shifts.school_id AND up.role IN ('admin', 'teacher')))
    )
  ) WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.user_profiles up
      WHERE up.id = auth.uid() AND up.status = 'active'
        AND (up.role = 'super_admin' OR (up.school_id = school_hr_duty_shifts.school_id AND up.role IN ('admin', 'teacher')))
    )
  );

DROP POLICY IF EXISTS school_library_books_tenant_all ON public.school_library_books;
CREATE POLICY school_library_books_tenant_all ON public.school_library_books
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.user_profiles up
      WHERE up.id = auth.uid() AND up.status = 'active'
        AND (up.role = 'super_admin' OR up.school_id = school_library_books.school_id)
    )
  ) WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.user_profiles up
      WHERE up.id = auth.uid() AND up.status = 'active'
        AND (up.role = 'super_admin' OR (up.school_id = school_library_books.school_id AND up.role IN ('admin', 'teacher')))
    )
  );

DROP POLICY IF EXISTS school_library_loans_tenant_all ON public.school_library_loans;
CREATE POLICY school_library_loans_tenant_all ON public.school_library_loans
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.user_profiles up
      WHERE up.id = auth.uid() AND up.status = 'active'
        AND (up.role = 'super_admin' OR (up.school_id = school_library_loans.school_id AND up.role IN ('admin', 'teacher')))
    )
  ) WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.user_profiles up
      WHERE up.id = auth.uid() AND up.status = 'active'
        AND (up.role = 'super_admin' OR (up.school_id = school_library_loans.school_id AND up.role IN ('admin', 'teacher')))
    )
  );

DROP POLICY IF EXISTS school_assets_tenant_all ON public.school_assets;
CREATE POLICY school_assets_tenant_all ON public.school_assets
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.user_profiles up
      WHERE up.id = auth.uid() AND up.status = 'active'
        AND (up.role = 'super_admin' OR (up.school_id = school_assets.school_id AND up.role IN ('admin', 'teacher')))
    )
  ) WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.user_profiles up
      WHERE up.id = auth.uid() AND up.status = 'active'
        AND (up.role = 'super_admin' OR (up.school_id = school_assets.school_id AND up.role IN ('admin', 'teacher')))
    )
  );

DROP POLICY IF EXISTS school_admissions_tenant_all ON public.school_admissions;
CREATE POLICY school_admissions_tenant_all ON public.school_admissions
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.user_profiles up
      WHERE up.id = auth.uid() AND up.status = 'active'
        AND (up.role = 'super_admin' OR (up.school_id = school_admissions.school_id AND up.role IN ('admin', 'teacher')))
    )
  ) WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.user_profiles up
      WHERE up.id = auth.uid() AND up.status = 'active'
        AND (up.role = 'super_admin' OR (up.school_id = school_admissions.school_id AND up.role IN ('admin', 'teacher')))
    )
  );

DROP POLICY IF EXISTS school_pdpa_consents_tenant_all ON public.school_pdpa_consents;
CREATE POLICY school_pdpa_consents_tenant_all ON public.school_pdpa_consents
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.user_profiles up
      WHERE up.id = auth.uid() AND up.status = 'active'
        AND (
          up.role = 'super_admin'
          OR (up.school_id = school_pdpa_consents.school_id AND up.role IN ('admin', 'teacher'))
          OR (up.role = 'parent' AND EXISTS (
            SELECT 1 FROM public.parent_student_links psl
            WHERE psl.parent_profile_id = auth.uid() AND psl.student_id = school_pdpa_consents.student_id
          ))
        )
    )
  ) WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.user_profiles up
      WHERE up.id = auth.uid() AND up.status = 'active'
        AND (
          up.role = 'super_admin'
          OR (up.school_id = school_pdpa_consents.school_id AND up.role IN ('admin', 'teacher'))
          OR (up.role = 'parent' AND EXISTS (
            SELECT 1 FROM public.parent_student_links psl
            WHERE psl.parent_profile_id = auth.uid() AND psl.student_id = school_pdpa_consents.student_id
          ))
        )
    )
  );

DROP POLICY IF EXISTS school_backup_policies_admin_all ON public.school_backup_policies;
CREATE POLICY school_backup_policies_admin_all ON public.school_backup_policies
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.user_profiles up
      WHERE up.id = auth.uid() AND up.status = 'active'
        AND (up.role = 'super_admin' OR (up.role = 'admin' AND up.school_id = school_backup_policies.school_id))
    )
  ) WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.user_profiles up
      WHERE up.id = auth.uid() AND up.status = 'active'
        AND (up.role = 'super_admin' OR (up.role = 'admin' AND up.school_id = school_backup_policies.school_id))
    )
  );

DROP POLICY IF EXISTS school_backup_snapshots_admin_all ON public.school_backup_snapshots;
CREATE POLICY school_backup_snapshots_admin_all ON public.school_backup_snapshots
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.user_profiles up
      WHERE up.id = auth.uid() AND up.status = 'active'
        AND (up.role = 'super_admin' OR (up.role = 'admin' AND up.school_id = school_backup_snapshots.school_id))
    )
  ) WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.user_profiles up
      WHERE up.id = auth.uid() AND up.status = 'active'
        AND (up.role = 'super_admin' OR (up.role = 'admin' AND up.school_id = school_backup_snapshots.school_id))
    )
  );

GRANT SELECT, INSERT, UPDATE, DELETE ON
  public.school_hr_duty_shifts,
  public.school_library_books,
  public.school_library_loans,
  public.school_assets,
  public.school_admissions,
  public.school_pdpa_consents,
  public.school_backup_policies,
  public.school_backup_snapshots
TO authenticated, service_role;

NOTIFY pgrst, 'reload schema';
