-- Migration: Tuition Billing / e-Receipts, Teacher-Parent Chat & Appointments, Hardware Gate Kiosk Bridge
BEGIN;

-- ---------------------------------------------------------------------------
-- 1. Tuition Fee Structures, Invoices, Receipts & Payment Webhook Events
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.tuition_fee_structures (
    id TEXT PRIMARY KEY,
    school_id TEXT NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
    title_th TEXT NOT NULL,
    academic_year TEXT NOT NULL,
    semester TEXT NOT NULL DEFAULT '1',
    grade_level TEXT NOT NULL DEFAULT 'all',
    line_items JSONB NOT NULL DEFAULT '[]'::jsonb,
    total_amount NUMERIC(12, 2) NOT NULL CHECK (total_amount >= 0),
    promptpay_target TEXT NOT NULL DEFAULT '',
    promptpay_target_type TEXT NOT NULL DEFAULT 'tax_id' CHECK (promptpay_target_type IN ('phone', 'national_id', 'tax_id', 'e_wallet')),
    promptpay_account_name TEXT NOT NULL DEFAULT '',
    due_date DATE NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_by_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tuition_fee_structures_school
    ON public.tuition_fee_structures (school_id, academic_year, semester);

ALTER TABLE public.tuition_fee_structures ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "School staff manage and families read fee structures" ON public.tuition_fee_structures;
CREATE POLICY "School staff read fee structures"
    ON public.tuition_fee_structures FOR SELECT
    USING (public.has_school_role(school_id, ARRAY['super_admin', 'admin', 'teacher', 'parent']));

DROP POLICY IF EXISTS "School admins manage fee structures" ON public.tuition_fee_structures;
CREATE POLICY "School admins manage fee structures"
    ON public.tuition_fee_structures FOR ALL
    USING (public.has_school_role(school_id, ARRAY['super_admin', 'admin']))
    WITH CHECK (public.has_school_role(school_id, ARRAY['super_admin', 'admin']));

GRANT SELECT, INSERT, UPDATE, DELETE ON public.tuition_fee_structures TO authenticated;

CREATE TABLE IF NOT EXISTS public.tuition_invoices (
    id TEXT PRIMARY KEY,
    school_id TEXT NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
    fee_structure_id TEXT REFERENCES public.tuition_fee_structures(id) ON DELETE SET NULL,
    invoice_no TEXT NOT NULL,
    student_id TEXT NOT NULL,
    student_id_number TEXT DEFAULT '',
    student_name TEXT NOT NULL,
    grade_room TEXT NOT NULL DEFAULT '',
    academic_year TEXT NOT NULL,
    semester TEXT NOT NULL DEFAULT '1',
    title_th TEXT NOT NULL,
    line_items JSONB NOT NULL DEFAULT '[]'::jsonb,
    discount_amount NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (discount_amount >= 0),
    total_amount NUMERIC(12, 2) NOT NULL CHECK (total_amount >= 0),
    paid_amount NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (paid_amount >= 0),
    due_date DATE NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'verifying', 'paid', 'overdue', 'cancelled')),
    promptpay_target TEXT NOT NULL DEFAULT '',
    promptpay_target_type TEXT NOT NULL DEFAULT 'tax_id',
    promptpay_account_name TEXT NOT NULL DEFAULT '',
    promptpay_payload TEXT NOT NULL DEFAULT '',
    payment_ref TEXT,
    payment_channel TEXT CHECK (payment_channel IN ('promptpay_qr', 'promptpay_gateway', 'bank_transfer', 'cash')),
    paid_at TIMESTAMPTZ,
    receipt_no TEXT,
    notes TEXT DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT tuition_invoices_student_school_fk
        FOREIGN KEY (student_id, school_id)
        REFERENCES public.students(id, school_id) ON DELETE CASCADE,
    CONSTRAINT tuition_invoices_school_no_unique UNIQUE (school_id, invoice_no)
);

CREATE INDEX IF NOT EXISTS idx_tuition_invoices_school_status
    ON public.tuition_invoices (school_id, status, due_date DESC);

CREATE INDEX IF NOT EXISTS idx_tuition_invoices_student
    ON public.tuition_invoices (school_id, student_id);

ALTER TABLE public.tuition_invoices ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "School admins and linked parents read tuition invoices" ON public.tuition_invoices;
CREATE POLICY "School admins and linked parents read tuition invoices"
    ON public.tuition_invoices FOR SELECT
    USING (
        public.has_school_role(school_id, ARRAY['super_admin', 'admin'])
        OR public.can_access_student(student_id)
    );

DROP POLICY IF EXISTS "School admins manage tuition invoices" ON public.tuition_invoices;
CREATE POLICY "School admins manage tuition invoices"
    ON public.tuition_invoices FOR ALL
    USING (public.has_school_role(school_id, ARRAY['super_admin', 'admin']))
    WITH CHECK (public.has_school_role(school_id, ARRAY['super_admin', 'admin']));

GRANT SELECT, INSERT, UPDATE, DELETE ON public.tuition_invoices TO authenticated;

CREATE TABLE IF NOT EXISTS public.tuition_receipts (
    id TEXT PRIMARY KEY,
    school_id TEXT NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
    invoice_id TEXT NOT NULL REFERENCES public.tuition_invoices(id) ON DELETE CASCADE,
    receipt_no TEXT NOT NULL,
    student_id TEXT NOT NULL,
    student_name TEXT NOT NULL,
    grade_room TEXT NOT NULL DEFAULT '',
    payer_name TEXT NOT NULL DEFAULT '',
    amount_paid NUMERIC(12, 2) NOT NULL CHECK (amount_paid >= 0),
    payment_channel TEXT NOT NULL DEFAULT 'promptpay_qr',
    trans_ref TEXT NOT NULL DEFAULT '',
    verification_method TEXT NOT NULL DEFAULT 'promptpay_auto' CHECK (verification_method IN ('promptpay_auto', 'gateway_webhook', 'admin_manual')),
    verification_digest TEXT NOT NULL,
    issued_by_name TEXT NOT NULL DEFAULT 'ระบบรับชำระอัตโนมัติ',
    issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT tuition_receipts_student_school_fk
        FOREIGN KEY (student_id, school_id)
        REFERENCES public.students(id, school_id) ON DELETE CASCADE,
    CONSTRAINT tuition_receipts_receipt_no_unique UNIQUE (receipt_no)
);

CREATE INDEX IF NOT EXISTS idx_tuition_receipts_school_issued
    ON public.tuition_receipts (school_id, issued_at DESC);

CREATE UNIQUE INDEX IF NOT EXISTS idx_tuition_receipts_school_trans_ref
    ON public.tuition_receipts (school_id, trans_ref)
    WHERE trans_ref <> '';

ALTER TABLE public.tuition_receipts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "School admins and linked parents read tuition receipts" ON public.tuition_receipts;
CREATE POLICY "School admins and linked parents read tuition receipts"
    ON public.tuition_receipts FOR SELECT
    USING (
        public.has_school_role(school_id, ARRAY['super_admin', 'admin'])
        OR public.can_access_student(student_id)
    );

DROP POLICY IF EXISTS "School admins manage tuition receipts" ON public.tuition_receipts;
CREATE POLICY "School admins manage tuition receipts"
    ON public.tuition_receipts FOR ALL
    USING (public.has_school_role(school_id, ARRAY['super_admin', 'admin']))
    WITH CHECK (public.has_school_role(school_id, ARRAY['super_admin', 'admin']));

GRANT SELECT, INSERT, UPDATE ON public.tuition_receipts TO authenticated;

CREATE TABLE IF NOT EXISTS public.tuition_payment_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id TEXT NOT NULL UNIQUE,
    invoice_id TEXT NOT NULL REFERENCES public.tuition_invoices(id) ON DELETE CASCADE,
    school_id TEXT NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
    provider TEXT NOT NULL DEFAULT 'promptpay_gateway',
    trans_ref TEXT DEFAULT '',
    amount_thb NUMERIC(12, 2),
    status TEXT NOT NULL DEFAULT 'processed',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.tuition_payment_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "School admins read tuition payment events" ON public.tuition_payment_events;
CREATE POLICY "School admins read tuition payment events"
    ON public.tuition_payment_events FOR SELECT
    USING (public.has_school_role(school_id, ARRAY['super_admin', 'admin']));

GRANT SELECT ON public.tuition_payment_events TO authenticated;

-- ---------------------------------------------------------------------------
-- 2. Teacher-Parent Direct Chat (Office Hours) & Parent Appointments
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.teacher_office_hours (
    id TEXT PRIMARY KEY,
    school_id TEXT NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
    teacher_id TEXT NOT NULL,
    teacher_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    teacher_name TEXT NOT NULL,
    allowed_days TEXT[] NOT NULL DEFAULT ARRAY['mon', 'tue', 'wed', 'thu', 'fri'],
    start_time TEXT NOT NULL DEFAULT '08:00',
    end_time TEXT NOT NULL DEFAULT '16:30',
    allow_queue_outside_hours BOOLEAN NOT NULL DEFAULT TRUE,
    auto_reply_th TEXT NOT NULL DEFAULT 'อยู่นอกเวลาทำการของครู ข้อความจะถูกจัดส่งให้ครูในเวลาทำการถัดไป',
    vacation_mode BOOLEAN NOT NULL DEFAULT FALSE,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT teacher_office_hours_school_teacher_unique UNIQUE (school_id, teacher_id)
);

ALTER TABLE public.teacher_office_hours ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "School members read teacher office hours" ON public.teacher_office_hours;
CREATE POLICY "School members read teacher office hours"
    ON public.teacher_office_hours FOR SELECT
    USING (public.has_school_role(school_id, ARRAY['super_admin', 'admin', 'teacher', 'parent']));

DROP POLICY IF EXISTS "Staff manage teacher office hours" ON public.teacher_office_hours;
CREATE POLICY "Staff manage teacher office hours"
    ON public.teacher_office_hours FOR ALL
    USING (public.has_school_role(school_id, ARRAY['super_admin', 'admin', 'teacher']))
    WITH CHECK (public.has_school_role(school_id, ARRAY['super_admin', 'admin', 'teacher']));

GRANT SELECT, INSERT, UPDATE, DELETE ON public.teacher_office_hours TO authenticated;

CREATE TABLE IF NOT EXISTS public.parent_teacher_threads (
    id TEXT PRIMARY KEY,
    school_id TEXT NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
    student_id TEXT NOT NULL,
    student_name TEXT NOT NULL,
    grade_room TEXT NOT NULL DEFAULT '',
    teacher_id TEXT NOT NULL,
    teacher_name TEXT NOT NULL,
    parent_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    parent_name TEXT NOT NULL DEFAULT 'ผู้ปกครอง',
    subject_th TEXT NOT NULL DEFAULT 'ติดต่อสอบถามเกี่ยวกับนักเรียน',
    last_message_preview TEXT DEFAULT '',
    last_message_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    unread_for_teacher INTEGER NOT NULL DEFAULT 0,
    unread_for_parent INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT parent_teacher_threads_student_school_fk
        FOREIGN KEY (student_id, school_id)
        REFERENCES public.students(id, school_id) ON DELETE CASCADE,
    CONSTRAINT parent_teacher_threads_unique UNIQUE (school_id, student_id, teacher_id)
);

CREATE INDEX IF NOT EXISTS idx_parent_teacher_threads_school
    ON public.parent_teacher_threads (school_id, last_message_at DESC);

ALTER TABLE public.parent_teacher_threads ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Staff and linked parents read chat threads" ON public.parent_teacher_threads;
CREATE POLICY "Staff and linked parents read chat threads"
    ON public.parent_teacher_threads FOR SELECT
    USING (
        public.has_school_role(school_id, ARRAY['super_admin', 'admin', 'teacher'])
        OR public.can_access_student(student_id)
    );

DROP POLICY IF EXISTS "Staff and linked parents upsert chat threads" ON public.parent_teacher_threads;
CREATE POLICY "Staff and linked parents upsert chat threads"
    ON public.parent_teacher_threads FOR ALL
    USING (
        public.has_school_role(school_id, ARRAY['super_admin', 'admin', 'teacher'])
        OR public.can_access_student(student_id)
    )
    WITH CHECK (
        public.has_school_role(school_id, ARRAY['super_admin', 'admin', 'teacher'])
        OR public.can_access_student(student_id)
    );

GRANT SELECT, INSERT, UPDATE ON public.parent_teacher_threads TO authenticated;

CREATE TABLE IF NOT EXISTS public.parent_teacher_messages (
    id TEXT PRIMARY KEY,
    thread_id TEXT NOT NULL REFERENCES public.parent_teacher_threads(id) ON DELETE CASCADE,
    school_id TEXT NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
    student_id TEXT NOT NULL,
    sender_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    sender_role TEXT NOT NULL CHECK (sender_role IN ('teacher', 'admin', 'parent')),
    sender_name TEXT NOT NULL,
    body TEXT NOT NULL,
    delivery_status TEXT NOT NULL DEFAULT 'delivered' CHECK (delivery_status IN ('delivered', 'queued')),
    queued_until_label TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT parent_teacher_messages_student_school_fk
        FOREIGN KEY (student_id, school_id)
        REFERENCES public.students(id, school_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_parent_teacher_messages_thread
    ON public.parent_teacher_messages (thread_id, created_at ASC);

ALTER TABLE public.parent_teacher_messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Staff and linked parents read chat messages" ON public.parent_teacher_messages;
CREATE POLICY "Staff and linked parents read chat messages"
    ON public.parent_teacher_messages FOR SELECT
    USING (
        public.has_school_role(school_id, ARRAY['super_admin', 'admin', 'teacher'])
        OR public.can_access_student(student_id)
    );

DROP POLICY IF EXISTS "Staff and linked parents send chat messages" ON public.parent_teacher_messages;
CREATE POLICY "Staff and linked parents send chat messages"
    ON public.parent_teacher_messages FOR INSERT
    WITH CHECK (
        public.has_school_role(school_id, ARRAY['super_admin', 'admin', 'teacher'])
        OR public.can_access_student(student_id)
    );

GRANT SELECT, INSERT ON public.parent_teacher_messages TO authenticated;

CREATE TABLE IF NOT EXISTS public.parent_appointments (
    id TEXT PRIMARY KEY,
    school_id TEXT NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
    student_id TEXT NOT NULL,
    student_name TEXT NOT NULL,
    grade_room TEXT NOT NULL DEFAULT '',
    teacher_id TEXT NOT NULL,
    teacher_name TEXT NOT NULL,
    parent_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    parent_name TEXT NOT NULL,
    appointment_date DATE NOT NULL,
    start_time TEXT NOT NULL,
    end_time TEXT NOT NULL,
    meeting_mode TEXT NOT NULL DEFAULT 'in_person' CHECK (meeting_mode IN ('in_person', 'online_call', 'phone')),
    topic TEXT NOT NULL,
    notes TEXT DEFAULT '',
    location_or_link TEXT DEFAULT '',
    status TEXT NOT NULL DEFAULT 'requested' CHECK (status IN ('requested', 'confirmed', 'completed', 'cancelled')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT parent_appointments_student_school_fk
        FOREIGN KEY (student_id, school_id)
        REFERENCES public.students(id, school_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_parent_appointments_teacher_date
    ON public.parent_appointments (school_id, teacher_id, appointment_date);

ALTER TABLE public.parent_appointments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Staff and linked parents manage appointments" ON public.parent_appointments;
CREATE POLICY "Staff and linked parents manage appointments"
    ON public.parent_appointments FOR ALL
    USING (
        public.has_school_role(school_id, ARRAY['super_admin', 'admin', 'teacher'])
        OR public.can_access_student(student_id)
    )
    WITH CHECK (
        public.has_school_role(school_id, ARRAY['super_admin', 'admin', 'teacher'])
        OR public.can_access_student(student_id)
    );

GRANT SELECT, INSERT, UPDATE ON public.parent_appointments TO authenticated;

-- ---------------------------------------------------------------------------
-- 3. Hardware Gate / Kiosk Bridge (RFID / Face Scan Terminals)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.school_gate_devices (
    id TEXT PRIMARY KEY,
    school_id TEXT NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    gate_zone TEXT NOT NULL DEFAULT 'ประตูหลัก',
    device_type TEXT NOT NULL DEFAULT 'rfid' CHECK (device_type IN ('rfid', 'face_scan', 'qr_kiosk', 'hybrid')),
    vendor TEXT DEFAULT 'Generic HID / Raspberry Pi',
    key_prefix TEXT NOT NULL,
    key_hash TEXT NOT NULL UNIQUE,
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'disabled')),
    last_heartbeat_at TIMESTAMPTZ,
    last_ip TEXT,
    firmware_version TEXT DEFAULT '',
    created_by_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_school_gate_devices_school
    ON public.school_gate_devices (school_id, status);

ALTER TABLE public.school_gate_devices ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "School admins manage gate devices" ON public.school_gate_devices;
CREATE POLICY "School admins manage gate devices"
    ON public.school_gate_devices FOR ALL
    USING (public.has_school_role(school_id, ARRAY['super_admin', 'admin']))
    WITH CHECK (public.has_school_role(school_id, ARRAY['super_admin', 'admin']));

GRANT SELECT, INSERT, UPDATE, DELETE ON public.school_gate_devices TO authenticated;

CREATE TABLE IF NOT EXISTS public.kiosk_scan_events (
    id TEXT PRIMARY KEY,
    school_id TEXT NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
    device_id TEXT NOT NULL REFERENCES public.school_gate_devices(id) ON DELETE CASCADE,
    external_event_id TEXT NOT NULL,
    student_id TEXT,
    student_id_number TEXT DEFAULT '',
    student_name TEXT DEFAULT '',
    scan_identifier TEXT NOT NULL,
    device_type TEXT NOT NULL DEFAULT 'rfid',
    direction TEXT NOT NULL DEFAULT 'check_in' CHECK (direction IN ('check_in', 'check_out')),
    confidence NUMERIC(5, 2),
    attendance_status TEXT DEFAULT 'present',
    attendance_record_id TEXT,
    captured_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT kiosk_scan_events_dedupe UNIQUE (school_id, external_event_id)
);

CREATE INDEX IF NOT EXISTS idx_kiosk_scan_events_school_time
    ON public.kiosk_scan_events (school_id, captured_at DESC);

ALTER TABLE public.kiosk_scan_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "School staff read kiosk scan events" ON public.kiosk_scan_events;
CREATE POLICY "School staff read kiosk scan events"
    ON public.kiosk_scan_events FOR SELECT
    USING (public.has_school_role(school_id, ARRAY['super_admin', 'admin', 'teacher']));

GRANT SELECT ON public.kiosk_scan_events TO authenticated;

NOTIFY pgrst, 'reload schema';

COMMIT;
