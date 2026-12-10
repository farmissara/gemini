import React from 'react';
import { BookOpen, Calendar, CalendarDays, UserCheck } from 'lucide-react';
import {
  AppLanguage,
  AttendanceRecord,
  AuthUser,
  Course,
  LeaveRequest,
  PeriodAttendanceRecord,
  SchoolPeriodTime,
  Student,
  Teacher,
  TimetableDayOverride,
  TimetableSlot,
} from '../../types';
import { getHolidayForDate } from '../../lib/thaiHolidays';
import { BangkokClockSnapshot, getTimetableSlotActivityStatus } from '../../lib/timetableCalendar';
import { getSlotAttendanceAndLeaveSummary } from '../../lib/timetableAttendanceStatus';
import { getTimetableDayKeyForDate, getTimetableSlotsForDate } from '../../lib/timetableDayOverride';
import { TimetablePeriodRosterTable } from '../../components/TimetablePeriodRosterTable';
import { useOrgTerminology } from '../../hooks/useOrgTerminology';

interface TimetablePeriodRollcallTabProps {
  rollcallDate: string;
  setRollcallDate: (date: string) => void;
  rollcallSlotId: string;
  setRollcallSlotId: (slotId: string) => void;
  todayBangkokDate: string;
  bangkokClock: BangkokClockSnapshot;
  schoolId: string;
  activeSlots: TimetableSlot[];
  schoolPeriods: SchoolPeriodTime[];
  courses: Course[];
  students: Student[];
  teachers: Teacher[];
  attendance: AttendanceRecord[];
  periodAttendance: PeriodAttendanceRecord[];
  leaveRequests: LeaveRequest[];
  currentUser: AuthUser | null;
  lang: AppLanguage;
  onRecordPeriodAttendance?: (records: PeriodAttendanceRecord[]) => void;
  renderRoomAndTermControls: (showRoomFilter?: boolean) => React.ReactNode;
  timetableDayOverrides?: TimetableDayOverride[];
}

export const TimetablePeriodRollcallTab: React.FC<TimetablePeriodRollcallTabProps> = ({
  rollcallDate,
  setRollcallDate,
  rollcallSlotId,
  setRollcallSlotId,
  todayBangkokDate,
  bangkokClock,
  schoolId,
  activeSlots,
  schoolPeriods,
  courses,
  students,
  teachers,
  attendance,
  periodAttendance,
  leaveRequests,
  currentUser,
  lang,
  onRecordPeriodAttendance,
  renderRoomAndTermControls,
  timetableDayOverrides = [],
}) => {
  const { isSchool, terms } = useOrgTerminology(lang);
  const rollcallHoliday = getHolidayForDate(rollcallDate, schoolId);
  const rollcallOverride = timetableDayOverrides.find(
    (item) => item.date === rollcallDate
  ) || null;
  const isOpenMakeupDay = Boolean(rollcallOverride && !rollcallOverride.isClosed);
  const effectiveDayKey = getTimetableDayKeyForDate(rollcallDate, rollcallOverride);
  const daySlots = rollcallHoliday?.isSchoolDayOff && !isOpenMakeupDay
    ? []
    : getTimetableSlotsForDate(activeSlots, rollcallDate, rollcallOverride)
        .slice()
        .sort((a, b) => a.periodNumber - b.periodNumber);
  const activeRollcallSlot =
    daySlots.find((s) => s.id === rollcallSlotId) ||
    daySlots.find((s) =>
      getTimetableSlotActivityStatus({
        slot: s,
        schoolPeriods,
        now: bangkokClock,
        schoolId,
        targetDateStr: rollcallDate,
        dayOverride: rollcallOverride,
      }).isActive
    ) ||
    daySlots[0] ||
    null;

  return (
    <section className="flex-1 min-h-0 overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] shadow-sm flex flex-col">
      <header className="shrink-0 border-b border-[var(--color-border)] px-3 py-2.5 space-y-2 bg-[var(--color-card)]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-1.5 text-sm font-bold text-[var(--color-text-title)]">
            <UserCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>{isSchool ? 'เช็กชื่อรายคาบ' : `เช็กชื่อราย${terms.periodUnit}`}</span>
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-text-body)]">
              <span>วันที่</span>
              <input
                type="date"
                value={rollcallDate}
                onChange={(e) => setRollcallDate(e.target.value || todayBangkokDate)}
                className="h-9 px-2.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-xs font-bold text-[var(--color-text-title)] tabular-nums"
              />
            </label>
            {renderRoomAndTermControls()}
          </div>
        </div>

        {rollcallHoliday && (
          <div className="rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/50 px-3 py-2 text-xs font-bold text-rose-800 dark:text-rose-200 flex items-center gap-2">
            <CalendarDays className="w-4 h-4 shrink-0" />
            <span>วันหยุด: {rollcallHoliday.nameTh} ({rollcallHoliday.nameEn})</span>
            {isOpenMakeupDay && (
              <span className="ml-auto rounded-lg bg-emerald-100 px-2 py-1 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200">
                เปิดสอนชดเชย
              </span>
            )}
          </div>
        )}

        {isOpenMakeupDay && !rollcallHoliday && (
          <div className="rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200">
            เปิดสอนชดเชยตามตารางทดแทน
          </div>
        )}

        {rollcallOverride?.isClosed && (
          <div className="rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-800 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200">
            วันที่เลือกปิดการเรียนการสอน
          </div>
        )}

        {daySlots.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {daySlots.map((slot) => {
              const isSelected = activeRollcallSlot?.id === slot.id;
              const slotSum = getSlotAttendanceAndLeaveSummary({
                slot,
                dateStr: rollcallDate,
                courses,
                students,
                teachers,
                attendance,
                periodAttendance,
                leaveRequests,
              });
              return (
                <button
                  key={slot.id}
                  type="button"
                  onClick={() => setRollcallSlotId(slot.id)}
                  className={`shrink-0 inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-bold cursor-pointer transition ${
                    isSelected
                      ? 'bg-[var(--color-primary)] text-white border-[var(--color-primary)] shadow-xs'
                      : 'bg-[var(--color-card-subtle)] text-[var(--color-text-title)] border-[var(--color-border)] hover:border-[var(--color-primary)]'
                  }`}
                >
                  <span className="font-mono text-[11px] opacity-90">{terms.periodUnit} {slot.periodNumber}</span>
                  <span className="truncate max-w-[150px]">
                    {slot.courseCode} {slot.courseTitleTh}
                  </span>
                  <span className="text-[11px] opacity-80">({slot.classRoom})</span>
                  {slotSum.periodCheckedTotal > 0 && (
                    <span
                      className={`text-[11px] font-bold tabular-nums ${
                        isSelected ? 'text-white/95' : 'text-emerald-700 dark:text-emerald-300'
                      }`}
                    >
                      · {slotSum.periodPresent + slotSum.periodLate}/{slotSum.expectedTotal}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </header>

      {!effectiveDayKey ? (
        <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-xs text-[var(--color-text-muted)] space-y-2">
          <Calendar className="w-9 h-9 opacity-50" />
          <p>
            {rollcallOverride?.isClosed
              ? 'วันที่เลือกปิดการเรียนการสอน'
              : `วันที่เลือกตรงกับวันหยุดสุดสัปดาห์ (${isSchool ? 'ไม่มีตารางเรียนปกติ' : `ไม่มี${terms.operationsTitle}ปกติ`})`}
          </p>
        </div>
      ) : !activeRollcallSlot ? (
        <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-xs text-[var(--color-text-muted)] space-y-2">
          <BookOpen className="w-9 h-9 opacity-50" />
          <p>ไม่พบ{terms.periodUnit}ในวันและตัวกรองที่เลือก กรุณาเปลี่ยนวันที่หรือเลือก{terms.group}อื่น</p>
        </div>
      ) : (
        <TimetablePeriodRosterTable
          slot={activeRollcallSlot}
          selectedDate={rollcallDate}
          onDateChange={setRollcallDate}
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
          showDatePicker={false}
          compactHeader={true}
        />
      )}
    </section>
  );
};
