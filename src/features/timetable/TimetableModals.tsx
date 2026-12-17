import React from 'react';
import {
  AlertTriangle,
  Calendar,
  Clock,
  LogIn,
  LogOut,
  Plus,
  Printer,
  Search,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import {
  AppLanguage,
  Assignment,
  AttendanceRecord,
  AuthUser,
  Course,
  DayOfWeek,
  LeaveRequest,
  PeriodAttendanceRecord,
  SchoolPeriodTime,
  Student,
  Teacher,
  TimetableDayOverride,
  TimetableSlot,
} from '../../types';
import { addCalendarDays, BangkokClockSnapshot, getTimetableSlotActivityStatus } from '../../lib/timetableCalendar';
import { formatSemesterLabel } from '../../lib/schoolSettings';
import { shouldShowCourseCredits } from '../../lib/moeGrading';
import { formatSlotTeachersDisplay, getSlotTeachers, normalizeTeacherName } from '../../lib/timetableTeachers';
import { normalizeTimetableRoomKey } from '../../lib/timetableRoomMatch';
import { getTimetableSlotCardStyle } from '../../lib/timetableColors';
import { CourseTeacherOption } from '../../lib/courseTeacherFilter';
import { GoogleCalendarSyncModal } from '../../components/GoogleCalendarSyncModal';
import { TimetableImportExportModal } from '../../components/modals/TimetableImportExportModal';
import { ConfirmActionModal } from '../../components/modals/ConfirmActionModal';
import { TimetablePeriodAttendanceModal } from '../../components/modals/TimetablePeriodAttendanceModal';
import { BaseModal } from '../../components/common/BaseModal';
import {
  ALL_CLASSROOMS,
  DAYS,
  formatTimeMinutes,
  MAX_LESSON_PERIODS,
  PendingSlotConfirmState,
  TimetableConflict,
  TimetableScheduleFilters,
  UNASSIGNED_GRADE_LEVEL,
} from './types';
import { TimetableColorPicker } from './TimetableColorPicker';
import { useOrgTerminology } from '../../hooks/useOrgTerminology';

interface TimetableModalsProps {
  schoolId: string;
  schoolName: string;
  lang: AppLanguage;
  isAdmin: boolean;
  isPersonalViewer: boolean;
  canManageTimetable: boolean;
  canEditTimetableSlots: boolean;
  isViewingCurrentTerm: boolean;
  canOpenPeriodRoster: boolean;
  canUsePeriodCheckin: boolean;
  showPrimaryCourseCredits: boolean;
  currentUser: AuthUser | null;
  todayBangkokDate: string;
  timetableDayOverrides: TimetableDayOverride[];
  bangkokClock: BangkokClockSnapshot;
  courses: Course[];
  assignments: Assignment[];
  teachers: Teacher[];
  students: Student[];
  attendance: AttendanceRecord[];
  periodAttendance: PeriodAttendanceRecord[];
  leaveRequests: LeaveRequest[];
  schoolPeriods: SchoolPeriodTime[];
  lessonPeriods: SchoolPeriodTime[];
  slots: TimetableSlot[];
  allTimetableSlots: TimetableSlot[];
  activeSlots: TimetableSlot[];
  uniqueClassRooms: string[];
  selectedClassRoom: string;
  teacherNames: string[];
  gradeLevels: string[];
  gradeRooms: Map<string, Set<string>>;
  scheduledTeacherNames: string[];
  viewAcademicYear: string;
  viewSemester: string;
  calendarWeekStart: string;
  activeScheduleFilters: TimetableScheduleFilters | null;
  setActiveScheduleFilters: (filters: TimetableScheduleFilters | null) => void;
  selectedConflictSlotId: string | null;
  setSelectedConflictSlotId: (slotId: string | null) => void;
  selectedSlotConflicts: TimetableConflict[];
  openConflictSlot: (slot: TimetableSlot) => void;
  showPeriodSettings: boolean;
  setShowPeriodSettings: (show: boolean) => void;
  periodDraft: SchoolPeriodTime[];
  setPeriodDraft: React.Dispatch<React.SetStateAction<SchoolPeriodTime[]>>;
  periodSettingsError: string | null;
  isSavingPeriods: boolean;
  handleSavePeriodSettings: (e: React.FormEvent) => Promise<void>;
  handleAddBreakPeriod: () => void;
  handleAddPeriod: () => void;
  handleRemovePeriod: (periodNumber: number) => void;
  selectedSlotForDetail: TimetableSlot | null;
  closeSlotDetails: () => void;
  isEditingSelectedSlot: boolean;
  setIsEditingSelectedSlot: (editing: boolean) => void;
  editSlotDraft: TimetableSlot | null;
  setEditSlotDraft: React.Dispatch<React.SetStateAction<TimetableSlot | null>>;
  editSlotPeriodOptions: number[];
  editSlotClassRoomOptions: string[];
  editSlotTeacherOptions: string[];
  editSlotConflicts: Array<{
    slot: TimetableSlot;
    details: { reasons: string[]; overlapStart: number | null; overlapEnd: number | null };
  }>;
  handleSaveEditedSlot: (event: React.FormEvent<HTMLFormElement>) => Promise<void>;
  slotActionError: string | null;
  setSlotActionError: (err: string | null) => void;
  isSavingSlot: boolean;
  onDeleteSlot: (id: string) => Promise<void>;
  getPeriodTime: (periodNumber: number) => SchoolPeriodTime | undefined;
  getSlotCheckStatusForDate: (slot: TimetableSlot, dateStr: string) => {
    resolvedCourseId: string;
    hasCheckIn: boolean;
    hasCheckOut: boolean;
  };
  triggerSlotCheckin: (slot: TimetableSlot, dateStr: string, checkType: 'check_in' | 'check_out') => void;
  setPeriodRosterTarget: (target: { slot: TimetableSlot; date: string } | null) => void;
  showAddModal: boolean;
  setShowAddModal: (show: boolean) => void;
  handleCreateSlot: (e: React.FormEvent) => Promise<void>;
  prospectiveConflict: TimetableSlot | null;
  prospectiveConflictDetails: { reasons: string[] } | null;
  courseSearchInput: string;
  setCourseSearchInput: (val: string) => void;
  courseCatalogTeacherOptions: CourseTeacherOption[];
  catalogTeacherFilter: string;
  setCatalogTeacherFilter: (val: string) => void;
  selectedCourseId: string;
  handleSelectCourse: (courseId: string) => void;
  filteredCourseCatalog: Course[];
  selectedCatalogCourse?: Course;
  newDay: DayOfWeek;
  setNewDay: (day: DayOfWeek) => void;
  newPeriod: number;
  setNewPeriod: (period: number) => void;
  newCourseCode: string;
  setNewCourseCode: (code: string) => void;
  newTitleTh: string;
  setNewTitleTh: (title: string) => void;
  newTeacher: string;
  setNewTeacher: (teacher: string) => void;
  newCoTeacher: string;
  setNewCoTeacher: (coTeacher: string) => void;
  newRoom: string;
  setNewRoom: (room: string) => void;
  newClassRoom: string;
  setNewClassRoom: (classRoom: string) => void;
  newColor: TimetableSlot['colorTag'];
  setNewColor: (color: TimetableSlot['colorTag']) => void;
  showGoogleCalendarModal: boolean;
  setShowGoogleCalendarModal: (show: boolean) => void;
  showImportExportModal: boolean;
  setShowImportExportModal: (show: boolean) => void;
  onImportSlots?: (slots: TimetableSlot[]) => Promise<void> | void;
  onAddSlot: (slot: TimetableSlot) => Promise<void>;
  showScheduleSettingsModal: boolean;
  setShowScheduleSettingsModal: (show: boolean) => void;
  scheduleFilterDraft: TimetableScheduleFilters;
  setScheduleFilterDraft: React.Dispatch<React.SetStateAction<TimetableScheduleFilters>>;
  filterSlotsByScheduleSettings: (filters: TimetableScheduleFilters) => TimetableSlot[];
  showPeriodEditor: boolean;
  setShowPeriodEditor: (show: boolean) => void;
  onUpdateAcademicPeriod?: (
    academicYear: string,
    currentSemester: string,
    semesterOptions?: string[]
  ) => Promise<void>;
  draftAcademicYear: string;
  setDraftAcademicYear: (year: string) => void;
  draftSemester: string;
  setDraftSemester: (semester: string) => void;
  draftSemesterOptions: string[];
  setDraftSemesterOptions: React.Dispatch<React.SetStateAction<string[]>>;
  newSemesterOptionInput: string;
  setNewSemesterOptionInput: (val: string) => void;
  isSavingAcademicPeriod: boolean;
  setIsSavingAcademicPeriod: (saving: boolean) => void;
  setAcademicPeriodNotice: (notice: string | null) => void;
  pendingSlotConfirm: PendingSlotConfirmState | null;
  setPendingSlotConfirm: (confirm: PendingSlotConfirmState | null) => void;
  isConfirmingSlotAction: boolean;
  setIsConfirmingSlotAction: (confirming: boolean) => void;
  periodRosterTarget: { slot: TimetableSlot; date: string } | null;
  onRecordPeriodAttendance?: (records: PeriodAttendanceRecord[]) => void;
}

export const TimetableModals: React.FC<TimetableModalsProps> = ({
  schoolId,
  schoolName,
  lang,
  isAdmin,
  isPersonalViewer,
  canManageTimetable,
  canEditTimetableSlots,
  isViewingCurrentTerm,
  canOpenPeriodRoster,
  canUsePeriodCheckin,
  showPrimaryCourseCredits,
  currentUser,
  todayBangkokDate,
  timetableDayOverrides,
  bangkokClock,
  courses,
  assignments,
  teachers,
  students,
  attendance,
  periodAttendance,
  leaveRequests,
  schoolPeriods,
  lessonPeriods,
  slots,
  allTimetableSlots,
  activeSlots,
  uniqueClassRooms,
  selectedClassRoom,
  teacherNames,
  gradeLevels,
  gradeRooms,
  scheduledTeacherNames,
  viewAcademicYear,
  viewSemester,
  calendarWeekStart,
  activeScheduleFilters,
  setActiveScheduleFilters,
  selectedConflictSlotId,
  setSelectedConflictSlotId,
  selectedSlotConflicts,
  openConflictSlot,
  showPeriodSettings,
  setShowPeriodSettings,
  periodDraft,
  setPeriodDraft,
  periodSettingsError,
  isSavingPeriods,
  handleSavePeriodSettings,
  handleAddBreakPeriod,
  handleAddPeriod,
  handleRemovePeriod,
  selectedSlotForDetail,
  closeSlotDetails,
  isEditingSelectedSlot,
  setIsEditingSelectedSlot,
  editSlotDraft,
  setEditSlotDraft,
  editSlotPeriodOptions,
  editSlotClassRoomOptions,
  editSlotTeacherOptions,
  editSlotConflicts,
  handleSaveEditedSlot,
  slotActionError,
  setSlotActionError,
  isSavingSlot,
  onDeleteSlot,
  getPeriodTime,
  getSlotCheckStatusForDate,
  triggerSlotCheckin,
  setPeriodRosterTarget,
  showAddModal,
  setShowAddModal,
  handleCreateSlot,
  prospectiveConflict,
  prospectiveConflictDetails,
  courseSearchInput,
  setCourseSearchInput,
  courseCatalogTeacherOptions,
  catalogTeacherFilter,
  setCatalogTeacherFilter,
  selectedCourseId,
  handleSelectCourse,
  filteredCourseCatalog,
  selectedCatalogCourse,
  newDay,
  setNewDay,
  newPeriod,
  setNewPeriod,
  newCourseCode,
  setNewCourseCode,
  newTitleTh,
  setNewTitleTh,
  newTeacher,
  setNewTeacher,
  newCoTeacher,
  setNewCoTeacher,
  newRoom,
  setNewRoom,
  newClassRoom,
  setNewClassRoom,
  newColor,
  setNewColor,
  showGoogleCalendarModal,
  setShowGoogleCalendarModal,
  showImportExportModal,
  setShowImportExportModal,
  onImportSlots,
  onAddSlot,
  showScheduleSettingsModal,
  setShowScheduleSettingsModal,
  scheduleFilterDraft,
  setScheduleFilterDraft,
  filterSlotsByScheduleSettings,
  showPeriodEditor,
  setShowPeriodEditor,
  onUpdateAcademicPeriod,
  draftAcademicYear,
  setDraftAcademicYear,
  draftSemester,
  setDraftSemester,
  draftSemesterOptions,
  setDraftSemesterOptions,
  newSemesterOptionInput,
  setNewSemesterOptionInput,
  isSavingAcademicPeriod,
  setIsSavingAcademicPeriod,
  setAcademicPeriodNotice,
  pendingSlotConfirm,
  setPendingSlotConfirm,
  isConfirmingSlotAction,
  setIsConfirmingSlotAction,
  periodRosterTarget,
  onRecordPeriodAttendance,
}) => {
  const { isSchool, terms } = useOrgTerminology(lang);
  return (
    <>
      {!isPersonalViewer && selectedConflictSlotId && selectedSlotConflicts.length > 0 && (
        <div
          role="dialog"
          aria-modal="false"
          aria-label={`รายละเอียดข้อขัดแย้ง${terms.operationsTitle}`}
          className="fixed bottom-20 left-3 z-[100] w-[min(28rem,calc(100vw-1.5rem))] overflow-hidden rounded-xl border border-amber-300 bg-[var(--color-card)] text-[var(--color-text-body)] shadow-2xl dark:border-amber-700 sm:left-5 md:bottom-5"
        >
          <div className="flex items-center gap-2 border-b border-amber-200 bg-amber-50 px-3 py-2 dark:border-amber-800 dark:bg-amber-950/60">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700 dark:text-amber-300" />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-amber-950 dark:text-amber-100">
                ข้อขัดแย้งของ{terms.periodUnit}นี้ · {selectedSlotConflicts.length} คู่
              </p>
              <p className="text-[10px] text-amber-800 dark:text-amber-200">
                กดรายการเพื่อเปิดรายละเอียด{terms.periodUnit}ที่เกี่ยวข้อง
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedConflictSlotId(null)}
              aria-label="ปิดรายละเอียดข้อขัดแย้ง"
              className="rounded-md p-1 text-amber-800 hover:bg-amber-100 dark:text-amber-200 dark:hover:bg-amber-900"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="max-h-[55vh] space-y-2 overflow-y-auto p-2.5">
            {selectedSlotConflicts.map(({ key, slotA, slotB, reasons, overlapStart, overlapEnd }) => {
              const dayLabel = DAYS.find((day) => day.key === slotA.dayOfWeek)?.th || slotA.dayOfWeek;
              const periodLabel = slotA.periodNumber === slotB.periodNumber
                ? `${terms.periodUnit} ${slotA.periodNumber}`
                : `${terms.periodUnit} ${slotA.periodNumber} และ ${slotB.periodNumber}`;
              const overlapLabel = overlapStart !== null && overlapEnd !== null
                ? `${formatTimeMinutes(overlapStart)}–${formatTimeMinutes(overlapEnd)}`
                : 'เวลาเดียวกัน';
              return (
                <section key={key} className="rounded-lg border border-amber-200 p-2 dark:border-amber-800">
                  <p className="mb-1 text-[10px] font-semibold">
                    {dayLabel} · {periodLabel} · {overlapLabel}
                  </p>
                  <p className="mb-2 text-[10px] text-amber-800 dark:text-amber-200">
                    ชนกัน: {reasons.join(' · ')}
                  </p>
                  <div className="grid gap-1.5 sm:grid-cols-2">
                    {[slotA, slotB].map((slot) => (
                      <button
                        key={slot.id}
                        type="button"
                        onClick={() => {
                          setSelectedConflictSlotId(null);
                          openConflictSlot(slot);
                        }}
                        className="flex min-w-0 flex-col items-start rounded-md border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-2 py-1.5 text-left text-[10px] hover:border-amber-400"
                      >
                        <span className="w-full truncate font-bold">
                          {slot.courseCode} · {slot.courseTitleTh}
                        </span>
                        <span>{isSchool ? 'ห้อง' : terms.group} {slot.classRoom || 'ไม่ระบุ'} · {isSchool ? 'ครู' : terms.leader} {formatSlotTeachersDisplay(slot)}</span>
                      </button>
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        </div>
      )}

      <BaseModal
        isOpen={Boolean(isAdmin && showPeriodSettings)}
        onClose={() => { if (!isSavingPeriods) setShowPeriodSettings(false); }}
        closeDisabled={isSavingPeriods}
        title={isSchool ? 'ตั้งเวลาเรียนมาตรฐานของโรงเรียน' : `ตั้งเวลา${terms.periodUnit}มาตรฐานของ${terms.orgUnit}`}
        subtitle={`เฉพาะผู้ดูแลระบบ${terms.orgUnit}เท่านั้นที่กำหนดได้ มีผลกับ${terms.operationsTitle}และการเช็คชื่อราย${terms.periodUnit}`}
        icon={<Clock className="w-5 h-5 text-[var(--color-primary-text)]" />}
        maxWidthClass="max-w-xl"
        bodyClassName="flex-1 min-h-0 overflow-y-auto p-4"
        footer={
          <>
            <button
              type="button"
              onClick={() => setShowPeriodSettings(false)}
              disabled={isSavingPeriods}
              className="rounded-xl border border-[var(--color-border)] px-4 py-2 text-xs font-semibold hover:bg-[var(--color-card-subtle)] disabled:opacity-50"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              form="timetable-period-settings-form"
              disabled={isSavingPeriods}
              className="rounded-xl bg-[var(--color-primary)] px-4 py-2 text-xs font-bold text-white hover:opacity-90 disabled:opacity-50"
            >
              {isSavingPeriods ? 'กำลังบันทึก...' : isSchool ? 'บันทึกเวลาเรียน' : 'บันทึกเวลา'}
            </button>
          </>
        }
      >
        <form id="timetable-period-settings-form" onSubmit={handleSavePeriodSettings} className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] text-[var(--color-text-muted)]">
              เพิ่ม/ลบและเปลี่ยนชื่อได้ทั้ง{terms.periodUnit} (สูงสุด {MAX_LESSON_PERIODS} {terms.periodUnit}) และช่วงพัก
            </p>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleAddBreakPeriod}
                disabled={isSavingPeriods}
                className="shrink-0 inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 dark:bg-amber-950/40 dark:border-amber-700 px-2.5 py-1.5 text-[11px] font-bold text-amber-800 dark:text-amber-200 disabled:opacity-50 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                เพิ่มช่วงพัก
              </button>
              <button
                type="button"
                onClick={handleAddPeriod}
                disabled={isSavingPeriods || periodDraft.filter((p) => !p.isBreak).length >= MAX_LESSON_PERIODS}
                className="shrink-0 inline-flex items-center gap-1 rounded-lg bg-[var(--color-primary)] px-2.5 py-1.5 text-[11px] font-bold text-white disabled:opacity-50 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                เพิ่ม{terms.periodUnit}
              </button>
            </div>
          </div>
          {periodDraft.slice().sort(
            (a, b) => a.startTime.localeCompare(b.startTime)
          ).map((period) => (
            <div key={period.periodNumber} className={`grid grid-cols-[minmax(110px,1.2fr)_1fr_1fr_auto] items-center gap-2 rounded-xl border p-2.5 ${period.isBreak ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800' : 'bg-[var(--color-card-subtle)] border-[var(--color-border)]'}`}>
              <label className="text-[10px] text-[var(--color-text-muted)]">
                {period.isBreak ? 'ชื่อช่วงพัก' : `ชื่อ${terms.periodUnit} (${period.periodNumber})`}
                <input
                  type="text"
                  value={period.labelTh ?? (period.isBreak ? 'พักกลางวัน' : `${terms.periodUnit} ${period.periodNumber}`)}
                  onChange={(event) => setPeriodDraft((prev) => prev.map((item) => item.periodNumber === period.periodNumber ? { ...item, labelTh: event.target.value } : item))}
                  className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] px-2 py-1.5 text-xs font-bold text-[var(--color-text-title)]"
                />
              </label>
              <label className="text-[10px] text-[var(--color-text-muted)]">
                เริ่ม
                <input
                  type="time"
                  required
                  value={period.startTime}
                  onChange={(event) => setPeriodDraft((prev) => prev.map((item) => item.periodNumber === period.periodNumber ? { ...item, startTime: event.target.value } : item))}
                  className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] p-2 text-xs text-[var(--color-text-title)]"
                />
              </label>
              <label className="text-[10px] text-[var(--color-text-muted)]">
                เลิก
                <input
                  type="time"
                  required
                  value={period.endTime}
                  onChange={(event) => setPeriodDraft((prev) => prev.map((item) => item.periodNumber === period.periodNumber ? { ...item, endTime: event.target.value } : item))}
                  className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] p-2 text-xs text-[var(--color-text-title)]"
                />
              </label>
              <button
                type="button"
                onClick={() => handleRemovePeriod(period.periodNumber)}
                disabled={isSavingPeriods}
                aria-label={`ลบ ${period.labelTh || `${terms.periodUnit}ที่ ${period.periodNumber}`}`}
                className="rounded-lg p-2 mt-4 text-rose-600 hover:bg-rose-100 disabled:opacity-50 cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
          {periodSettingsError && (
            <p role="alert" className="rounded-xl border border-rose-300 bg-rose-50 p-2.5 text-xs text-rose-800 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200">
              {periodSettingsError}
            </p>
          )}
        </form>
      </BaseModal>

      {/* Detail Popover Modal for Clicked Slot */}
      <BaseModal
        isOpen={Boolean(selectedSlotForDetail)}
        onClose={closeSlotDetails}
        title={selectedSlotForDetail ? `${selectedSlotForDetail.courseCode} · ${selectedSlotForDetail.courseTitleTh}` : ''}
        subtitle={
          selectedSlotForDetail
            ? `${terms.periodUnit}ที่ ${selectedSlotForDetail.periodNumber} (${getPeriodTime(selectedSlotForDetail.periodNumber)?.startTime || selectedSlotForDetail.startTime} - ${getPeriodTime(selectedSlotForDetail.periodNumber)?.endTime || selectedSlotForDetail.endTime})`
            : undefined
        }
        icon={<Clock className="w-4 h-4 text-[var(--color-primary-text)]" />}
        maxWidthClass="max-w-md"
        showMobileHandle
        bodyClassName="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-2 text-xs"
        footerClassName="justify-between"
        footer={
          selectedSlotForDetail ? (
            isEditingSelectedSlot ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setIsEditingSelectedSlot(false);
                    setEditSlotDraft(null);
                    setSlotActionError(null);
                  }}
                  disabled={isSavingSlot}
                  className="rounded-lg border border-[var(--color-border)] px-3 py-1.5 text-xs font-semibold text-[var(--color-text-title)] hover:bg-[var(--color-card-subtle)] disabled:opacity-50"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  form="edit-timetable-slot-form"
                  disabled={isSavingSlot}
                  className="ml-auto rounded-lg bg-[var(--color-primary)] px-4 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
                >
                  {isSavingSlot ? 'กำลังบันทึก…' : 'บันทึกการแก้ไข'}
                </button>
              </>
            ) : (
              <>
                {canOpenPeriodRoster && (
                  <div className="w-full pb-2 mb-1 border-b border-[var(--color-border)]">
                    <button
                      type="button"
                      onClick={() => {
                        const target = selectedSlotForDetail;
                        closeSlotDetails();
                        setPeriodRosterTarget({ slot: target, date: todayBangkokDate });
                      }}
                      className="w-full min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 px-3 py-2 text-xs font-bold text-white cursor-pointer transition"
                    >
                      <UserCheck className="w-4 h-4" />
                      <span>ดูรายชื่อ{terms.member} &amp; เช็กชื่อ{terms.periodUnit}นี้ทันที</span>
                    </button>
                  </div>
                )}
                {canUsePeriodCheckin && (() => {
                  const detailActivity = getTimetableSlotActivityStatus({
                    slot: selectedSlotForDetail,
                    schoolPeriods,
                    now: bangkokClock,
                    schoolId,
                    dayOverride: timetableDayOverrides.find((override) => override.date === todayBangkokDate),
                  });
                  if (!detailActivity.isActive && (!detailActivity.isTodayWeekday || detailActivity.isHolidayOff)) {
                    return null;
                  }
                  return (
                    <div className="w-full flex flex-wrap items-center gap-2 pb-2 mb-1 border-b border-[var(--color-border)]">
                      <button
                        type="button"
                        onClick={() => {
                          const target = selectedSlotForDetail;
                          closeSlotDetails();
                          triggerSlotCheckin(target, todayBangkokDate, 'check_in');
                        }}
                        className={`flex-1 min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold text-white cursor-pointer ${
                          detailActivity.isActive
                            ? 'bg-rose-600 hover:bg-rose-700'
                            : 'bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)]'
                        }`}
                      >
                        <LogIn className="w-4 h-4" />
                        <span>
                          {getSlotCheckStatusForDate(selectedSlotForDetail, todayBangkokDate).hasCheckIn
                            ? `เช็คอินเข้า${terms.periodUnit} (บันทึกแล้ว)`
                            : detailActivity.isActive
                              ? `เช็คอินเข้า${terms.periodUnit}ตอนนี้`
                              : `เช็คอินเข้า${terms.periodUnit}`}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const target = selectedSlotForDetail;
                          closeSlotDetails();
                          triggerSlotCheckin(target, todayBangkokDate, 'check_out');
                        }}
                        className="flex-1 min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-800 hover:bg-slate-900 px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>
                          {getSlotCheckStatusForDate(selectedSlotForDetail, todayBangkokDate).hasCheckOut
                            ? `เช็คเอาท์${terms.periodUnit} (บันทึกแล้ว)`
                            : `เช็คเอาท์ออก${terms.periodUnit}`}
                        </span>
                      </button>
                    </div>
                  );
                })()}
                {canEditTimetableSlots && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditSlotDraft({ ...selectedSlotForDetail });
                      setIsEditingSelectedSlot(true);
                      setSlotActionError(null);
                    }}
                    className="rounded-lg border border-[var(--color-primary)] px-3 py-1.5 text-xs font-semibold text-[var(--color-primary-text)] hover:bg-[var(--color-card-subtle)]"
                  >
                    แก้ไข{terms.periodUnit}นี้
                  </button>
                )}
                {isViewingCurrentTerm && canManageTimetable && (
                  <button
                    type="button"
                    onClick={() => {
                      setSlotActionError(null);
                      void onDeleteSlot(selectedSlotForDetail.id)
                        .then(closeSlotDetails)
                        .catch((error: unknown) => {
                          setSlotActionError(error instanceof Error ? error.message : String(error));
                        });
                    }}
                    className="px-3 py-1.5 rounded-lg bg-rose-100 dark:bg-rose-950 text-rose-800 dark:text-rose-200 border border-rose-300 dark:border-rose-700 text-xs font-semibold hover:bg-rose-200 cursor-pointer"
                  >
                    ลบ{terms.periodUnit}นี้ออกจากตาราง
                  </button>
                )}
                <button
                  type="button"
                  onClick={closeSlotDetails}
                  className="ml-auto rounded-lg bg-[var(--color-primary)] px-4 py-1.5 text-xs font-semibold text-white"
                >
                  ปิด
                </button>
              </>
            )
          ) : undefined
        }
      >
        {selectedSlotForDetail && (
          <>
            {selectedSlotForDetail.courseTitleEn && (
              <p className="text-xs text-[var(--color-text-muted)]">
                {selectedSlotForDetail.courseTitleEn}
              </p>
            )}

              {isEditingSelectedSlot && editSlotDraft ? (
                <form id="edit-timetable-slot-form" onSubmit={handleSaveEditedSlot} className="space-y-3">
                  <div className="grid grid-cols-2 gap-2">
                    <label className="space-y-1 text-[10px] text-[var(--color-text-muted)]">
                      วัน
                      <select
                        value={editSlotDraft.dayOfWeek}
                        onChange={(event) => {
                          const day = DAYS.find((option) => option.key === event.target.value)?.key;
                          if (day) {
                            setEditSlotDraft((previous) => previous
                              ? { ...previous, dayOfWeek: day }
                              : previous);
                          }
                        }}
                        className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-2 py-2 text-xs text-[var(--color-text-title)]"
                      >
                        {DAYS.map((day) => <option key={day.key} value={day.key}>{day.th}</option>)}
                      </select>
                    </label>
                    <label className="space-y-1 text-[10px] text-[var(--color-text-muted)]">
                      {terms.periodUnit}
                      <select
                        value={editSlotDraft.periodNumber}
                        onChange={(event) => {
                          const periodNumber = Number(event.target.value);
                          const period = getPeriodTime(periodNumber);
                          setEditSlotDraft((previous) => previous
                            ? {
                              ...previous,
                              periodNumber,
                              startTime: period?.startTime || previous.startTime,
                              endTime: period?.endTime || previous.endTime,
                            }
                            : previous);
                        }}
                        className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-2 py-2 text-xs text-[var(--color-text-title)]"
                      >
                        {editSlotPeriodOptions.map((periodNumber) => {
                          const period = getPeriodTime(periodNumber);
                          return (
                            <option key={periodNumber} value={periodNumber}>
                              {terms.periodUnit} {periodNumber}{period ? ` (${period.startTime}–${period.endTime})` : ''}
                            </option>
                          );
                        })}
                      </select>
                    </label>
                    <label className="space-y-1 text-[10px] text-[var(--color-text-muted)]">
                      {terms.groupSub}
                      <select
                        value={editSlotDraft.classRoom}
                        onChange={(event) => setEditSlotDraft((previous) => previous
                          ? { ...previous, classRoom: event.target.value }
                          : previous)}
                        className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-2 py-2 text-xs text-[var(--color-text-title)]"
                      >
                        {editSlotClassRoomOptions.map((classRoom) => (
                          <option key={classRoom} value={classRoom}>{classRoom}</option>
                        ))}
                      </select>
                    </label>
                    <label className="space-y-1 text-[10px] text-[var(--color-text-muted)]">
                      {isSchool ? 'ครูผู้สอนหลัก' : `${terms.leader}หลัก`}
                      <select
                        value={editSlotDraft.teacherName}
                        onChange={(event) => setEditSlotDraft((previous) => previous
                          ? { ...previous, teacherName: event.target.value }
                          : previous)}
                        className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-2 py-2 text-xs text-[var(--color-text-title)]"
                      >
                        <option value="">ไม่ระบุ{terms.leader}</option>
                        {editSlotTeacherOptions.map((teacherName) => (
                          <option key={teacherName} value={teacherName}>{teacherName}</option>
                        ))}
                      </select>
                    </label>
                    <label className="col-span-2 space-y-1 text-[10px] text-[var(--color-text-muted)]">
                      {isSchool ? 'ครูสอนคู่ (ถ้ามี)' : `${terms.leader}ร่วม (ถ้ามี)`}
                      <select
                        value={editSlotDraft.coTeacherName || ''}
                        onChange={(event) => setEditSlotDraft((previous) => previous
                          ? { ...previous, coTeacherName: event.target.value || undefined }
                          : previous)}
                        className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-2 py-2 text-xs text-[var(--color-text-title)]"
                      >
                        <option value="">{isSchool ? 'ไม่มีครูสอนคู่' : `ไม่มี${terms.leader}ร่วม`}</option>
                        {editSlotTeacherOptions
                          .filter((name) => normalizeTeacherName(name) !== normalizeTeacherName(editSlotDraft.teacherName))
                          .map((teacherName) => (
                            <option key={teacherName} value={teacherName}>{teacherName}</option>
                          ))}
                      </select>
                    </label>
                    <label className="col-span-2 space-y-1 text-[10px] text-[var(--color-text-muted)]">
                      สถานที่ / ห้องปฏิบัติการ
                      <input
                        value={editSlotDraft.room}
                        onChange={(event) => setEditSlotDraft((previous) => previous
                          ? { ...previous, room: event.target.value }
                          : previous)}
                        className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-2 py-2 text-xs text-[var(--color-text-title)]"
                      />
                    </label>
                    <div className="col-span-2 pt-1">
                      <TimetableColorPicker
                        value={editSlotDraft.colorTag || 'sky'}
                        onChange={(nextColor) =>
                          setEditSlotDraft((previous) =>
                            previous ? { ...previous, colorTag: nextColor } : previous
                          )
                        }
                      />
                    </div>
                  </div>
                  {editSlotConflicts.length > 0 && (
                    <div role="status" className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-[10px] text-amber-900 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-100">
                      ยังพบ{terms.periodUnit}ชนกับ {editSlotConflicts.map(({ slot, details }) => (
                        `${slot.courseCode} (${details.reasons.join(', ')})`
                      )).join(' · ')}
                    </div>
                  )}
                  {slotActionError && (
                    <p role="alert" className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-[10px] text-rose-800 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200">
                      {slotActionError}
                    </p>
                  )}
                </form>
              ) : (
                <div className="space-y-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] p-3">
                  <div className="flex justify-between">
                    <span className="text-[var(--color-text-muted)]">{terms.groupSub}:</span>
                    <span className="font-bold text-[var(--color-text-title)]">{selectedSlotForDetail.classRoom}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-[var(--color-text-muted)]">{isSchool ? 'ครูผู้สอนหลัก (Instructor):' : `${terms.leader}หลัก:`}</span>
                    <span className="font-bold text-[var(--color-text-title)] text-right">{selectedSlotForDetail.teacherName || 'ไม่ระบุ'}</span>
                  </div>
                  {selectedSlotForDetail.coTeacherName && (
                    <div className="flex justify-between gap-2">
                      <span className="text-[var(--color-text-muted)]">{isSchool ? 'ครูสอนคู่ (Co-Teacher):' : `${terms.leader}ร่วม:`}</span>
                      <span className="font-bold text-emerald-700 dark:text-emerald-300 text-right">
                        {selectedSlotForDetail.coTeacherName}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-[var(--color-text-muted)]">สถานที่/ห้องปฏิบัติการ:</span>
                    <span className="font-bold text-[var(--color-text-title)]">{selectedSlotForDetail.room}</span>
                  </div>
                  {shouldShowCourseCredits(selectedSlotForDetail.courseCode, showPrimaryCourseCredits) && (
                    <div className="flex justify-between">
                      <span className="text-[var(--color-text-muted)]">หน่วยกิต (Credits):</span>
                      <span className="font-bold text-[var(--color-primary-text)]">
                        {(selectedSlotForDetail.credits ?? 1.5) === 0 ? 'ไม่มีหน่วยกิต' : `${selectedSlotForDetail.credits ?? 1.5} หน่วยกิต`}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-[var(--color-text-muted)]">{isSchool ? 'เกณฑ์เวลาเรียน 80% (สิทธิ์สอบ):' : 'เกณฑ์เวลา 80%:'}</span>
                    <span className="font-bold text-emerald-700 dark:text-emerald-300">
                      {Math.round((selectedSlotForDetail.totalSemesterHours || ((selectedSlotForDetail.credits ?? 1.5) > 0 ? (selectedSlotForDetail.credits ?? 1.5) * 40 : 20)) * 0.8)} / {selectedSlotForDetail.totalSemesterHours || ((selectedSlotForDetail.credits ?? 1.5) > 0 ? (selectedSlotForDetail.credits ?? 1.5) * 40 : 20)} ชั่วโมง
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-[var(--color-text-muted)]">สีใน{terms.operationsTitle}:</span>
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--color-text-title)]">
                      <span
                        className="inline-block h-3 w-3 rounded-full border border-black/15"
                        style={{ backgroundColor: getTimetableSlotCardStyle(selectedSlotForDetail.colorTag).swatchHex }}
                      />
                      <span>{getTimetableSlotCardStyle(selectedSlotForDetail.colorTag).labelTh}</span>
                    </span>
                  </div>
                </div>
              )}
              {slotActionError && !isEditingSelectedSlot && (
                <p role="alert" className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-[10px] text-rose-800 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200">
                  {slotActionError}
                </p>
              )}
          </>
        )}
      </BaseModal>

      {/* Add Slot Modal with Course Catalog Selector */}
      <BaseModal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        title={`เพิ่ม${terms.periodUnit}ลงตาราง`}
        icon={<Plus className="w-5 h-5 text-[var(--color-primary-text)]" />}
        maxWidthClass="max-w-lg"
        bodyClassName="flex-1 min-h-0 overflow-y-auto p-5 sm:p-6"
        footer={
          <>
            <button
              type="button"
              onClick={() => setShowAddModal(false)}
              className="px-4 py-2 rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)] text-[var(--color-text-body)] hover:bg-[var(--color-primary-light)] text-xs font-medium cursor-pointer"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              form="add-timetable-slot-form"
              disabled={isSavingSlot}
              className="px-5 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] disabled:opacity-50 text-white text-xs font-semibold cursor-pointer shadow-sm"
            >
              {isSavingSlot ? 'กำลังบันทึก...' : `บันทึก${terms.periodUnit}ลงตาราง`}
            </button>
          </>
        }
      >
        <form id="add-timetable-slot-form" onSubmit={handleCreateSlot} className="space-y-4 text-xs">
              {slotActionError && (
                <p role="alert" className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-rose-800">
                  {slotActionError}
                </p>
              )}
              {/* Conflict Preview Warning inside Modal */}
              {prospectiveConflict && (
                <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-700 text-amber-950 dark:text-amber-100 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold">คำเตือน {terms.periodUnit}นี้มีข้อขัดแย้ง:</span>
                    <p className="text-[11px] mt-0.5">
                      {prospectiveConflictDetails?.reasons.join(' · ')} กับ {prospectiveConflict.courseCode}
                      {' · '}{terms.periodUnit} {newPeriod} ซ้อนกับ{terms.periodUnit} {prospectiveConflict.periodNumber}
                    </p>
                  </div>
                </div>
              )}

              {/* Course Selector from Course Catalog */}
              <div className="space-y-2">
                <label className="block text-[var(--color-text-body)] mb-1 font-semibold">
                  ค้นหาและเลือก{terms.course}
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <label className="relative block min-w-0">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-text-muted)]" />
                    <input
                      type="search"
                      value={courseSearchInput}
                      onChange={(event) => setCourseSearchInput(event.target.value)}
                      placeholder={`ค้นหารหัส ชื่อ${terms.course} หรือชื่อ${terms.leader}`}
                      aria-label={`ค้นหา${terms.course}`}
                      className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] py-2 pl-9 pr-3 text-xs text-[var(--color-text-title)] outline-none focus:border-[var(--color-primary)]"
                    />
                  </label>
                  {courseCatalogTeacherOptions.length > 0 && (
                    <select
                      aria-label={`กรอง${terms.course}ตามรายชื่อ${terms.leader}`}
                      value={catalogTeacherFilter}
                      onChange={(event) => setCatalogTeacherFilter(event.target.value)}
                      className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 text-xs font-medium text-[var(--color-text-title)] outline-none focus:border-[var(--color-primary)]"
                    >
                      <option value="all">{isSchool ? 'ครูผู้สอนทุกคน' : `${terms.leader}ทุกคน`} ({courseCatalogTeacherOptions.length})</option>
                      {courseCatalogTeacherOptions.map((opt) => (
                        <option key={opt.key} value={opt.key}>
                          {opt.label} ({opt.count} {terms.course})
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <div className="max-h-44 space-y-1 overflow-y-auto rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] p-1.5">
                  <button
                    type="button"
                    onClick={() => handleSelectCourse('custom')}
                    aria-pressed={selectedCourseId === 'custom'}
                    className={`w-full rounded-lg border px-2.5 py-2 text-left text-[11px] font-semibold transition ${
                      selectedCourseId === 'custom'
                        ? 'border-[var(--color-primary)] bg-[var(--color-primary-light)] text-[var(--color-primary-text)]'
                        : 'border-transparent text-[var(--color-text-body)] hover:bg-[var(--color-card)]'
                    }`}
                  >
                    กรอกข้อมูล{terms.course}เอง
                  </button>
                  {filteredCourseCatalog.length > 0 ? filteredCourseCatalog.map((course) => (
                    <button
                      key={course.id}
                      type="button"
                      onClick={() => handleSelectCourse(course.id)}
                      aria-pressed={selectedCourseId === course.id}
                      className={`w-full rounded-lg border px-2.5 py-2 text-left transition ${
                        selectedCourseId === course.id
                          ? 'border-[var(--color-primary)] bg-[var(--color-primary-light)] text-[var(--color-primary-text)]'
                          : 'border-transparent text-[var(--color-text-body)] hover:bg-[var(--color-card)]'
                      }`}
                    >
                      <span className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
                        <span className="font-mono text-[11px] font-bold">{course.code}</span>
                        {shouldShowCourseCredits(course.code, showPrimaryCourseCredits) && (
                          <span className="text-[10px] text-[var(--color-text-muted)]">
                            {course.credits === 0 ? 'ไม่มีหน่วยกิต' : `${course.credits} หน่วยกิต`}
                          </span>
                        )}
                      </span>
                      <span className="mt-0.5 block truncate text-[11px] font-semibold">
                        {course.titleTh || course.titleEn || `ไม่ระบุชื่อ${terms.course}`}
                      </span>
                      <span className="mt-0.5 block truncate text-[10px] text-[var(--color-text-muted)]">
                        {isSchool ? 'ครูผู้สอน' : terms.leader}: {course.teacherName || 'ยังไม่ระบุ'}
                      </span>
                    </button>
                  )) : (
                    <p className="px-2.5 py-4 text-center text-[11px] text-[var(--color-text-muted)]">
                      ไม่พบ{terms.course}ที่ตรงกับคำค้นหา
                    </p>
                  )}
                </div>
                <p className="text-[10px] text-[var(--color-text-muted)]">
                  พบ {filteredCourseCatalog.length} จาก {courses.length} {terms.course}
                  {selectedCatalogCourse && (
                    <> · เลือกแล้ว: <strong className="font-mono">{selectedCatalogCourse.code}</strong></>
                  )}
                </p>
              </div>

              {/* Day & Period Selection */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[var(--color-text-body)] mb-1 font-semibold">วันในสัปดาห์</label>
                  <select
                    value={newDay}
                    onChange={(e) => setNewDay(e.target.value as DayOfWeek)}
                    className="w-full bg-[var(--color-card-subtle)] border border-[var(--color-border)] rounded-xl p-2.5 text-[var(--color-text-title)]"
                  >
                    {DAYS.map((d) => (
                      <option key={d.key} value={d.key}>{d.th}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[var(--color-text-body)] mb-1 font-semibold">{terms.periodUnit}ที่</label>
                  <select
                    value={newPeriod}
                    onChange={(e) => setNewPeriod(Number(e.target.value))}
                    className="w-full bg-[var(--color-card-subtle)] border border-[var(--color-border)] rounded-xl p-2.5 text-[var(--color-text-title)]"
                  >
                    {lessonPeriods.map((period) => (
                      <option key={period.periodNumber} value={period.periodNumber}>
                        {terms.periodUnit}ที่ {period.periodNumber} ({period.startTime} - {period.endTime})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Code & Title */}
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-[var(--color-text-body)] mb-1 font-semibold">รหัส{terms.course}</label>
                  <input
                    type="text"
                    required
                    value={newCourseCode}
                    onChange={(e) => setNewCourseCode(e.target.value)}
                    placeholder={isSchool ? 'เช่น ว30201' : 'เช่น TR-101'}
                    className="w-full bg-[var(--color-card-subtle)] border border-[var(--color-border)] rounded-xl p-2.5 text-[var(--color-primary-text)] font-mono font-bold"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-[var(--color-text-body)] mb-1 font-semibold">ชื่อ{terms.course} (ภาษาไทย)</label>
                  <input
                    type="text"
                    required
                    value={newTitleTh}
                    onChange={(e) => setNewTitleTh(e.target.value)}
                    placeholder={isSchool ? 'เช่น เคมี: สารอินทรีย์' : `ระบุชื่อ${terms.course}`}
                    className="w-full bg-[var(--color-card-subtle)] border border-[var(--color-border)] rounded-xl p-2.5 text-[var(--color-text-title)]"
                  />
                </div>
              </div>

              {/* Teacher, Co-Teacher, and Room */}
              <datalist id="timetable-teacher-options">
                {teacherNames.map((name) => (
                  <option key={name} value={name} />
                ))}
              </datalist>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[var(--color-text-body)] mb-1 font-semibold">{isSchool ? 'ครูผู้สอนหลัก' : `${terms.leader}หลัก`}</label>
                  <input
                    type="text"
                    required
                    list="timetable-teacher-options"
                    value={newTeacher}
                    onChange={(e) => setNewTeacher(e.target.value)}
                    placeholder={`ชื่อ${terms.leader}หลัก`}
                    className="w-full bg-[var(--color-card-subtle)] border border-[var(--color-border)] rounded-xl p-2.5 text-[var(--color-text-title)]"
                  />
                </div>
                <div>
                  <label className="block text-[var(--color-text-body)] mb-1 font-semibold">{isSchool ? 'ครูสอนคู่ (ถ้ามี)' : `${terms.leader}ร่วม (ถ้ามี)`}</label>
                  <input
                    type="text"
                    list="timetable-teacher-options"
                    value={newCoTeacher}
                    onChange={(e) => setNewCoTeacher(e.target.value)}
                    placeholder={`เลือกหรือพิมพ์ชื่อ${terms.leader}ร่วม`}
                    className="w-full bg-[var(--color-card-subtle)] border border-[var(--color-border)] rounded-xl p-2.5 text-[var(--color-text-title)]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[var(--color-text-body)] mb-1 font-semibold">{isSchool ? 'ห้องเรียน / แล็บ' : 'สถานที่ / ห้องปฏิบัติการ'}</label>
                <input
                  type="text"
                  required
                  value={newRoom}
                  onChange={(e) => setNewRoom(e.target.value)}
                  placeholder="เช่น ห้อง 401 หรือ Lab 2"
                  className="w-full bg-[var(--color-card-subtle)] border border-[var(--color-border)] rounded-xl p-2.5 text-[var(--color-text-title)]"
                />
              </div>

              {/* Classroom destination & Color tag */}
              <div className="space-y-3">
                <div>
                  <label className="block text-[var(--color-text-body)] mb-1 font-semibold">{isSchool ? 'ห้องเรียนผู้เรียน' : `${terms.groupSub}เป้าหมาย`}</label>
                  <select
                    required
                    value={newClassRoom}
                    onChange={(e) => setNewClassRoom(e.target.value)}
                    className="w-full bg-[var(--color-card-subtle)] border border-[var(--color-border)] rounded-xl p-2.5 text-[var(--color-text-title)] font-bold"
                  >
                    <option value="">เลือก{terms.groupSub}ปลายทาง</option>
                    {(activeScheduleFilters?.gradeLevel
                      ? uniqueClassRooms.filter((room) => gradeRooms.get(activeScheduleFilters.gradeLevel)?.has(normalizeTimetableRoomKey(room)))
                      : uniqueClassRooms
                    ).map((room) => (
                      <option key={room} value={room}>{room}</option>
                    ))}
                  </select>
                </div>
                <TimetableColorPicker value={newColor || 'sky'} onChange={(nextColor) => setNewColor(nextColor)} />
              </div>

            </form>
      </BaseModal>

      {showGoogleCalendarModal && (
        <GoogleCalendarSyncModal
          slots={activeSlots}
          assignments={assignments}
          courses={courses}
          schoolId={schoolId}
          schoolName={schoolName}
          academicYear={viewAcademicYear}
          semester={viewSemester}
          filterLabel={
            activeScheduleFilters
              ? [activeScheduleFilters.gradeLevel, activeScheduleFilters.classRoom, activeScheduleFilters.teacherName]
                  .filter(Boolean)
                  .join(' · ') || 'ตารางที่กรอง'
              : selectedClassRoom === ALL_CLASSROOMS
                ? `ทุก${terms.groupSub} (${uniqueClassRooms.length})`
                : selectedClassRoom || terms.operationsTitle
          }
          defaultStartDate={calendarWeekStart}
          defaultEndDate={addCalendarDays(calendarWeekStart, 15 * 7 + 4)}
          calendarWeekStart={calendarWeekStart}
          onClose={() => setShowGoogleCalendarModal(false)}
        />
      )}

      {showImportExportModal && (
        <TimetableImportExportModal
          schoolId={schoolId}
          academicYear={viewAcademicYear}
          semester={viewSemester}
          filteredSlots={activeSlots}
          allSlots={allTimetableSlots}
          existingSlotsForTerm={slots}
          schoolPeriods={schoolPeriods}
          filterLabel={
            activeScheduleFilters
              ? [activeScheduleFilters.gradeLevel, activeScheduleFilters.classRoom, activeScheduleFilters.teacherName]
                  .filter(Boolean)
                  .join(' · ') || 'ตารางที่กรอง'
              : selectedClassRoom === ALL_CLASSROOMS
                ? `ทุก${terms.groupSub} (${uniqueClassRooms.length})`
                : selectedClassRoom || `ทุก${terms.groupSub}`
          }
          onImportSlots={async (importedSlots) => {
            if (onImportSlots) {
              await onImportSlots(importedSlots);
            } else {
              for (const slot of importedSlots) {
                await onAddSlot(slot);
              }
            }
          }}
          onClose={() => setShowImportExportModal(false)}
        />
      )}

      <BaseModal
        isOpen={showScheduleSettingsModal}
        onClose={() => setShowScheduleSettingsModal(false)}
        title={`ตั้งค่าการแสดงและพิมพ์${terms.operationsTitle}`}
        subtitle="เลือกกรองได้หลายเงื่อนไขพร้อมกัน แล้วแสดงบนหน้าจอหรือพิมพ์เฉพาะตารางที่เลือก"
        icon={<Printer className="w-4 h-4 text-[var(--color-primary-text)]" />}
        maxWidthClass="max-w-lg"
        bodyClassName="flex-1 min-h-0 overflow-y-auto p-5 space-y-4"
        footer={
          <>
            <button
              type="button"
              onClick={() => setShowScheduleSettingsModal(false)}
              className="rounded-lg border border-[var(--color-border)] px-3 py-2 text-xs font-semibold text-[var(--color-text-body)] hover:bg-[var(--color-card-subtle)]"
            >
              ยกเลิก
            </button>
            <button
              type="button"
              disabled={filterSlotsByScheduleSettings(scheduleFilterDraft).length === 0}
              onClick={() => {
                setActiveScheduleFilters({ ...scheduleFilterDraft });
                setShowScheduleSettingsModal(false);
              }}
              className="rounded-lg border border-[var(--color-primary)] px-3.5 py-2 text-xs font-semibold text-[var(--color-primary-text)] hover:bg-[var(--color-primary-light)] disabled:cursor-not-allowed disabled:opacity-50"
            >
              แสดงตาราง
            </button>
            <button
              type="button"
              disabled={filterSlotsByScheduleSettings(scheduleFilterDraft).length === 0}
              onClick={() => {
                setActiveScheduleFilters({ ...scheduleFilterDraft });
                setShowScheduleSettingsModal(false);
                window.setTimeout(() => window.print(), 0);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--color-primary)] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[var(--color-primary-hover)] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Printer className="h-3.5 w-3.5" />
              พิมพ์ A4
            </button>
          </>
        }
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1 text-xs font-semibold">
            <span>{terms.group}</span>
            <select
              value={scheduleFilterDraft.gradeLevel}
              onChange={(event) => setScheduleFilterDraft((previous) => ({
                ...previous,
                gradeLevel: event.target.value,
                classRoom: '',
              }))}
              className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 text-[var(--color-text-title)]"
            >
              <option value="">ทุก{terms.group}</option>
              {gradeLevels.map((gradeLevel) => (
                <option key={gradeLevel} value={gradeLevel}>
                  {gradeLevel === UNASSIGNED_GRADE_LEVEL ? `ไม่ระบุ${terms.group}` : gradeLevel}
                </option>
              ))}
            </select>
            <span className="block text-[10px] font-normal text-[var(--color-text-muted)]">
              {terms.groupSub}ที่ไม่มี{terms.member}ผูก{terms.group}จะแสดงเป็น “ไม่ระบุ{terms.group}”
            </span>
          </label>

          <label className="space-y-1 text-xs font-semibold">
            <span>{terms.groupSub}</span>
            <select
              value={scheduleFilterDraft.classRoom}
              onChange={(event) => setScheduleFilterDraft((previous) => ({
                ...previous,
                classRoom: event.target.value,
              }))}
              className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 text-[var(--color-text-title)]"
            >
              <option value="">
                {scheduleFilterDraft.gradeLevel ? `ทุก${terms.groupSub}ใน${terms.group}` : `ทุก${terms.groupSub}`}
              </option>
              {(scheduleFilterDraft.gradeLevel
                ? uniqueClassRooms.filter((room) => gradeRooms.get(scheduleFilterDraft.gradeLevel)?.has(normalizeTimetableRoomKey(room)))
                : uniqueClassRooms
              ).map((room) => (
                <option key={room} value={room}>{room}</option>
              ))}
            </select>
          </label>

          <label className="space-y-1 text-xs font-semibold sm:col-span-2">
            <span>{isSchool ? 'ครูผู้สอน' : terms.leader}</span>
            <select
              value={scheduleFilterDraft.teacherName}
              onChange={(event) => setScheduleFilterDraft((previous) => ({
                ...previous,
                teacherName: event.target.value,
              }))}
              className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 text-[var(--color-text-title)]"
            >
              <option value="">{isSchool ? 'ครูทุกคน' : `${terms.leader}ทุกคน`}</option>
              {scheduledTeacherNames.map((teacherName) => (
                <option key={normalizeTeacherName(teacherName)} value={teacherName}>{teacherName}</option>
              ))}
            </select>
          </label>
        </div>

        <p className="rounded-lg bg-[var(--color-card-subtle)] px-3 py-2 text-xs text-[var(--color-text-body)]">
          ตรงตามเงื่อนไข <strong className="text-[var(--color-primary-text)]">{filterSlotsByScheduleSettings(scheduleFilterDraft).length}</strong>
          {' '}จาก {slots.length} {terms.periodUnit}/สัปดาห์
        </p>
      </BaseModal>

      {/* Academic Year & Semester Quick Edit Modal */}
      <BaseModal
        isOpen={Boolean(showPeriodEditor && onUpdateAcademicPeriod)}
        onClose={() => setShowPeriodEditor(false)}
        title={`แก้ไข${terms.termSemesterLabel}และ${terms.termYearLabel}`}
        icon={<Calendar className="w-4 h-4 text-[var(--color-primary-text)]" />}
        maxWidthClass="max-w-md"
        bodyClassName="flex-1 min-h-0 overflow-y-auto p-5"
        footer={
          <>
            <button
              type="button"
              onClick={() => setShowPeriodEditor(false)}
              className="px-3.5 py-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-xs font-semibold cursor-pointer"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              form="timetable-academic-period-form"
              disabled={isSavingAcademicPeriod}
              className="px-4 py-1.5 rounded-lg bg-[var(--color-primary)] text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
            >
              {isSavingAcademicPeriod ? 'กำลังบันทึก...' : `บันทึก${terms.termSemesterLabel}`}
            </button>
          </>
        }
      >
        {onUpdateAcademicPeriod && (
          <form
            id="timetable-academic-period-form"
              onSubmit={async (e) => {
                e.preventDefault();
                if (!draftAcademicYear.trim() || !draftSemester.trim()) return;
                setIsSavingAcademicPeriod(true);
                try {
                  const normalizedOptions = Array.from(
                    new Set([...draftSemesterOptions.map((o) => o.trim()).filter(Boolean), draftSemester.trim()])
                  );
                  await onUpdateAcademicPeriod(draftAcademicYear.trim(), draftSemester.trim(), normalizedOptions);
                  setShowPeriodEditor(false);
                  setAcademicPeriodNotice(`อัปเดตเป็น ${formatSemesterLabel(draftSemester.trim())} ${terms.termYearLabel} ${draftAcademicYear.trim()} เรียบร้อยแล้ว`);
                } finally {
                  setIsSavingAcademicPeriod(false);
                }
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="block font-semibold text-[var(--color-text-title)] mb-1">{terms.termYearLabel}</label>
                <input
                  type="text"
                  required
                  value={draftAcademicYear}
                  onChange={(e) => setDraftAcademicYear(e.target.value)}
                  placeholder="เช่น 2569 (2026)"
                  className="w-full px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-[var(--color-text-title)]"
                />
              </div>
              <div>
                <label className="block font-semibold text-[var(--color-text-title)] mb-1">
                  {terms.termSemesterLabel}ที่ใช้งานปัจจุบัน &amp; รายการ{terms.termSemesterLabel}ของ{terms.orgUnit}
                </label>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {draftSemesterOptions.map((opt) => (
                    <div
                      key={opt}
                      className={`inline-flex items-center gap-1 rounded-lg border text-xs font-semibold ${
                        draftSemester === opt
                          ? 'bg-[var(--color-primary)] text-white border-[var(--color-primary)]'
                          : 'bg-[var(--color-card-subtle)] text-[var(--color-text-body)] border-[var(--color-border)]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setDraftSemester(opt)}
                        className="px-2.5 py-1 cursor-pointer"
                      >
                        {formatSemesterLabel(opt)}
                      </button>
                      {draftSemesterOptions.length > 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            const remaining = draftSemesterOptions.filter((item) => item !== opt);
                            setDraftSemesterOptions(remaining);
                            if (draftSemester === opt && remaining[0]) {
                              setDraftSemester(remaining[0]);
                            }
                          }}
                          className="pr-2 py-1 opacity-80 hover:opacity-100 cursor-pointer inline-flex items-center"
                          title={`ลบตัวเลือก${terms.termSemesterLabel}นี้`}
                          aria-label={`ลบตัวเลือก${terms.termSemesterLabel}นี้`}
                        >
                          <X className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
                <div className="flex gap-1.5 mb-2">
                  <input
                    type="text"
                    value={newSemesterOptionInput}
                    onChange={(e) => setNewSemesterOptionInput(e.target.value)}
                    placeholder={`เพิ่ม${terms.termSemesterLabel}ใหม่ เช่น 3`}
                    className="flex-1 px-3 py-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-[var(--color-text-title)]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const val = newSemesterOptionInput.trim();
                      if (!val) return;
                      if (!draftSemesterOptions.includes(val)) {
                        setDraftSemesterOptions((prev) => [...prev, val]);
                      }
                      setDraftSemester(val);
                      setNewSemesterOptionInput('');
                    }}
                    className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white font-semibold cursor-pointer"
                  >
                    + เพิ่ม{isSchool ? 'เทอม' : terms.termSemesterLabel}
                  </button>
                </div>
                <input
                  type="text"
                  required
                  value={draftSemester}
                  onChange={(e) => setDraftSemester(e.target.value)}
                  placeholder={`หรือพิมพ์แก้ชื่อ${terms.termSemesterLabel}ที่ใช้งานอยู่`}
                  className="w-full px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-[var(--color-text-title)]"
                />
              </div>
              <p className="text-[11px] text-[var(--color-text-muted)]">
                การเปลี่ยนแปลงนี้จะอัปเดต{isSchool ? 'หัวตารางเรียน ปพ.5/ปพ.6 รายวิชา' : `หัว${terms.operationsTitle} ${terms.evaluationDoc} ราย${terms.course}`} และตัวเลือก{terms.termSemesterLabel}ของ{terms.orgUnit} {schoolName} ทันที
              </p>
            </form>
        )}
      </BaseModal>

      <ConfirmActionModal
        isOpen={Boolean(pendingSlotConfirm)}
        title={pendingSlotConfirm?.title || ''}
        description={pendingSlotConfirm?.description || ''}
        confirmLabel={pendingSlotConfirm?.confirmLabel || 'ยืนยัน'}
        cancelLabel={pendingSlotConfirm?.cancelLabel || 'ยกเลิก'}
        tone={pendingSlotConfirm?.tone || 'primary'}
        isBusy={isConfirmingSlotAction}
        onCancel={() => {
          if (!isConfirmingSlotAction) setPendingSlotConfirm(null);
        }}
        onConfirm={async () => {
          if (!pendingSlotConfirm) return;
          setIsConfirmingSlotAction(true);
          try {
            await pendingSlotConfirm.onConfirm();
            setPendingSlotConfirm(null);
          } finally {
            setIsConfirmingSlotAction(false);
          }
        }}
      />
      <TimetablePeriodAttendanceModal
        isOpen={Boolean(periodRosterTarget)}
        onClose={() => setPeriodRosterTarget(null)}
        slot={periodRosterTarget?.slot || null}
        initialDate={periodRosterTarget?.date || todayBangkokDate}
        schoolId={schoolId}
        courses={courses}
        students={students}
        teachers={teachers}
        schoolPeriods={schoolPeriods}
        attendance={attendance}
        periodAttendance={periodAttendance}
        leaveRequests={leaveRequests}
        currentUser={currentUser}
        lang={lang}
        onRecordPeriodAttendance={onRecordPeriodAttendance}
      />
    </>
  );
};
