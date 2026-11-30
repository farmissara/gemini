import React, { useMemo, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  ChevronRight,
  Clock,
  LogIn,
  LogOut,
  MapPin,
  Phone,
  Search,
  ShieldCheck,
  UserCheck,
  Users,
  UserX,
  X,
} from 'lucide-react';
import type {
  AppLanguage,
  AttendanceRecord,
  LeaveRequest,
  School,
  Student,
  SystemConfig,
  Teacher,
} from '../../types';
import { getLocalDateString } from '../../lib/date';
import {
  buildSchoolAttendanceMonitorSnapshot,
  type MonitorAudienceScope,
  type MonitorPersonSummaryItem,
  type MonitorSummaryCategory,
} from '../../lib/schoolAttendanceMonitor';
import AttendancePhoto from '../../components/AttendancePhoto';
import { BaseModal } from '../../components/common/BaseModal';
import type { NavTab } from '../../components/layout/Sidebar';
import { MobileSubPageHeader } from './MobileHeaderAndNav';
import type { MobileTab } from './types';

interface MobileSchoolMonitorTabProps {
  activeSchool: School;
  systemConfig?: SystemConfig;
  lang: AppLanguage;
  students: Student[];
  teachers: Teacher[];
  attendance: AttendanceRecord[];
  leaveRequests: LeaveRequest[];
  onBackHome: () => void;
  onSelectTab: (tab: MobileTab) => void;
  onJumpToDesktopTab?: (tab: NavTab) => void;
}

type MonitorViewTab = 'checkins' | 'summary';
type CheckinEventFilter = 'all' | 'check_in' | 'check_out' | 'present' | 'late' | 'with_photo';

function fallbackAvatarSvg(name?: string): string {
  const letter = encodeURIComponent(((name || 'U').trim().charAt(0) || 'U').toUpperCase());
  return `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 80 80"><rect width="80" height="80" rx="40" fill="%23e2e8f0"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-size="30" font-weight="700" fill="%23334155">${letter}</text></svg>`;
}

function formatMethodLabel(method?: AttendanceRecord['checkinMethod'], lang: AppLanguage = 'th'): string {
  switch (method) {
    case 'selfie_geofence':
    case 'mobile_geofence':
      return 'Selfie GPS';
    case 'qr_scanner':
      return lang === 'th' ? 'สแกน QR' : 'QR Scan';
    case 'nfc':
      return lang === 'th' ? 'บัตร NFC' : 'NFC';
    case 'rfid':
      return 'RFID';
    case 'teacher_proxy':
      return lang === 'th' ? 'ครู/แอดมินเช็ก' : 'Staff Roll';
    case 'manual':
      return lang === 'th' ? 'กรอกเอง' : 'Manual';
    default:
      return lang === 'th' ? 'เช็กชื่อ' : 'Check-in';
  }
}

function formatLeaveTypeLabel(leaveType: LeaveRequest['leaveType'], lang: AppLanguage): string {
  if (leaveType === 'sick') return lang === 'th' ? 'ลาป่วย' : 'Sick';
  if (leaveType === 'personal') return lang === 'th' ? 'ลากิจ' : 'Personal';
  return lang === 'th' ? 'ไปราชการ' : 'Official';
}

export const MobileSchoolMonitorTab: React.FC<MobileSchoolMonitorTabProps> = ({
  activeSchool,
  systemConfig,
  lang,
  students,
  teachers,
  attendance,
  leaveRequests,
  onBackHome,
  onJumpToDesktopTab,
}) => {
  const todayStr = getLocalDateString();
  const yesterdayStr = useMemo(
    () => getLocalDateString(new Date(Date.now() - 86_400_000)),
    []
  );

  const [selectedDate, setSelectedDate] = useState<string>(todayStr);
  const [audienceScope, setAudienceScope] = useState<MonitorAudienceScope>('all');
  const [viewTab, setViewTab] = useState<MonitorViewTab>('checkins');
  const [eventFilter, setEventFilter] = useState<CheckinEventFilter>('all');
  const [summaryCategory, setSummaryCategory] = useState<MonitorSummaryCategory>('absent');
  const [searchQuery, setSearchQuery] = useState('');
  const [visibleCount, setVisibleCount] = useState(25);
  const [selectedProofRecord, setSelectedProofRecord] = useState<AttendanceRecord | null>(null);

  const snapshot = useMemo(
    () =>
      buildSchoolAttendanceMonitorSnapshot({
        date: selectedDate,
        students,
        teachers,
        attendance,
        leaveRequests,
      }),
    [selectedDate, students, teachers, attendance, leaveRequests]
  );

  const activeCounts = snapshot.counts[audienceScope];
  const lateCutoff = systemConfig?.lateCutoffTime || '08:00';
  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredEvents = useMemo(() => {
    return snapshot.events.filter((ev) => {
      if (audienceScope === 'students' && ev.personType !== 'student') return false;
      if (audienceScope === 'teachers' && ev.personType !== 'teacher') return false;
      if (eventFilter === 'check_in' && ev.recordType !== 'check_in') return false;
      if (eventFilter === 'check_out' && ev.recordType !== 'check_out') return false;
      if (eventFilter === 'present' && ev.status !== 'present') return false;
      if (eventFilter === 'late' && ev.status !== 'late') return false;
      if (eventFilter === 'with_photo' && !ev.photoSource) return false;
      if (normalizedQuery) {
        const hay = `${ev.personName} ${ev.departmentOrRoom}`.toLowerCase();
        if (!hay.includes(normalizedQuery)) return false;
      }
      return true;
    });
  }, [snapshot.events, audienceScope, eventFilter, normalizedQuery]);

  const scopedPeople = useMemo(() => {
    return snapshot.people.filter((p) => {
      if (audienceScope === 'students' && p.personType !== 'student') return false;
      if (audienceScope === 'teachers' && p.personType !== 'teacher') return false;
      if (normalizedQuery) {
        const hay = `${p.name} ${p.subtitle}`.toLowerCase();
        if (!hay.includes(normalizedQuery)) return false;
      }
      return true;
    });
  }, [snapshot.people, audienceScope, normalizedQuery]);

  const categoryPeople = useMemo(() => {
    const map: Record<MonitorSummaryCategory, MonitorPersonSummaryItem[]> = {
      present: [],
      late: [],
      leave: [],
      absent: [],
    };
    for (const person of scopedPeople) {
      map[person.category].push(person);
    }
    return map;
  }, [scopedPeople]);

  const activeCategoryList = categoryPeople[summaryCategory];

  const handleSelectSummaryCard = (category: MonitorSummaryCategory) => {
    setSummaryCategory(category);
    setViewTab('summary');
    setVisibleCount(25);
  };

  const renderPersonProofButton = (person: MonitorPersonSummaryItem) => {
    const rec = person.checkInRecord || person.checkOutRecord;
    if (!rec) return null;
    return (
      <button
        type="button"
        onClick={() => setSelectedProofRecord(rec)}
        className="min-h-[36px] px-2.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] hover:bg-[var(--color-primary-light)] text-[11px] font-semibold text-[var(--color-primary-text)] inline-flex items-center gap-1 shrink-0 cursor-pointer"
      >
        <Camera className="w-3.5 h-3.5" />
        <span>{lang === 'th' ? 'ดูหลักฐาน' : 'Proof'}</span>
      </button>
    );
  };

  return (
    <div className="flex flex-col gap-3 py-1 pb-4 animate-in fade-in duration-150">
      <MobileSubPageHeader
        title={lang === 'th' ? 'มอนิเตอร์เช็คชื่อทั้งโรงเรียน' : 'School Attendance Monitor'}
        subtitle={`${activeSchool.nameTh} · ${lang === 'th' ? `ตัดสาย ${lateCutoff} น.` : `Cutoff ${lateCutoff}`}`}
        iconTab="realtime_daily"
        onBack={onBackHome}
        backLabel={lang === 'th' ? 'หน้าหลัก' : 'Home'}
        actions={
          onJumpToDesktopTab ? (
            <button
              type="button"
              onClick={() => onJumpToDesktopTab('realtime_daily')}
              className="text-xs font-semibold text-[var(--color-primary-text)] hover:underline cursor-pointer whitespace-nowrap px-1.5 py-1"
            >
              {lang === 'th' ? 'เรดาร์เรียลไทม์ →' : 'Live Radar →'}
            </button>
          ) : undefined
        }
      />

      {/* 1. DATE SWITCHER + SCHOOL SCOPE SUMMARY CARD */}
      <section className="p-3.5 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] space-y-3 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Today / Yesterday + Date Input */}
          <div className="flex items-center gap-1.5">
            <div className="inline-flex p-0.5 rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)]">
              <button
                type="button"
                onClick={() => {
                  setSelectedDate(todayStr);
                  setVisibleCount(25);
                }}
                className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  selectedDate === todayStr
                    ? 'bg-[var(--color-primary)] text-white shadow-xs'
                    : 'text-[var(--color-text-body)] hover:text-[var(--color-text-title)]'
                }`}
              >
                {lang === 'th' ? 'วันนี้' : 'Today'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedDate(yesterdayStr);
                  setVisibleCount(25);
                }}
                className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  selectedDate === yesterdayStr
                    ? 'bg-[var(--color-primary)] text-white shadow-xs'
                    : 'text-[var(--color-text-body)] hover:text-[var(--color-text-title)]'
                }`}
              >
                {lang === 'th' ? 'เมื่อวาน' : 'Yesterday'}
              </button>
            </div>
            <input
              type="date"
              value={selectedDate}
              max={todayStr}
              onChange={(e) => {
                if (e.target.value) {
                  setSelectedDate(e.target.value);
                  setVisibleCount(25);
                }
              }}
              aria-label={lang === 'th' ? 'เลือกวันที่มอนิเตอร์' : 'Select monitor date'}
              className="min-h-[34px] px-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-xs font-semibold text-[var(--color-text-title)] tabular-nums"
            />
          </div>

          {/* Audience Switch: All School / Students / Teachers */}
          <div className="grid grid-cols-3 gap-1 p-0.5 rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)] w-full sm:w-auto">
            {([
              { id: 'all', th: 'ทั้งโรงเรียน', en: 'All' },
              { id: 'students', th: `นักเรียน (${snapshot.counts.students.total})`, en: `Students (${snapshot.counts.students.total})` },
              { id: 'teachers', th: `ครู (${snapshot.counts.teachers.total})`, en: `Staff (${snapshot.counts.teachers.total})` },
            ] as const).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setAudienceScope(item.id);
                  setVisibleCount(25);
                }}
                className={`min-h-[34px] px-2 rounded-lg text-[11px] font-semibold transition cursor-pointer truncate ${
                  audienceScope === item.id
                    ? 'bg-[var(--color-card)] text-[var(--color-primary-text)] shadow-xs'
                    : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-title)]'
                }`}
              >
                {lang === 'th' ? item.th : item.en}
              </button>
            ))}
          </div>
        </div>

        {/* School-wide Attendance Rate Bar */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-bold text-[var(--color-text-title)] flex items-center gap-1.5">
              <Users className="w-4 h-4 text-[var(--color-primary-text)] shrink-0" />
              <span>
                {lang === 'th'
                  ? audienceScope === 'all'
                    ? 'สรุปเข้าเรียน-เข้างานทั้งโรงเรียน'
                    : audienceScope === 'students'
                      ? 'สรุปนักเรียนทั้งโรงเรียน'
                      : 'สรุปครู/บุคลากรทั้งโรงเรียน'
                  : 'School-wide Attendance Summary'}
              </span>
            </span>
            <span className="font-bold tabular-nums text-[var(--color-primary-text)]">
              {activeCounts.attended}/{activeCounts.total}{' '}
              <span className="text-[var(--color-text-muted)] font-semibold">
                ({activeCounts.rate}%)
              </span>
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-[var(--color-card-subtle)] overflow-hidden border border-[var(--color-border)]">
            <div
              className="h-full rounded-full bg-emerald-600 transition-all duration-300"
              style={{ width: `${activeCounts.rate}%` }}
            />
          </div>
          <p className="text-[11px] text-[var(--color-text-muted)] tabular-nums">
            {lang === 'th'
              ? `นักเรียนเข้าแล้ว ${snapshot.counts.students.attended}/${snapshot.counts.students.total} คน · ครู/บุคลากรเข้าแล้ว ${snapshot.counts.teachers.attended}/${snapshot.counts.teachers.total} ท่าน`
              : `Students ${snapshot.counts.students.attended}/${snapshot.counts.students.total} · Staff ${snapshot.counts.teachers.attended}/${snapshot.counts.teachers.total}`}
          </p>
        </div>

        {/* 4 Summary Tiles: ตรงเวลา / มาสาย / ลา / ขาด */}
        <div className="grid grid-cols-4 gap-1.5">
          <button
            type="button"
            onClick={() => handleSelectSummaryCard('present')}
            className={`p-2 rounded-xl border text-left transition cursor-pointer ${
              viewTab === 'summary' && summaryCategory === 'present'
                ? 'border-emerald-500 bg-emerald-50/90 dark:bg-emerald-950/50'
                : 'border-[var(--color-border)] bg-[var(--color-card-subtle)] hover:border-emerald-400'
            }`}
          >
            <div className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-300 truncate">
              {lang === 'th' ? 'ตรงเวลา' : 'On-time'}
            </div>
            <div className="text-lg font-black tabular-nums text-emerald-700 dark:text-emerald-300 leading-tight mt-0.5">
              {activeCounts.present}
            </div>
          </button>

          <button
            type="button"
            onClick={() => handleSelectSummaryCard('late')}
            className={`p-2 rounded-xl border text-left transition cursor-pointer ${
              viewTab === 'summary' && summaryCategory === 'late'
                ? 'border-amber-500 bg-amber-50/90 dark:bg-amber-950/50'
                : 'border-[var(--color-border)] bg-[var(--color-card-subtle)] hover:border-amber-400'
            }`}
          >
            <div className="text-[10px] font-semibold text-amber-700 dark:text-amber-300 truncate">
              {lang === 'th' ? 'มาสาย' : 'Late'}
            </div>
            <div className="text-lg font-black tabular-nums text-amber-700 dark:text-amber-300 leading-tight mt-0.5">
              {activeCounts.late}
            </div>
          </button>

          <button
            type="button"
            onClick={() => handleSelectSummaryCard('leave')}
            className={`p-2 rounded-xl border text-left transition cursor-pointer ${
              viewTab === 'summary' && summaryCategory === 'leave'
                ? 'border-sky-500 bg-sky-50/90 dark:bg-sky-950/50'
                : 'border-[var(--color-border)] bg-[var(--color-card-subtle)] hover:border-sky-400'
            }`}
          >
            <div className="text-[10px] font-semibold text-sky-700 dark:text-sky-300 truncate">
              {lang === 'th' ? 'ลา' : 'Leave'}
            </div>
            <div className="text-lg font-black tabular-nums text-sky-700 dark:text-sky-300 leading-tight mt-0.5">
              {activeCounts.leave}
            </div>
          </button>

          <button
            type="button"
            onClick={() => handleSelectSummaryCard('absent')}
            className={`p-2 rounded-xl border text-left transition cursor-pointer ${
              viewTab === 'summary' && summaryCategory === 'absent'
                ? 'border-rose-500 bg-rose-50/90 dark:bg-rose-950/50'
                : 'border-[var(--color-border)] bg-[var(--color-card-subtle)] hover:border-rose-400'
            }`}
          >
            <div className="text-[10px] font-semibold text-rose-700 dark:text-rose-300 truncate">
              {lang === 'th' ? 'ขาด/ยังไม่เช็ก' : 'Absent'}
            </div>
            <div className="text-lg font-black tabular-nums text-rose-700 dark:text-rose-300 leading-tight mt-0.5">
              {activeCounts.absent}
            </div>
          </button>
        </div>
      </section>

      {/* 2. MODE SWITCH: เช็คชื่อเข้า-ออกล่าสุด vs สรุป ขาด/ลา/มาสาย */}
      <div className="grid grid-cols-2 gap-1 p-1 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)]">
        <button
          type="button"
          onClick={() => {
            setViewTab('checkins');
            setVisibleCount(25);
          }}
          className={`min-h-[42px] px-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
            viewTab === 'checkins'
              ? 'bg-[var(--color-primary)] text-white shadow-xs'
              : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-title)]'
          }`}
        >
          <UserCheck className="w-4 h-4 shrink-0" />
          <span className="truncate">
            {lang === 'th' ? `เข้า-ออกล่าสุด (${filteredEvents.length})` : `Logs (${filteredEvents.length})`}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setViewTab('summary');
            setVisibleCount(25);
          }}
          className={`min-h-[42px] px-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
            viewTab === 'summary'
              ? 'bg-[var(--color-primary)] text-white shadow-xs'
              : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-title)]'
          }`}
        >
          <UserX className="w-4 h-4 shrink-0" />
          <span className="truncate">
            {lang === 'th'
              ? `ขาด·ลา·มาสาย (${activeCounts.absent + activeCounts.leave + activeCounts.late})`
              : `Absent/Leave/Late`}
          </span>
        </button>
      </div>

      {/* 3. SEARCH BAR */}
      <div className="relative">
        <Search className="w-4 h-4 text-[var(--color-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={lang === 'th' ? 'ค้นหาชื่อ, ห้องเรียน, หรือแผนก...' : 'Search name, room, or department...'}
          className="w-full min-h-[42px] pl-9 pr-9 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] text-xs text-[var(--color-text-title)] placeholder:text-[var(--color-text-muted)] focus:outline-hidden focus:ring-2 focus:ring-[var(--color-primary)]"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            aria-label={lang === 'th' ? 'ล้างคำค้นหา' : 'Clear search'}
            className="min-h-[42px] min-w-[42px] flex items-center justify-center absolute right-0 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* 4A. RECENT CHECK-IN / CHECK-OUT LIST */}
      {viewTab === 'checkins' && (
        <section className="p-3.5 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] space-y-3 shadow-xs">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {([
              { id: 'all', th: 'ทั้งหมด', en: 'All' },
              { id: 'check_in', th: 'เข้าโรงเรียน', en: 'Check-in' },
              { id: 'check_out', th: 'ออกโรงเรียน', en: 'Check-out' },
              { id: 'present', th: 'ตรงเวลา', en: 'On-time' },
              { id: 'late', th: 'มาสาย', en: 'Late' },
              { id: 'with_photo', th: 'มีรูป', en: 'Photo' },
            ] as const).map((chip) => (
              <button
                key={chip.id}
                type="button"
                onClick={() => {
                  setEventFilter(chip.id);
                  setVisibleCount(25);
                }}
                className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-semibold border transition cursor-pointer whitespace-nowrap shrink-0 ${
                  eventFilter === chip.id
                    ? 'bg-[var(--color-primary)] text-white border-[var(--color-primary)]'
                    : 'bg-[var(--color-card-subtle)] text-[var(--color-text-body)] border-[var(--color-border)]'
                }`}
              >
                {lang === 'th' ? chip.th : chip.en}
              </button>
            ))}
          </div>

          {filteredEvents.length === 0 ? (
            <div className="py-8 text-center space-y-1.5">
              <Users className="w-8 h-8 text-[var(--color-text-muted)] mx-auto" />
              <p className="text-xs font-semibold text-[var(--color-text-title)]">
                {lang === 'th'
                  ? `ยังไม่มีรายการเช็คชื่อเข้า-ออก (${selectedDate})`
                  : `No check-in/out records for ${selectedDate}`}
              </p>
              <p className="text-[11px] text-[var(--color-text-muted)]">
                {lang === 'th'
                  ? 'เมื่อนักเรียนหรือครูสแกนเข้า-ออก รายการจะปรากฏที่นี่ทันที'
                  : 'Records appear here automatically as people check in or out.'}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[var(--color-border)]">
              {filteredEvents.slice(0, visibleCount).map((ev) => {
                const isLate = ev.status === 'late';
                const isCheckout = ev.recordType === 'check_out';
                return (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => setSelectedProofRecord(ev.record)}
                    className="w-full py-2.5 px-1 flex items-center justify-between gap-2.5 text-left hover:bg-[var(--color-card-subtle)] rounded-xl transition cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <AttendancePhoto
                        src={ev.photoSource || ev.avatarUrl || fallbackAvatarSvg(ev.personName)}
                        alt={ev.personName}
                        referrerPolicy="no-referrer"
                        className="w-9 h-9 rounded-full object-cover border border-[var(--color-border)] bg-[var(--color-card-subtle)] shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-[var(--color-text-title)] truncate">
                          {ev.personName}
                        </p>
                        <p className="text-[11px] text-[var(--color-text-muted)] truncate tabular-nums mt-0.5 flex items-center gap-1">
                          {isCheckout ? (
                            <LogOut className="w-3 h-3 text-indigo-600 dark:text-indigo-400 shrink-0" />
                          ) : (
                            <LogIn className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
                          )}
                          <span className="truncate">
                            {ev.personType === 'teacher'
                              ? (lang === 'th' ? 'ครู/บุคลากร' : 'Staff')
                              : ev.departmentOrRoom}{' '}
                            · {isCheckout ? (lang === 'th' ? 'ออก' : 'Out') : (lang === 'th' ? 'เข้า' : 'In')}{' '}
                            {ev.timeLabel} {lang === 'th' ? 'น.' : ''}
                          </span>
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span
                        className={`text-xs font-bold whitespace-nowrap ${
                          isCheckout
                            ? 'text-indigo-700 dark:text-indigo-300'
                            : isLate
                              ? 'text-amber-700 dark:text-amber-300'
                              : ev.status === 'present'
                                ? 'text-emerald-700 dark:text-emerald-300'
                                : 'text-rose-700 dark:text-rose-300'
                        }`}
                      >
                        {isCheckout
                          ? (lang === 'th' ? 'ออกแล้ว' : 'Out')
                          : isLate
                            ? (lang === 'th' ? 'มาสาย' : 'Late')
                            : ev.status === 'present'
                              ? (lang === 'th' ? 'ตรงเวลา' : 'On-time')
                              : ev.status === 'absent'
                                ? (lang === 'th' ? 'ขาด' : 'Absent')
                                : (lang === 'th' ? 'ลา' : 'Leave')}
                      </span>
                      <ChevronRight className="w-4 h-4 text-[var(--color-text-muted)]" />
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {filteredEvents.length > visibleCount && (
            <button
              type="button"
              onClick={() => setVisibleCount((n) => n + 25)}
              className="w-full min-h-[40px] rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-xs font-semibold text-[var(--color-primary-text)] hover:bg-[var(--color-primary-light)] transition cursor-pointer"
            >
              {lang === 'th'
                ? `แสดงเพิ่มเติม (${filteredEvents.length - visibleCount} รายการ)`
                : `Load more (${filteredEvents.length - visibleCount})`}
            </button>
          )}
        </section>
      )}

      {/* 4B. SCHOOL-WIDE ABSENT / LEAVE / LATE / PRESENT BREAKDOWN */}
      {viewTab === 'summary' && (
        <section className="p-3.5 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] space-y-3 shadow-xs">
          <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)]">
            {([
              { id: 'absent', th: `ขาด (${categoryPeople.absent.length})`, en: `Absent (${categoryPeople.absent.length})` },
              { id: 'leave', th: `ลา (${categoryPeople.leave.length})`, en: `Leave (${categoryPeople.leave.length})` },
              { id: 'late', th: `สาย (${categoryPeople.late.length})`, en: `Late (${categoryPeople.late.length})` },
              { id: 'present', th: `ตรงเวลา (${categoryPeople.present.length})`, en: `On-time (${categoryPeople.present.length})` },
            ] as const).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setSummaryCategory(tab.id);
                  setVisibleCount(25);
                }}
                className={`min-h-[34px] px-1 rounded-lg text-[11px] font-semibold transition cursor-pointer truncate tabular-nums ${
                  summaryCategory === tab.id
                    ? 'bg-[var(--color-card)] text-[var(--color-primary-text)] shadow-xs'
                    : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-title)]'
                }`}
              >
                {lang === 'th' ? tab.th : tab.en}
              </button>
            ))}
          </div>

          {activeCategoryList.length === 0 ? (
            <div className="py-8 text-center space-y-1.5">
              <CheckCircle2 className="w-8 h-8 text-emerald-600 dark:text-emerald-400 mx-auto" />
              <p className="text-xs font-semibold text-[var(--color-text-title)]">
                {summaryCategory === 'absent'
                  ? (lang === 'th' ? 'ไม่มีผู้ขาดหรือยังไม่เช็กชื่อในเงื่อนไขที่เลือก' : 'Everyone accounted for.')
                  : (lang === 'th' ? 'ไม่มีรายการในหมวดหมู่นี้' : 'No entries in this category.')}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[var(--color-border)]">
              {activeCategoryList.slice(0, visibleCount).map((person) => {
                const contactPhone = person.guardianPhone || person.phone;
                return (
                  <div
                    key={person.id}
                    className="py-2.5 flex items-center justify-between gap-2.5"
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <AttendancePhoto
                        src={
                          person.checkInRecord?.photoUrl ||
                          person.checkInRecord?.photoStoragePath ||
                          person.avatarUrl ||
                          fallbackAvatarSvg(person.name)
                        }
                        alt={person.name}
                        referrerPolicy="no-referrer"
                        className="w-9 h-9 rounded-full object-cover border border-[var(--color-border)] bg-[var(--color-card-subtle)] shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="text-xs font-bold text-[var(--color-text-title)] truncate">
                            {person.name}
                          </span>
                          <span
                            className={`text-[10px] font-semibold shrink-0 ${
                              person.personType === 'teacher'
                                ? 'text-indigo-700 dark:text-indigo-300'
                                : 'text-[var(--color-text-muted)]'
                            }`}
                          >
                            {person.personType === 'teacher'
                              ? (lang === 'th' ? 'ครู' : 'Staff')
                              : (lang === 'th' ? 'นร.' : 'Stu')}
                          </span>
                        </div>
                        <p className="text-[11px] text-[var(--color-text-muted)] truncate tabular-nums mt-0.5">
                          {person.subtitle}
                          {person.checkInTime &&
                            ` · ${lang === 'th' ? 'เข้า' : 'In'} ${person.checkInTime}${lang === 'th' ? ' น.' : ''}`}
                          {person.checkOutTime &&
                            ` · ${lang === 'th' ? 'ออก' : 'Out'} ${person.checkOutTime}${lang === 'th' ? ' น.' : ''}`}
                          {person.category === 'leave' && person.leave
                            ? ` · ${formatLeaveTypeLabel(person.leave.leaveType, lang)}${person.leave.reason ? `: ${person.leave.reason}` : ''}`
                            : ''}
                          {person.category === 'absent' && person.hasPendingLeave
                            ? ` · ${lang === 'th' ? 'มีใบลารออนุมัติ' : 'Pending leave'}`
                            : person.category === 'absent' && person.isExplicitAbsent
                              ? ` · ${lang === 'th' ? 'บันทึกขาดเรียน' : 'Marked absent'}`
                              : ''}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {renderPersonProofButton(person)}
                      {person.category === 'absent' && contactPhone && (
                        <a
                          href={`tel:${contactPhone}`}
                          aria-label={lang === 'th' ? `โทร ${contactPhone}` : `Call ${contactPhone}`}
                          className="min-h-[36px] px-2.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] hover:bg-[var(--color-primary-light)] text-[11px] font-semibold text-[var(--color-primary-text)] inline-flex items-center gap-1 tabular-nums"
                        >
                          <Phone className="w-3.5 h-3.5" />
                          <span>{lang === 'th' ? 'โทร' : 'Call'}</span>
                        </a>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {activeCategoryList.length > visibleCount && (
            <button
              type="button"
              onClick={() => setVisibleCount((n) => n + 25)}
              className="w-full min-h-[40px] rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-xs font-semibold text-[var(--color-primary-text)] hover:bg-[var(--color-primary-light)] transition cursor-pointer"
            >
              {lang === 'th'
                ? `แสดงเพิ่มเติม (${activeCategoryList.length - visibleCount} คน)`
                : `Load more (${activeCategoryList.length - visibleCount})`}
            </button>
          )}
        </section>
      )}

      {/* 5. PHOTO & GPS PROOF MODAL */}
      <BaseModal
        isOpen={Boolean(selectedProofRecord)}
        onClose={() => setSelectedProofRecord(null)}
        title={selectedProofRecord?.userName || (lang === 'th' ? 'หลักฐานการลงเวลา' : 'Attendance Proof')}
        subtitle={
          selectedProofRecord
            ? `${selectedProofRecord.date} · ${selectedProofRecord.time} ${lang === 'th' ? 'น.' : ''}`
            : undefined
        }
        maxWidthClass="max-w-md"
        showMobileHandle
        bodyClassName="p-4 space-y-3"
      >
        {selectedProofRecord && (
          <div className="space-y-3">
            <div className="relative rounded-2xl overflow-hidden bg-slate-950 aspect-[4/3] border border-[var(--color-border)] flex items-center justify-center">
              <AttendancePhoto
                src={
                  selectedProofRecord.photoUrl ||
                  selectedProofRecord.photoStoragePath ||
                  selectedProofRecord.userAvatar ||
                  fallbackAvatarSvg(selectedProofRecord.userName)
                }
                alt={selectedProofRecord.userName || 'Check-in proof'}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              {selectedProofRecord.location && (
                <div className="absolute bottom-2 left-2 right-2 px-2.5 py-1.5 rounded-xl bg-black/75 text-white text-[11px] flex items-center justify-between gap-2">
                  <span className="font-semibold flex items-center gap-1 truncate">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span className="truncate">
                      {selectedProofRecord.location.geofenceZoneName ||
                        (lang === 'th' ? 'จุดสแกนโรงเรียน' : 'Campus Gate')}
                    </span>
                  </span>
                  {selectedProofRecord.location.distanceMeters !== undefined && (
                    <span className="font-mono shrink-0 tabular-nums">
                      {selectedProofRecord.location.distanceMeters} {lang === 'th' ? 'ม.' : 'm'}
                    </span>
                  )}
                </div>
              )}
            </div>

            <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] divide-y divide-[var(--color-border)] text-xs">
              <div className="p-3 flex items-center justify-between gap-2">
                <span className="text-[var(--color-text-muted)]">
                  {lang === 'th' ? 'ประเภท / สถานะ' : 'Type & Status'}
                </span>
                <span className="font-bold text-[var(--color-text-title)] flex items-center gap-1.5">
                  {selectedProofRecord.recordType === 'check_out' ? (
                    <LogOut className="w-3.5 h-3.5 text-indigo-600" />
                  ) : (
                    <Clock className="w-3.5 h-3.5 text-emerald-600" />
                  )}
                  <span>
                    {selectedProofRecord.recordType === 'check_out'
                      ? (lang === 'th' ? 'ออกโรงเรียน' : 'Check-out')
                      : (lang === 'th' ? 'เข้าโรงเรียน' : 'Check-in')}
                    {' · '}
                    {selectedProofRecord.status === 'present'
                      ? (lang === 'th' ? 'ตรงเวลา' : 'On-time')
                      : selectedProofRecord.status === 'late'
                        ? (lang === 'th' ? 'มาสาย' : 'Late')
                        : selectedProofRecord.status === 'absent'
                          ? (lang === 'th' ? 'ขาด' : 'Absent')
                          : (lang === 'th' ? 'ลา' : 'Leave')}
                  </span>
                </span>
              </div>

              <div className="p-3 flex items-center justify-between gap-2">
                <span className="text-[var(--color-text-muted)]">
                  {lang === 'th' ? 'ห้อง / แผนก' : 'Room / Dept'}
                </span>
                <span className="font-semibold text-[var(--color-text-title)] truncate">
                  {selectedProofRecord.userDepartmentOrRoom || selectedProofRecord.userRole || '-'}
                </span>
              </div>

              <div className="p-3 flex items-center justify-between gap-2">
                <span className="text-[var(--color-text-muted)]">
                  {lang === 'th' ? 'วิธีลงเวลา' : 'Method'}
                </span>
                <span className="font-semibold text-[var(--color-text-title)] flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[var(--color-primary-text)]" />
                  <span>{formatMethodLabel(selectedProofRecord.checkinMethod, lang)}</span>
                </span>
              </div>

              {selectedProofRecord.remarks && (
                <div className="p-3 flex items-start justify-between gap-2">
                  <span className="text-[var(--color-text-muted)] shrink-0">
                    {lang === 'th' ? 'หมายเหตุ' : 'Remarks'}
                  </span>
                  <span className="text-right text-[var(--color-text-body)]">
                    {selectedProofRecord.remarks}
                  </span>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setSelectedProofRecord(null)}
              className="w-full min-h-[44px] rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white text-xs font-bold cursor-pointer transition"
            >
              {lang === 'th' ? 'ปิดหน้าต่าง' : 'Close'}
            </button>
          </div>
        )}
      </BaseModal>
    </div>
  );
};
