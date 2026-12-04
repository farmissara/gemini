import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  ChevronRight,
  Edit3,
  GraduationCap,
  Laptop,
  Lock,
  Mail,
  MapPin,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Unlock,
  Users,
  X,
} from 'lucide-react';
import type {
  Announcement,
  AppLanguage,
  AuthUser,
  Course,
  LeaveRequest,
  LeaveStatus,
  PackageLevelId,
  School,
  SchoolFeatureFlags,
  Student,
  Teacher,
} from '../../types';
import type { NavTab } from './Sidebar';
import {
  approvePendingSchoolRegistration,
  cancelPendingSchoolRegistrationInSupabase,
  listPendingSchoolRegistrations,
  PendingSchoolRegistration,
} from '../../lib/authDb';
import {
  buildFlagsFromLevel,
  getPackageLevelLabel,
  getSchoolFeatureFlags,
  normalizeSchoolTier,
} from '../../lib/schoolFeatureFlags';
import { saveSchoolFeatureFlagsToDb } from '../../lib/schoolPackageStore';
import { BaseModal } from '../common/BaseModal';
import { getNavLabelOverride, getOrgTerms, normalizeOrganizationType } from '../../lib/orgTerminology';
import { MobileAnnouncementsTab } from '../../features/mobile-shell/MobileContentTabs';

// Reusable Mobile Bottom Sheet (Thumb-zone friendly)
interface MobileBottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}

export const MobileBottomSheet: React.FC<MobileBottomSheetProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
}) => (
  <BaseModal
    isOpen={isOpen}
    onClose={onClose}
    title={title}
    subtitle={subtitle}
    maxWidthClass="max-w-lg"
    heightClass="max-h-[88dvh]"
    showMobileHandle
    bodyClassName="flex-1 min-h-0 overflow-y-auto p-4 space-y-4"
  >
    {children}
  </BaseModal>
);

// ============================================================================
// 1. SCHOOL ADMIN MOBILE QUICK HUB (ประกาศโรงเรียน · แก้ไขนักเรียนด่วน · โรงเรียน & ทางลัด)
// ============================================================================
interface MobileAdminQuickHubProps {
  activeSchool: School;
  students: Student[];
  teachers: Teacher[];
  courses: Course[];
  leaveRequests: LeaveRequest[];
  announcements: Announcement[];
  lang: AppLanguage;
  onUpdateStudent?: (student: Student) => void;
  onUpdateSchool?: (updates: Partial<School>) => Promise<void>;
  onAddAnnouncement?: (announcement: Announcement) => void;
  onUpdateLeaveStatus: (reqId: string, status: LeaveStatus, remarks?: string) => void;
  onJumpToDesktopTab?: (tab: NavTab) => void;
  onOpenCheckin?: () => void;
  currentUser: AuthUser | null;
}

export const MobileAdminQuickHub: React.FC<MobileAdminQuickHubProps> = ({
  activeSchool,
  students,
  teachers,
  courses,
  leaveRequests: _leaveRequests,
  announcements,
  lang,
  onUpdateStudent,
  onUpdateSchool,
  onAddAnnouncement,
  onUpdateLeaveStatus: _onUpdateLeaveStatus,
  onJumpToDesktopTab,
  onOpenCheckin: _onOpenCheckin,
  currentUser,
}) => {
  const resolvedOrgType = normalizeOrganizationType(activeSchool.organizationType);
  const orgTerms = getOrgTerms(resolvedOrgType, lang);
  const isSchoolOrg = resolvedOrgType === 'school';
  const [section, setSection] = useState<'announcements' | 'students' | 'school'>('announcements');
  const [selectedAnnouncement, setSelectedAnnouncement] = useState<Announcement | null>(null);
  const [studentQuery, setStudentQuery] = useState('');
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [stuGrade, setStuGrade] = useState('');
  const [stuRoom, setStuRoom] = useState('');
  const [stuStatus, setStuStatus] = useState<Student['status']>('active');
  const [stuPhone, setStuPhone] = useState('');

  const [showSchoolEditSheet, setShowSchoolEditSheet] = useState(false);
  const [schoolYearInput, setSchoolYearInput] = useState(activeSchool.academicYear || '');
  const [schoolSemesterInput, setSchoolSemesterInput] = useState(activeSchool.currentSemester || '');
  const [schoolPhoneInput, setSchoolPhoneInput] = useState(activeSchool.phone || '');
  const [isSavingSchool, setIsSavingSchool] = useState(false);

  const [toast, setToast] = useState<string | null>(null);

  const notify = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3200);
  };

  const filteredStudents = useMemo(() => {
    const q = studentQuery.trim().toLowerCase();
    const list = q
      ? students.filter(
          (s) =>
            `${s.firstNameTh} ${s.lastNameTh}`.toLowerCase().includes(q) ||
            `${s.firstNameEn} ${s.lastNameEn}`.toLowerCase().includes(q) ||
            s.studentIdNumber.toLowerCase().includes(q) ||
            `${s.gradeLevel}/${s.room}`.toLowerCase().includes(q)
        )
      : students;
    return list.slice(0, 20);
  }, [students, studentQuery]);

  const openStudentEditor = (stu: Student) => {
    setEditingStudent(stu);
    setStuGrade(stu.gradeLevel || '');
    setStuRoom(stu.room || '');
    setStuStatus(stu.status);
    setStuPhone(stu.guardianPhone || '');
  };

  const handleSaveStudentQuick = () => {
    if (!editingStudent || !onUpdateStudent) return;
    onUpdateStudent({
      ...editingStudent,
      gradeLevel: stuGrade.trim(),
      room: stuRoom.trim(),
      status: stuStatus,
      guardianPhone: stuPhone.trim(),
    });
    setEditingStudent(null);
    notify(
      lang === 'th'
        ? `อัปเดตข้อมูล ${editingStudent.firstNameTh} เรียบร้อย`
        : `Updated ${editingStudent.firstNameEn}`
    );
  };

  const handleSaveSchoolQuick = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onUpdateSchool) return;
    setIsSavingSchool(true);
    try {
      await onUpdateSchool({
        academicYear: schoolYearInput.trim(),
        currentSemester: schoolSemesterInput.trim(),
        phone: schoolPhoneInput.trim(),
      });
      setShowSchoolEditSheet(false);
      notify(lang === 'th' ? `บันทึกข้อมูล${orgTerms.orgUnit}เรียบร้อย` : `${orgTerms.orgUnit} settings updated`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'บันทึกไม่สำเร็จ');
    } finally {
      setIsSavingSchool(false);
    }
  };

  return (
    <div className="flex flex-col gap-3.5 py-1 animate-in fade-in duration-200">
      {toast && (
        <div
          role="status"
          className="px-3.5 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold flex items-center gap-2 shadow-sm"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Header Summary */}
      <div className="p-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] space-y-3">
        <div className="min-w-0">
          <h2 className="text-base font-bold text-[var(--color-text-title)]">
            {lang === 'th' ? 'จัดการด่วน' : 'Quick Manage'}
          </h2>
          <p className="text-xs text-[var(--color-text-muted)] mt-0.5 truncate">
            {activeSchool.nameTh} · {orgTerms.termYearLabel} {activeSchool.academicYear || '-'} / {activeSchool.currentSemester || '-'}
          </p>
        </div>

        {/* Segmented Filter Tabs */}
        <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)]">
          <button
            type="button"
            onClick={() => setSection('announcements')}
            className={`min-h-[40px] px-2 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap truncate ${
              section === 'announcements'
                ? 'bg-[var(--color-card)] text-[var(--color-primary-text)] shadow-xs'
                : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-title)]'
            }`}
          >
            {lang === 'th' ? `ประกาศ (${announcements.length})` : `News (${announcements.length})`}
          </button>
          <button
            type="button"
            onClick={() => setSection('students')}
            className={`min-h-[40px] px-2 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap truncate ${
              section === 'students'
                ? 'bg-[var(--color-card)] text-[var(--color-primary-text)] shadow-xs'
                : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-title)]'
            }`}
          >
            {lang === 'th' ? `แก้${orgTerms.member} (${students.length})` : `${orgTerms.memberPlural} (${students.length})`}
          </button>
          <button
            type="button"
            onClick={() => setSection('school')}
            className={`min-h-[40px] px-2 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap truncate ${
              section === 'school'
                ? 'bg-[var(--color-card)] text-[var(--color-primary-text)] shadow-xs'
                : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-title)]'
            }`}
          >
            {orgTerms.orgUnit}
          </button>
        </div>
      </div>

      {/* SECTION 1: ORG ANNOUNCEMENTS (READ, SEARCH & CREATE IN ONE PLACE) */}
      {section === 'announcements' && (
        <MobileAnnouncementsTab
          embedded
          lang={lang}
          organizationType={activeSchool.organizationType}
          currentRole={currentUser?.role || 'admin'}
          currentUser={currentUser}
          scopedAnnouncements={announcements}
          selectedAnnouncement={selectedAnnouncement}
          setSelectedAnnouncement={setSelectedAnnouncement}
          onAddAnnouncement={onAddAnnouncement}
          onBackHome={() => setSelectedAnnouncement(null)}
        />
      )}

      {/* SECTION 2: QUICK MEMBER SEARCH & EDIT */}
      {section === 'students' && (
        <div className="p-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[var(--color-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={studentQuery}
              onChange={(e) => setStudentQuery(e.target.value)}
              placeholder={lang === 'th' ? `ค้นหาชื่อ, ${orgTerms.memberIdLabel}, หรือ${orgTerms.groupSub}...` : `Search name, ${orgTerms.memberIdLabel}, or ${orgTerms.groupSub}...`}
              className="w-full min-h-[44px] pl-9 pr-8 rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-xs text-[var(--color-text-title)] placeholder:text-[var(--color-text-muted)] focus:outline-hidden focus:ring-2 focus:ring-[var(--color-primary)]"
            />
            {studentQuery && (
              <button
                type="button"
                onClick={() => setStudentQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[var(--color-text-muted)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="divide-y divide-[var(--color-border)]">
            {filteredStudents.length === 0 ? (
              <p className="text-xs text-[var(--color-text-muted)] py-6 text-center">
                {lang === 'th' ? `ไม่พบข้อมูล${orgTerms.memberPlural}` : `No matching ${orgTerms.memberPlural.toLowerCase()}`}
              </p>
            ) : (
              filteredStudents.map((stu) => (
                <button
                  key={stu.id}
                  type="button"
                  onClick={() => openStudentEditor(stu)}
                  className="w-full min-h-[56px] py-2.5 px-1 flex items-center justify-between gap-3 text-left hover:bg-[var(--color-card-subtle)] rounded-xl transition cursor-pointer"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-[var(--color-text-title)] truncate">
                      {stu.firstNameTh} {stu.lastNameTh}
                    </p>
                    <p className="text-[11px] text-[var(--color-text-muted)] tabular-nums mt-0.5 truncate">
                      {stu.studentIdNumber} · {stu.gradeLevel}/{stu.room} · GPA {stu.gpa.toFixed(2)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[11px] font-semibold text-[var(--color-primary-text)]">
                      {lang === 'th' ? 'แก้ไข' : 'Edit'}
                    </span>
                    <Edit3 className="w-4 h-4 text-[var(--color-primary-text)]" />
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      )}

      {/* SECTION 3: SCHOOL QUICK SETTINGS & JUMP TO DESKTOP */}
      {section === 'school' && (
        <div className="space-y-3">
          <div className="p-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-bold text-[var(--color-text-title)]">
                  {lang === 'th' ? `ข้อมูล${orgTerms.termYearLabel} & ${orgTerms.orgUnit}` : `${orgTerms.termYearLabel} & ${orgTerms.orgUnit} Info`}
                </h3>
                <p className="text-[11px] text-[var(--color-text-muted)] mt-0.5">
                  {lang === 'th'
                    ? `${orgTerms.termYearLabel} ${activeSchool.academicYear || '-'} · ${orgTerms.termSemesterLabel} ${activeSchool.currentSemester || '-'} · โทร ${activeSchool.phone || '-'}`
                    : `${orgTerms.termYearLabel} ${activeSchool.academicYear || '-'} · ${orgTerms.termSemesterLabel} ${activeSchool.currentSemester || '-'}`}
                </p>
              </div>
              {onUpdateSchool && (
                <button
                  type="button"
                  onClick={() => {
                    setSchoolYearInput(activeSchool.academicYear || '');
                    setSchoolSemesterInput(activeSchool.currentSemester || '');
                    setSchoolPhoneInput(activeSchool.phone || '');
                    setShowSchoolEditSheet(true);
                  }}
                  className="min-h-[44px] px-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] hover:bg-[var(--color-primary-light)] text-xs font-semibold text-[var(--color-primary-text)] shrink-0 cursor-pointer"
                >
                  {lang === 'th' ? 'แก้ไขด่วน' : 'Edit'}
                </button>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2 pt-1 text-center">
              <div className="p-2.5 rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)]">
                <div className="text-[10px] text-[var(--color-text-muted)] truncate">{orgTerms.memberPlural}</div>
                <div className="text-sm font-bold tabular-nums text-[var(--color-text-title)]">{students.length}</div>
              </div>
              <div className="p-2.5 rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)]">
                <div className="text-[10px] text-[var(--color-text-muted)] truncate">{orgTerms.leaderPlural}</div>
                <div className="text-sm font-bold tabular-nums text-[var(--color-text-title)]">{teachers.length}</div>
              </div>
              <div className="p-2.5 rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)]">
                <div className="text-[10px] text-[var(--color-text-muted)] truncate">{orgTerms.course}</div>
                <div className="text-sm font-bold tabular-nums text-[var(--color-text-title)]">{courses.length}</div>
              </div>
            </div>
          </div>

          {onJumpToDesktopTab && (
            <div className="p-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-[var(--color-text-title)] flex items-center gap-1.5">
                  <Laptop className="w-4 h-4 text-[var(--color-primary-text)]" />
                  <span>{lang === 'th' ? 'งานละเอียด (เปิดมุมมองคอม)' : 'Heavy Modules (Desktop View)'}</span>
                </h3>
              </div>
              <p className="text-[11px] text-[var(--color-text-muted)]">
                {lang === 'th'
                  ? isSchoolOrg
                    ? 'งานตารางใหญ่ ปพ.5/6 หรือนำเข้า Excel จะเปิดข้ามไปมุมมองคอมให้อัตโนมัติ'
                    : 'งานตารางใหญ่ รายงานประเมินผล หรือนำเข้า Excel จะเปิดข้ามไปมุมมองคอมให้อัตโนมัติ'
                  : 'Complex tables, evaluations, and batch imports switch directly to Desktop mode.'}
              </p>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { tab: 'students' as NavTab, th: getNavLabelOverride('students', activeSchool.organizationType, 'th', 'ทะเบียนนักเรียน', 'admin'), en: getNavLabelOverride('students', activeSchool.organizationType, 'en', 'Students', 'admin'), icon: Users },
                  { tab: 'teachers' as NavTab, th: getNavLabelOverride('teachers', activeSchool.organizationType, 'th', 'บุคลากร & ครู', 'admin'), en: getNavLabelOverride('teachers', activeSchool.organizationType, 'en', 'Staff', 'admin'), icon: GraduationCap },
                  { tab: 'gradebook' as NavTab, th: getNavLabelOverride('gradebook', activeSchool.organizationType, 'th', 'คะแนน & ปพ.5/6', 'admin'), en: getNavLabelOverride('gradebook', activeSchool.organizationType, 'en', 'Gradebook', 'admin'), icon: Award },
                  { tab: 'timetable' as NavTab, th: getNavLabelOverride('timetable', activeSchool.organizationType, 'th', 'ตารางสอน', 'admin'), en: getNavLabelOverride('timetable', activeSchool.organizationType, 'en', 'Timetable', 'admin'), icon: Calendar },
                  { tab: 'school_gps' as NavTab, th: getNavLabelOverride('school_gps', activeSchool.organizationType, 'th', 'พิกัด GPS ประตู', 'admin'), en: getNavLabelOverride('school_gps', activeSchool.organizationType, 'en', 'Campus GPS', 'admin'), icon: MapPin },
                  { tab: 'system_settings' as NavTab, th: getNavLabelOverride('system_settings', activeSchool.organizationType, 'th', 'ตั้งค่าระบบโรงเรียน', 'admin'), en: getNavLabelOverride('system_settings', activeSchool.organizationType, 'en', 'Settings', 'admin'), icon: Settings },
                  { tab: 'school_permissions' as NavTab, th: getNavLabelOverride('school_permissions', activeSchool.organizationType, 'th', 'สิทธิ์ในโรงเรียน', 'admin'), en: getNavLabelOverride('school_permissions', activeSchool.organizationType, 'en', 'Permissions', 'admin'), icon: SlidersHorizontal },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.tab}
                      type="button"
                      onClick={() => onJumpToDesktopTab(item.tab)}
                      className="min-h-[46px] p-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] hover:bg-[var(--color-primary-light)] text-left flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <Icon className="w-4 h-4 text-[var(--color-primary-text)] shrink-0" />
                        <span className="text-xs font-semibold text-[var(--color-text-title)] truncate">
                          {lang === 'th' ? item.th : item.en}
                        </span>
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-[var(--color-text-muted)] shrink-0" />
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* BOTTOM SHEET: QUICK EDIT STUDENT */}
      <MobileBottomSheet
        isOpen={Boolean(editingStudent)}
        onClose={() => setEditingStudent(null)}
        title={
          editingStudent
            ? `${editingStudent.firstNameTh} ${editingStudent.lastNameTh}`
            : ''
        }
        subtitle={editingStudent ? `${lang === 'th' ? 'รหัส' : 'ID'}: ${editingStudent.studentIdNumber}` : undefined}
      >
        {editingStudent && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-[var(--color-text-muted)] mb-1">
                  {orgTerms.group}
                </label>
                <input
                  type="text"
                  value={stuGrade}
                  onChange={(e) => setStuGrade(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-sm text-[var(--color-text-title)]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[var(--color-text-muted)] mb-1">
                  {orgTerms.groupSub}
                </label>
                <input
                  type="text"
                  value={stuRoom}
                  onChange={(e) => setStuRoom(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-sm text-[var(--color-text-title)]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[var(--color-text-muted)] mb-1">
                {lang === 'th' ? `สถานะ${orgTerms.member}` : `${orgTerms.member} Status`}
              </label>
              <select
                value={stuStatus}
                onChange={(e) => setStuStatus(e.target.value as Student['status'])}
                className="w-full min-h-[44px] px-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-sm text-[var(--color-text-title)]"
              >
                <option value="active">{lang === 'th' ? (isSchoolOrg ? 'กำลังศึกษา' : 'ปฏิบัติงาน / ใช้งานอยู่') : 'Active'}</option>
                <option value="leave">{lang === 'th' ? (isSchoolOrg ? 'พักการเรียน' : 'พักงาน / ลา') : 'On Leave'}</option>
                <option value="graduated">{lang === 'th' ? (isSchoolOrg ? 'สำเร็จการศึกษา' : 'จบหลักสูตร / ครบวาระ') : 'Completed'}</option>
                <option value="transferred">{lang === 'th' ? (isSchoolOrg ? 'ย้ายสถานศึกษา' : 'ย้ายสังกัด / พ้นสภาพ') : 'Transferred'}</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[var(--color-text-muted)] mb-1">
                {lang === 'th' ? `เบอร์โทร${orgTerms.guardian}` : `${orgTerms.guardian} Phone`}
              </label>
              <input
                type="tel"
                value={stuPhone}
                onChange={(e) => setStuPhone(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-sm text-[var(--color-text-title)] tabular-nums"
              />
            </div>

            <div className="pt-2 flex gap-2">
              <button
                type="button"
                onClick={() => setEditingStudent(null)}
                className="flex-1 min-h-[46px] rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-xs font-semibold text-[var(--color-text-body)] cursor-pointer"
              >
                {lang === 'th' ? 'ยกเลิก' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={handleSaveStudentQuick}
                className="flex-1 min-h-[46px] rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white text-xs font-bold cursor-pointer"
              >
                {lang === 'th' ? 'บันทึกการแก้ไข' : 'Save Changes'}
              </button>
            </div>
          </div>
        )}
      </MobileBottomSheet>

      {/* BOTTOM SHEET: QUICK SCHOOL EDIT */}
      <MobileBottomSheet
        isOpen={showSchoolEditSheet}
        onClose={() => setShowSchoolEditSheet(false)}
        title={lang === 'th' ? `แก้ไขข้อมูล${orgTerms.orgUnit}ด่วน` : `Quick Edit ${orgTerms.orgUnit}`}
        subtitle={activeSchool.nameTh}
      >
        <form onSubmit={handleSaveSchoolQuick} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-[var(--color-text-muted)] mb-1">
                {orgTerms.termYearLabel}
              </label>
              <input
                type="text"
                value={schoolYearInput}
                onChange={(e) => setSchoolYearInput(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-sm text-[var(--color-text-title)] tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[var(--color-text-muted)] mb-1">
                {orgTerms.termSemesterLabel}
              </label>
              <input
                type="text"
                value={schoolSemesterInput}
                onChange={(e) => setSchoolSemesterInput(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-sm text-[var(--color-text-title)]"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[var(--color-text-muted)] mb-1">
              {lang === 'th' ? `เบอร์โทรศัพท์${orgTerms.orgUnit}` : `${orgTerms.orgUnit} Phone`}
            </label>
            <input
              type="tel"
              value={schoolPhoneInput}
              onChange={(e) => setSchoolPhoneInput(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-sm text-[var(--color-text-title)] tabular-nums"
            />
          </div>

          <button
            type="submit"
            disabled={isSavingSchool}
            className="w-full min-h-[48px] rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] disabled:opacity-50 text-white text-sm font-bold cursor-pointer"
          >
            {isSavingSchool
              ? (lang === 'th' ? 'กำลังบันทึก...' : 'Saving...')
              : (lang === 'th' ? `บันทึกข้อมูล${orgTerms.orgUnit}` : `Save ${orgTerms.orgUnit} Settings`)}
          </button>
        </form>
      </MobileBottomSheet>
    </div>
  );
};

// ============================================================================
// 2. SUPER ADMIN MOBILE CONTROL CENTER (ภาพรวมระบบทั้งหมด + อนุมัติ/ระงับ/แพ็กเกจโรงเรียน)
// ============================================================================
interface MobileSuperAdminHubProps {
  schools: School[];
  activeSchool: School;
  lang: AppLanguage;
  initialTab?: 'overview' | 'approvals' | 'schools';
  coordinationUnreadCount?: number;
  onViewSchool?: (school: School) => void;
  onToggleSchoolStatus?: (schoolId: string, status: School['status']) => Promise<void>;
  onUpdateSchoolFeatureFlags?: (schoolId: string, flags: SchoolFeatureFlags) => void;
  onJumpToDesktopTab?: (tab: NavTab) => void;
}

export const MobileSuperAdminHub: React.FC<MobileSuperAdminHubProps> = ({
  schools,
  activeSchool,
  lang,
  initialTab = 'overview',
  coordinationUnreadCount = 0,
  onViewSchool,
  onToggleSchoolStatus,
  onUpdateSchoolFeatureFlags,
  onJumpToDesktopTab,
}) => {
  const [tab, setTab] = useState<'overview' | 'approvals' | 'schools'>(initialTab);
  const [schoolSearch, setSchoolSearch] = useState('');
  const [pendingRegs, setPendingRegs] = useState<PendingSchoolRegistration[]>([]);
  const [loadingRegs, setLoadingRegs] = useState(false);
  const [regError, setRegError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [selectedSchoolSheet, setSelectedSchoolSheet] = useState<School | null>(null);
  const [flagDraft, setFlagDraft] = useState<SchoolFeatureFlags | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const notify = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3200);
  };

  const loadPending = () => {
    setLoadingRegs(true);
    setRegError(null);
    listPendingSchoolRegistrations()
      .then((rows) => setPendingRegs(rows))
      .catch((err: unknown) => setRegError(err instanceof Error ? err.message : 'โหลดรายการไม่สำเร็จ'))
      .finally(() => setLoadingRegs(false));
  };

  useEffect(() => {
    loadPending();
  }, []);

  const metrics = useMemo(() => {
    const activeCount = schools.filter((s) => s.status === 'active').length;
    const suspendedCount = schools.filter((s) => s.status === 'suspended').length;
    const pendingCount = pendingRegs.length + schools.filter((s) => s.status === 'pending').length;
    return { activeCount, suspendedCount, pendingCount };
  }, [schools, pendingRegs]);

  const filteredSchools = useMemo(() => {
    const q = schoolSearch.trim().toLowerCase();
    if (!q) return schools;
    return schools.filter(
      (s) =>
        s.nameTh.toLowerCase().includes(q) ||
        s.nameEn.toLowerCase().includes(q) ||
        s.code.toLowerCase().includes(q) ||
        s.province.toLowerCase().includes(q)
    );
  }, [schools, schoolSearch]);

  const handleApprovePending = async (reg: PendingSchoolRegistration) => {
    setBusyId(reg.user_id);
    try {
      await approvePendingSchoolRegistration(reg.user_id);
      setPendingRegs((prev) => prev.filter((item) => item.user_id !== reg.user_id));
      const regTerms = getOrgTerms(reg.organization_type, lang);
      notify(`อนุมัติ${regTerms.orgUnit} ${reg.school_name_th} สำเร็จ`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'อนุมัติไม่สำเร็จ');
    } finally {
      setBusyId(null);
    }
  };

  const handleCancelPending = async (reg: PendingSchoolRegistration) => {
    setBusyId(reg.user_id);
    try {
      await cancelPendingSchoolRegistrationInSupabase(reg.user_id, reg.school_id);
      setPendingRegs((prev) => prev.filter((item) => item.user_id !== reg.user_id));
      notify(`ยกเลิกคำขอ ${reg.school_name_th} แล้ว`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'ยกเลิกไม่สำเร็จ');
    } finally {
      setBusyId(null);
    }
  };

  const openSchoolManageSheet = (school: School) => {
    setSelectedSchoolSheet(school);
    setFlagDraft(getSchoolFeatureFlags(school.id));
  };

  const handleApplyTier = async (tier: PackageLevelId) => {
    if (!selectedSchoolSheet) return;
    const nextFlags = buildFlagsFromLevel(tier);
    setFlagDraft(nextFlags);
    await saveSchoolFeatureFlagsToDb(selectedSchoolSheet.id, nextFlags);
    onUpdateSchoolFeatureFlags?.(selectedSchoolSheet.id, nextFlags);
    notify(`อัปเดตแพ็กเกจ ${selectedSchoolSheet.nameTh} เป็น ${getPackageLevelLabel(tier, lang)}`);
  };

  return (
    <div className="flex flex-col gap-3.5 py-1 animate-in fade-in duration-200">
      {toast && (
        <div
          role="status"
          className="px-3.5 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold flex items-center gap-2 shadow-sm"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Super Admin Header Card */}
      <div className="p-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[var(--color-primary-text)] shrink-0" />
              <h2 className="text-base font-bold text-[var(--color-text-title)] truncate">
                {lang === 'th' ? 'ภาพรวมระบบทั้งหมด' : 'Master Control Center'}
              </h2>
            </div>
            <p className="text-[11px] text-[var(--color-text-muted)] mt-0.5">
              {lang === 'th'
                ? `กำกับดูแล ${schools.length} องค์กร · รออนุมัติ ${metrics.pendingCount} รายการ`
                : `Managing ${schools.length} organizations · ${metrics.pendingCount} pending`}
            </p>
          </div>
          {onJumpToDesktopTab && (
            <button
              type="button"
              onClick={() => onJumpToDesktopTab('admin_superadmin_desk')}
              className="relative min-h-[44px] px-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-xs font-semibold text-[var(--color-primary-text)] flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <Mail className="w-4 h-4" />
              <span>{lang === 'th' ? 'ประสานงาน' : 'Desk'}</span>
              {coordinationUnreadCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-rose-600 text-white text-[10px] font-bold tabular-nums">
                  {coordinationUnreadCount}
                </span>
              )}
            </button>
          )}
        </div>

        {/* Sub-navigation */}
        <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)]">
          <button
            type="button"
            onClick={() => setTab('overview')}
            className={`min-h-[40px] px-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
              tab === 'overview'
                ? 'bg-[var(--color-card)] text-[var(--color-primary-text)] shadow-xs'
                : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-title)]'
            }`}
          >
            {lang === 'th' ? 'ภาพรวมระบบ' : 'Overview'}
          </button>
          <button
            type="button"
            onClick={() => setTab('approvals')}
            className={`min-h-[40px] px-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
              tab === 'approvals'
                ? 'bg-[var(--color-card)] text-[var(--color-primary-text)] shadow-xs'
                : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-title)]'
            }`}
          >
            {lang === 'th' ? `รออนุมัติ (${metrics.pendingCount})` : `Queue (${metrics.pendingCount})`}
          </button>
          <button
            type="button"
            onClick={() => setTab('schools')}
            className={`min-h-[40px] px-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
              tab === 'schools'
                ? 'bg-[var(--color-card)] text-[var(--color-primary-text)] shadow-xs'
                : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-title)]'
            }`}
          >
            {lang === 'th' ? `องค์กร (${schools.length})` : `Orgs (${schools.length})`}
          </button>
        </div>
      </div>

      {/* TAB 1: GLOBAL OVERVIEW */}
      {tab === 'overview' && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2.5">
            <div className="p-3.5 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)]">
              <p className="text-[11px] font-semibold text-[var(--color-text-muted)]">
                {lang === 'th' ? 'องค์กร / สถานศึกษาที่เปิดใช้' : 'Active Organizations'}
              </p>
              <p className="text-2xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400 mt-1">
                {metrics.activeCount}
              </p>
              <p className="text-[11px] text-[var(--color-text-muted)] mt-0.5 tabular-nums">
                {lang === 'th' ? `ระงับ ${metrics.suspendedCount} แห่ง` : `${metrics.suspendedCount} suspended`}
              </p>
            </div>
            <div className="p-3.5 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)]">
              <p className="text-[11px] font-semibold text-[var(--color-text-muted)]">
                {lang === 'th' ? 'คำขอสมัครใหม่' : 'Pending Approvals'}
              </p>
              <p className="text-2xl font-bold tabular-nums text-amber-700 dark:text-amber-400 mt-1">
                {metrics.pendingCount}
              </p>
              <button
                type="button"
                onClick={() => setTab('approvals')}
                className="text-[11px] font-semibold text-[var(--color-primary-text)] mt-0.5 cursor-pointer hover:underline"
              >
                {lang === 'th' ? 'เปิดคิวอนุมัติ →' : 'Review queue →'}
              </button>
            </div>
          </div>

          {/* Active School Focus Card */}
          {activeSchool.id && (
            <div className="p-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[11px] text-[var(--color-text-muted)]">
                    {lang === 'th'
                      ? `${getOrgTerms(activeSchool.organizationType, lang).orgUnit}ที่กำลังตรวจสอบ`
                      : 'Currently Inspecting'}
                  </p>
                  <p className="text-sm font-bold text-[var(--color-text-title)] truncate">
                    {activeSchool.nameTh}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openSchoolManageSheet(activeSchool)}
                  className="min-h-[44px] px-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-xs font-semibold text-[var(--color-primary-text)] cursor-pointer shrink-0"
                >
                  {lang === 'th' ? 'จัดการสิทธิ์/สถานะ' : 'Manage'}
                </button>
              </div>
            </div>
          )}

          {/* Jump to Full Desktop Console */}
          {onJumpToDesktopTab && (
            <div className="p-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] space-y-2">
              <h3 className="text-xs font-bold text-[var(--color-text-title)] flex items-center gap-1.5">
                <Laptop className="w-4 h-4 text-[var(--color-primary-text)]" />
                <span>{lang === 'th' ? 'เครื่องมือ Super Admin แบบเต็มจอ' : 'Full Desktop Admin Tools'}</span>
              </h3>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onJumpToDesktopTab('super_admin_console')}
                  className="min-h-[46px] px-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] hover:bg-[var(--color-primary-light)] text-xs font-semibold text-[var(--color-text-title)] flex items-center justify-between cursor-pointer"
                >
                  <span>{lang === 'th' ? 'ศูนย์ควบคุมแม่ข่าย' : 'Master Console'}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[var(--color-text-muted)]" />
                </button>
                <button
                  type="button"
                  onClick={() => onJumpToDesktopTab('admin_superadmin_desk')}
                  className="min-h-[46px] px-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] hover:bg-[var(--color-primary-light)] text-xs font-semibold text-[var(--color-text-title)] flex items-center justify-between cursor-pointer"
                >
                  <span>{lang === 'th' ? 'แชตประสานงาน' : 'Urgent Desk'}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[var(--color-text-muted)]" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: PENDING APPROVALS QUEUE */}
      {tab === 'approvals' && (
        <div className="p-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-[var(--color-text-title)]">
              {lang === 'th' ? 'คำขอเปิดใช้งานองค์กรใหม่' : 'Pending Organization Registrations'}
            </h3>
            <button
              type="button"
              onClick={loadPending}
              className="min-h-[40px] px-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-xs font-semibold text-[var(--color-text-body)] flex items-center gap-1 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingRegs ? 'animate-spin' : ''}`} />
              <span>{lang === 'th' ? 'รีเฟรช' : 'Refresh'}</span>
            </button>
          </div>

          {regError && (
            <p className="text-xs text-rose-600 dark:text-rose-400">{regError}</p>
          )}

          {pendingRegs.length === 0 ? (
            <p className="text-xs text-[var(--color-text-muted)] py-6 text-center">
              {loadingRegs
                ? (lang === 'th' ? 'กำลังโหลดรายการ...' : 'Loading...')
                : (lang === 'th' ? 'ไม่มีคำขอสมัครองค์กรรออนุมัติ' : 'No pending registrations.')}
            </p>
          ) : (
            <div className="space-y-2.5">
              {pendingRegs.map((reg) => (
                <div
                  key={reg.user_id}
                  className="p-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] space-y-2"
                >
                  <div>
                    <p className="text-xs font-bold text-[var(--color-text-title)]">{reg.school_name_th}</p>
                    <p className="text-[11px] text-[var(--color-text-muted)] mt-0.5">
                      {reg.full_name_th} · {reg.email} · {reg.province}
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={busyId === reg.user_id}
                      onClick={() => void handleApprovePending(reg)}
                      className="min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Check className="w-4 h-4" />
                      <span>{lang === 'th' ? 'อนุมัติเปิดระบบ' : 'Approve'}</span>
                    </button>
                    <button
                      type="button"
                      disabled={busyId === reg.user_id}
                      onClick={() => void handleCancelPending(reg)}
                      className="min-h-[44px] rounded-xl border border-rose-300 dark:border-rose-700 bg-rose-50 dark:bg-rose-950/60 disabled:opacity-50 text-rose-700 dark:text-rose-200 text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                      <span>{lang === 'th' ? 'ยกเลิกคำขอ' : 'Cancel'}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: ALL SCHOOLS DIRECTORY & QUICK CONTROLS */}
      {tab === 'schools' && (
        <div className="p-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[var(--color-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={schoolSearch}
              onChange={(e) => setSchoolSearch(e.target.value)}
              placeholder={lang === 'th' ? 'ค้นหาชื่อองค์กร รหัส หรือจังหวัด...' : 'Search organization, code, province...'}
              className="w-full min-h-[44px] pl-9 pr-8 rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-xs text-[var(--color-text-title)]"
            />
            {schoolSearch && (
              <button
                type="button"
                onClick={() => setSchoolSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[var(--color-text-muted)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="divide-y divide-[var(--color-border)]">
            {filteredSchools.map((sch) => (
              <button
                key={sch.id}
                type="button"
                onClick={() => openSchoolManageSheet(sch)}
                className="w-full min-h-[60px] py-2.5 px-1 flex items-center justify-between gap-3 text-left hover:bg-[var(--color-card-subtle)] rounded-xl transition cursor-pointer"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-[var(--color-text-title)] truncate">
                    {sch.nameTh}
                  </p>
                  <p className="text-[11px] text-[var(--color-text-muted)] mt-0.5 tabular-nums truncate">
                    {sch.code} · {sch.province} ·{' '}
                    <span
                      className={
                        sch.status === 'active'
                          ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                          : 'text-rose-700 dark:text-rose-400 font-semibold'
                      }
                    >
                      {sch.status === 'active'
                        ? (lang === 'th' ? 'เปิดใช้งาน' : 'Active')
                        : sch.status === 'suspended'
                        ? (lang === 'th' ? 'ระงับชั่วคราว' : 'Suspended')
                        : sch.status}
                    </span>
                  </p>
                </div>
                <ChevronRight className="w-4 h-4 text-[var(--color-text-muted)] shrink-0" />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* BOTTOM SHEET: MANAGE SCHOOL (STATUS, TIER, ENTER SCHOOL) */}
      <MobileBottomSheet
        isOpen={Boolean(selectedSchoolSheet)}
        onClose={() => setSelectedSchoolSheet(null)}
        title={selectedSchoolSheet?.nameTh || ''}
        subtitle={
          selectedSchoolSheet
            ? `${selectedSchoolSheet.code} · ${selectedSchoolSheet.province}`
            : undefined
        }
      >
        {selectedSchoolSheet && (
          <div className="space-y-4">
            {/* Enter School */}
            {onViewSchool && (
              <button
                type="button"
                onClick={() => {
                  onViewSchool(selectedSchoolSheet);
                  setSelectedSchoolSheet(null);
                  const sheetOrgTerms = getOrgTerms(selectedSchoolSheet.organizationType, lang);
                  notify(`สลับเข้าดู${sheetOrgTerms.orgUnit} ${selectedSchoolSheet.nameTh}`);
                }}
                className="w-full min-h-[48px] rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                <Building2 className="w-4 h-4" />
                <span>
                  {lang === 'th'
                    ? `เข้าตรวจสอบข้อมูล${getOrgTerms(selectedSchoolSheet.organizationType, lang).orgUnit}นี้`
                    : `Inspect ${getOrgTerms(selectedSchoolSheet.organizationType, lang).orgUnit}`}
                </span>
              </button>
            )}

            {/* Toggle Status */}
            {onToggleSchoolStatus && selectedSchoolSheet.status !== 'pending' && (
              <div className="p-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-[var(--color-text-title)]">
                    {lang === 'th' ? 'สถานะการใช้งานระบบ' : 'System Access Status'}
                  </p>
                  <p className="text-[11px] text-[var(--color-text-muted)]">
                    {selectedSchoolSheet.status === 'active'
                      ? (lang === 'th' ? 'กำลังเปิดใช้งานปกติ' : 'Currently Active')
                      : (lang === 'th' ? 'ถูกระงับการใช้งานชั่วคราว' : 'Currently Suspended')}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    const nextStatus = selectedSchoolSheet.status === 'active' ? 'suspended' : 'active';
                    try {
                      await onToggleSchoolStatus(selectedSchoolSheet.id, nextStatus);
                      setSelectedSchoolSheet({ ...selectedSchoolSheet, status: nextStatus });
                      notify(
                        nextStatus === 'active'
                          ? `เปิดใช้งาน ${selectedSchoolSheet.nameTh} แล้ว`
                          : `ระงับ ${selectedSchoolSheet.nameTh} ชั่วคราวแล้ว`
                      );
                    } catch (err) {
                      notify(err instanceof Error ? err.message : 'เปลี่ยนสถานะไม่สำเร็จ');
                    }
                  }}
                  className={`min-h-[44px] px-3.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                    selectedSchoolSheet.status === 'active'
                      ? 'border border-rose-300 dark:border-rose-700 bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-200'
                      : 'bg-emerald-600 text-white'
                  }`}
                >
                  {selectedSchoolSheet.status === 'active' ? (
                    <>
                      <Lock className="w-4 h-4" />
                      <span>{lang === 'th' ? 'ระงับชั่วคราว' : 'Suspend'}</span>
                    </>
                  ) : (
                    <>
                      <Unlock className="w-4 h-4" />
                      <span>{lang === 'th' ? 'เปิดใช้งาน' : 'Activate'}</span>
                    </>
                  )}
                </button>
              </div>
            )}

            {/* Leveled Packages */}
            {flagDraft && (
              <div className="space-y-2">
                <p className="text-xs font-bold text-[var(--color-text-title)]">
                  {lang === 'th'
                    ? `ระดับแพ็กเกจโมดูล${getOrgTerms(selectedSchoolSheet.organizationType, lang).orgUnit} (Level 1–4)`
                    : `${getOrgTerms(selectedSchoolSheet.organizationType, lang).orgUnit} Package Level (1–4)`}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {(['level_1', 'level_2', 'level_3', 'level_4'] as PackageLevelId[]).map((tier) => (
                    <button
                      key={tier}
                      type="button"
                      onClick={() => void handleApplyTier(tier)}
                      className={`min-h-[44px] px-2.5 rounded-xl border text-xs font-bold cursor-pointer transition text-left ${
                        normalizeSchoolTier(flagDraft.tier) === tier
                          ? 'border-[var(--color-primary)] bg-[var(--color-primary-light)] text-[var(--color-primary-text)]'
                          : 'border-[var(--color-border)] bg-[var(--color-card-subtle)] text-[var(--color-text-body)]'
                      }`}
                    >
                      {getPackageLevelLabel(tier, lang)}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </MobileBottomSheet>
    </div>
  );
};
