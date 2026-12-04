import React, { useState, useEffect, useMemo } from 'react';
import {
  AlertTriangle,
  Ban,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  LocateFixed,
  MapPin,
  Maximize2,
  QrCode,
  RefreshCw,
  Search,
  ShieldCheck,
  Smartphone,
  Timer,
  UserCheck,
  Users,
} from 'lucide-react';
import {
  AppLanguage,
  AttendanceCheckType,
  AuthUser,
  ClassroomGpsConfig,
  Course,
  PeriodAttendanceRecord,
  SchoolPeriodTime,
  Student,
  Teacher,
  TimetableSlot,
} from '../types';
import { DEFAULT_SCHOOL_PERIODS } from '../lib/schoolPeriods';
import { getLocalDateString } from '../lib/date';
import { QrCodeMatrix } from './QrCodeMatrix';
import { BaseModal } from './common/BaseModal';
import {
  buildExpiringPeriodQrSession,
  ExpiringPeriodQrSession,
  formatCountdownMmSs,
  loadSavedPeriodQrSessions,
  revokePeriodQrToken,
  savePeriodQrSessions,
} from '../lib/periodQrTokens';
import { buildCourseTeacherOptions, courseMatchesTeacherFilter } from '../lib/courseTeacherFilter';
import { findClassroomGpsConfig, saveClassroomGpsConfig } from '../lib/classroomGps';
import { isValidCoordinatePair } from '../lib/schoolGps';
import { useOrgTerminology } from '../hooks/useOrgTerminology';

interface PeriodQrGeneratorPanelProps {
  schoolId: string;
  courses: Course[];
  teachers?: Teacher[];
  students: Student[];
  schoolPeriods?: SchoolPeriodTime[];
  timetableSlots?: TimetableSlot[];
  periodAttendance?: PeriodAttendanceRecord[];
  currentUser?: AuthUser | null;
  onRecordPeriodAttendance?: (records: PeriodAttendanceRecord[]) => void;
  lang: AppLanguage;
}

const TTL_OPTIONS = [2, 5, 10, 15, 30] as const;

export const PeriodQrGeneratorPanel: React.FC<PeriodQrGeneratorPanelProps> = ({
  schoolId,
  courses,
  teachers = [],
  students,
  schoolPeriods = [],
  timetableSlots = [],
  periodAttendance = [],
  currentUser = null,
  onRecordPeriodAttendance,
  lang,
}) => {
  const { isSchool, terms } = useOrgTerminology(lang);
  const periodWord = isSchool ? 'คาบเรียน' : terms.periodUnit;
  const periodShortWord = isSchool ? 'คาบ' : terms.periodUnit;
  const roomWord = isSchool ? 'ห้องเรียน' : terms.groupSub;
  const courseWord = isSchool ? 'รายวิชา' : terms.course;
  const leaderWord = isSchool ? 'ครูผู้สอน' : terms.leader;
  const leaderShort = isSchool ? 'ครู' : terms.leader;
  const memberWord = terms.member;
  const todayStr = getLocalDateString();

  const availableCourses = useMemo<Course[]>(() => {
    if (courses.length > 0) return courses;
    return [
      {
        id: 'course-general-homeroom',
        schoolId,
        code: 'GEN-101',
        titleEn: isSchool ? 'General Classroom Session' : `${terms.orgUnit} General Session`,
        titleTh: isSchool ? 'คาบเรียนรวม / โฮมรูม' : `รอบลงเวลารวม (${terms.orgUnit})`,
        category: 'core',
        credits: 1,
        teacherName: isSchool ? 'ฝ่ายวิชาการ' : terms.leader,
        teacherEmail: '',
        department: isSchool ? 'วิชาการ' : terms.group,
        schedule: 'ทุกวัน',
        room: isSchool ? 'ทุกห้อง' : `ทุก${terms.groupSub}`,
        academicYear: '2569',
        semester: '1',
        enrolledStudentIds: students.map((s) => s.id),
        description: '',
      },
    ];
  }, [courses, isSchool, schoolId, students, terms.group, terms.groupSub, terms.leader, terms.orgUnit]);

  const teachablePeriods = useMemo(() => {
    const source = schoolPeriods.length > 0 ? schoolPeriods : DEFAULT_SCHOOL_PERIODS;
    const filtered = source.filter((p) => !p.isBreak && p.periodNumber > 0);
    return filtered.length > 0 ? filtered : DEFAULT_SCHOOL_PERIODS.filter((p) => !p.isBreak);
  }, [schoolPeriods]);

  const [teacherFilter, setTeacherFilter] = useState<string>('all');
  const teacherFilterOptions = useMemo(
    () => buildCourseTeacherOptions(availableCourses, teachers),
    [availableCourses, teachers]
  );
  const filteredCourses = useMemo(
    () =>
      availableCourses.filter((c) =>
        courseMatchesTeacherFilter(c, teacherFilter, teacherFilterOptions)
      ),
    [availableCourses, teacherFilter, teacherFilterOptions]
  );

  const [selectedCourseId, setSelectedCourseId] = useState<string>(availableCourses[0]?.id || '');
  const [selectedPeriodNum, setSelectedPeriodNum] = useState<number>(
    teachablePeriods[0]?.periodNumber || 1
  );
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);
  const [checkType, setCheckType] = useState<AttendanceCheckType>('check_in');
  const [ttlMinutes, setTtlMinutes] = useState<number>(5);

  const [sessions, setSessions] = useState<ExpiringPeriodQrSession[]>(() =>
    loadSavedPeriodQrSessions(schoolId)
  );
  const [activeSessionId, setActiveSessionId] = useState<string | null>(() => {
    const loaded = loadSavedPeriodQrSessions(schoolId);
    return loaded[0]?.id || null;
  });

  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [copiedField, setCopiedField] = useState<'url' | 'code' | null>(null);
  const [showFullscreenModal, setShowFullscreenModal] = useState(false);

  // Classroom GPS state (Requirement 1: Period check-in requires classroom GPS coordinates)
  const [classroomGps, setClassroomGps] = useState<ClassroomGpsConfig | null>(null);
  const [roomLatInput, setRoomLatInput] = useState('');
  const [roomLngInput, setRoomLngInput] = useState('');
  const [roomRadiusInput, setRoomRadiusInput] = useState<number>(50);
  const [isLocatingRoom, setIsLocatingRoom] = useState(false);
  const [gpsFeedback, setGpsFeedback] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);

  // Teacher proxy roster state (Requirement 3: Check in students without mobile phones)
  const [rosterSearch, setRosterSearch] = useState('');
  const [rosterFilter, setRosterFilter] = useState<'all' | 'unchecked' | 'proxy' | 'mobile'>('all');
  const [proxyNotice, setProxyNotice] = useState<string | null>(null);

  // Keep selectedCourseId valid if school or teacher filter changes
  useEffect(() => {
    const pool = filteredCourses.length > 0 ? filteredCourses : availableCourses;
    if (!pool.some((c) => c.id === selectedCourseId)) {
      setSelectedCourseId(pool[0]?.id || '');
    }
  }, [filteredCourses, availableCourses, selectedCourseId]);

  useEffect(() => {
    const loaded = loadSavedPeriodQrSessions(schoolId);
    setSessions(loaded);
    setActiveSessionId(loaded[0]?.id || null);
  }, [schoolId]);

  // 1-second live countdown ticker
  useEffect(() => {
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const selectedCourse =
    availableCourses.find((c) => c.id === selectedCourseId) || availableCourses[0];
  const selectedPeriodInfo =
    teachablePeriods.find((p) => p.periodNumber === selectedPeriodNum) || teachablePeriods[0];

  // Sync saved classroom GPS whenever course changes
  useEffect(() => {
    if (!selectedCourse) return;
    const saved = findClassroomGpsConfig(schoolId, {
      courseId: selectedCourse.id,
      room: selectedCourse.room,
    });
    setClassroomGps(saved);
    setRoomLatInput(saved ? String(saved.lat) : '');
    setRoomLngInput(saved ? String(saved.lng) : '');
    setRoomRadiusInput(saved?.radiusMeters || 50);
    setGpsFeedback(null);
  }, [schoolId, selectedCourse]);

  const parsedRoomLat = roomLatInput.trim() !== '' ? Number(roomLatInput) : NaN;
  const parsedRoomLng = roomLngInput.trim() !== '' ? Number(roomLngInput) : NaN;
  const hasValidClassroomGps = isValidCoordinatePair(parsedRoomLat, parsedRoomLng);

  const handleDetectClassroomGps = () => {
    if (!navigator.geolocation) {
      setGpsFeedback({
        type: 'error',
        text: 'เบราว์เซอร์ไม่รองรับ GPS อัตโนมัติ กรุณากรอกละติจูด/ลองจิจูดด้วยตนเอง',
      });
      return;
    }
    setIsLocatingRoom(true);
    setGpsFeedback(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        setRoomLatInput(String(lat));
        setRoomLngInput(String(lng));
        saveClassroomGpsConfig(schoolId, {
          roomLabel: selectedCourse?.room || selectedCourse?.titleTh || roomWord,
          courseId: selectedCourse?.id,
          lat,
          lng,
          radiusMeters: roomRadiusInput,
          updatedBy: currentUser?.fullNameTh || currentUser?.fullNameEn || leaderWord,
        });
        const fresh = findClassroomGpsConfig(schoolId, {
          courseId: selectedCourse?.id,
          room: selectedCourse?.room,
        });
        setClassroomGps(fresh);
        setIsLocatingRoom(false);
        setGpsFeedback({
          type: 'ok',
          text: isSchool
            ? `ดึงและบันทึกพิกัดห้องเรียนสำเร็จ (${lat}, ${lng} · รัศมี ${roomRadiusInput} ม.)`
            : `ดึงและบันทึกพิกัด${roomWord}สำเร็จ (${lat}, ${lng} · รัศมี ${roomRadiusInput} ม.)`,
        });
      },
      () => {
        setIsLocatingRoom(false);
        setGpsFeedback({
          type: 'error',
          text: 'ไม่สามารถอ่านตำแหน่ง GPS ได้ กรุณาอนุญาตการเข้าถึงตำแหน่งหรือกรอกพิกัดด้วยตนเอง',
        });
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleSaveClassroomGps = () => {
    if (!hasValidClassroomGps) {
      setGpsFeedback({
        type: 'error',
        text: isSchool
          ? 'กรุณาระบุพิกัดละติจูด/ลองจิจูดของห้องเรียนให้ถูกต้องก่อนบันทึก'
          : `กรุณาระบุพิกัดละติจูด/ลองจิจูดของ${roomWord}ให้ถูกต้องก่อนบันทึก`,
      });
      return;
    }
    saveClassroomGpsConfig(schoolId, {
      roomLabel: selectedCourse?.room || selectedCourse?.titleTh || roomWord,
      courseId: selectedCourse?.id,
      lat: parsedRoomLat,
      lng: parsedRoomLng,
      radiusMeters: roomRadiusInput,
      updatedBy: currentUser?.fullNameTh || currentUser?.fullNameEn || leaderWord,
    });
    const fresh = findClassroomGpsConfig(schoolId, {
      courseId: selectedCourse?.id,
      room: selectedCourse?.room,
    });
    setClassroomGps(fresh);
    setGpsFeedback({
      type: 'ok',
      text: isSchool
        ? `บันทึกพิกัดห้องเรียน ${selectedCourse?.room || selectedCourse?.code || ''} เรียบร้อยแล้ว`
        : `บันทึกพิกัด${roomWord} ${selectedCourse?.room || selectedCourse?.code || ''} เรียบร้อยแล้ว`,
    });
  };

  const activeSession = useMemo(
    () => sessions.find((s) => s.id === activeSessionId) || sessions[0] || null,
    [sessions, activeSessionId]
  );

  const rosterCourse = useMemo(() => {
    if (activeSession) {
      return availableCourses.find((c) => c.id === activeSession.courseId) || selectedCourse;
    }
    return selectedCourse;
  }, [activeSession, availableCourses, selectedCourse]);

  const rosterStudents = useMemo(() => {
    if (!rosterCourse) return students;
    if (rosterCourse.enrolledStudentIds && rosterCourse.enrolledStudentIds.length > 0) {
      const set = new Set(rosterCourse.enrolledStudentIds);
      const matched = students.filter((s) => set.has(s.id));
      if (matched.length > 0) return matched;
    }
    if (rosterCourse.room) {
      const roomLower = rosterCourse.room.trim().toLowerCase();
      const matched = students.filter((s) => (s.room || '').trim().toLowerCase() === roomLower);
      if (matched.length > 0) return matched;
    }
    return students;
  }, [rosterCourse, students]);

  const enrolledCountForSelectedCourse = useMemo(() => {
    if (!selectedCourse) return students.length;
    if (selectedCourse.enrolledStudentIds && selectedCourse.enrolledStudentIds.length > 0) {
      return selectedCourse.enrolledStudentIds.length;
    }
    if (selectedCourse.room) {
      const matched = students.filter(
        (s) => s.room?.trim().toLowerCase() === selectedCourse.room.trim().toLowerCase()
      );
      if (matched.length > 0) return matched.length;
    }
    return students.length;
  }, [selectedCourse, students]);

  const rosterCourseId = activeSession?.courseId || selectedCourse?.id || '';
  const rosterPeriodNumber = activeSession?.periodNumber ?? selectedPeriodNum;
  const rosterDate = activeSession?.date || selectedDate;
  const rosterTimeSlot =
    activeSession?.timeSlot ||
    (selectedPeriodInfo ? `${selectedPeriodInfo.startTime} - ${selectedPeriodInfo.endTime}` : '08:30 - 09:20');

  const sessionAttendanceByStudent = useMemo(() => {
    const map = new Map<string, PeriodAttendanceRecord>();
    periodAttendance.forEach((p) => {
      if (
        p.courseId === rosterCourseId &&
        p.periodNumber === rosterPeriodNumber &&
        p.date === rosterDate &&
        (p.recordType || 'check_in') === 'check_in'
      ) {
        map.set(p.studentId, p);
      }
    });
    return map;
  }, [periodAttendance, rosterCourseId, rosterPeriodNumber, rosterDate]);

  const checkedInCountForSession = useMemo(() => {
    if (!activeSession) return 0;
    return periodAttendance.filter(
      (p) =>
        p.courseId === activeSession.courseId &&
        p.periodNumber === activeSession.periodNumber &&
        p.date === activeSession.date &&
        (p.status === 'present' || p.status === 'late')
    ).length;
  }, [activeSession, periodAttendance]);

  const handleTeacherProxyAccept = (
    student: Student,
    status: 'present' | 'late' | 'excused' | 'absent',
    isNoPhone = false
  ) => {
    if (!onRecordPeriodAttendance || !rosterCourse) return;
    const existing = sessionAttendanceByStudent.get(student.id);
    const teacherName =
      currentUser?.fullNameTh || currentUser?.fullNameEn || rosterCourse.teacherName || leaderWord;
    const rec: PeriodAttendanceRecord = {
      id: existing?.id || `patt-proxy-${Date.now()}-${student.id}`,
      schoolId,
      courseId: rosterCourse.id,
      courseCode: rosterCourse.code || 'GEN-101',
      periodNumber: rosterPeriodNumber,
      timeSlot: rosterTimeSlot,
      date: rosterDate,
      studentId: student.id,
      status,
      recordType: 'check_in',
      verifiedByTeacherId: currentUser?.id || 'usr-teacher',
      verifiedByTeacherName: teacherName,
      checkMethod: 'teacher_proxy',
      remarks: isNoPhone
        ? `${leaderShort}กดรับเช็คชื่อแทน (${memberWord}ไม่มีมือถือ) · ${rosterCourse.code} ${periodShortWord} ${rosterPeriodNumber}`
        : `${leaderShort}เช็คชื่อราย${periodShortWord} (${rosterCourse.code} ${periodShortWord} ${rosterPeriodNumber})`,
    };
    onRecordPeriodAttendance([rec]);
    setProxyNotice(
      isNoPhone
        ? `${leaderShort}กดรับเช็คชื่อแทน "${student.firstNameTh} ${student.lastNameTh}" (กรณีไม่มีมือถือ) เรียบร้อยแล้ว`
        : `บันทึกสถานะ "${student.firstNameTh} ${student.lastNameTh}" เรียบร้อยแล้ว`
    );
    window.setTimeout(() => setProxyNotice(null), 3500);
  };

  const handleGenerateQr = (overrideConfig?: {
    courseId?: string;
    periodNumber?: number;
    ttlMinutes?: number;
  }) => {
    const courseObj =
      availableCourses.find((c) => c.id === (overrideConfig?.courseId || selectedCourse?.id)) ||
      selectedCourse;
    const savedGps = findClassroomGpsConfig(schoolId, {
      courseId: courseObj.id,
      room: courseObj.room,
    });
    const effectiveLat = hasValidClassroomGps ? parsedRoomLat : savedGps?.lat;
    const effectiveLng = hasValidClassroomGps ? parsedRoomLng : savedGps?.lng;
    const effectiveRadius = hasValidClassroomGps
      ? roomRadiusInput
      : savedGps?.radiusMeters || 50;

    if (!isValidCoordinatePair(effectiveLat, effectiveLng)) {
      setGpsFeedback({
        type: 'error',
        text: isSchool
          ? 'กรุณาตั้งค่าพิกัดห้องเรียน (GPS) ก่อนสร้าง QR Code เช็คชื่อรายคาบ'
          : `กรุณาตั้งค่าพิกัด${roomWord} (GPS) ก่อนสร้าง QR Code เช็คชื่อ`,
      });
      return;
    }

    // Persist classroom GPS automatically when generating QR
    saveClassroomGpsConfig(schoolId, {
      roomLabel: courseObj.room || courseObj.titleTh || roomWord,
      courseId: courseObj.id,
      lat: Number(effectiveLat),
      lng: Number(effectiveLng),
      radiusMeters: effectiveRadius,
      updatedBy: currentUser?.fullNameTh || currentUser?.fullNameEn || leaderWord,
    });
    setClassroomGps(
      findClassroomGpsConfig(schoolId, { courseId: courseObj.id, room: courseObj.room })
    );

    const pNum = overrideConfig?.periodNumber ?? selectedPeriodNum;
    const periodObj =
      teachablePeriods.find((p) => p.periodNumber === pNum) || selectedPeriodInfo;
    const ttl = overrideConfig?.ttlMinutes ?? ttlMinutes;

    const newSession = buildExpiringPeriodQrSession({
      schoolId,
      courseId: courseObj.id,
      courseCode: courseObj.code,
      courseTitle: lang === 'th' ? courseObj.titleTh : courseObj.titleEn || courseObj.titleTh,
      periodNumber: pNum,
      timeSlot: periodObj ? `${periodObj.startTime} - ${periodObj.endTime}` : '08:30 - 09:20',
      date: selectedDate,
      checkType,
      ttlMinutes: ttl,
      roomLabel: courseObj.room || courseObj.titleTh,
      classroomLat: Number(effectiveLat),
      classroomLng: Number(effectiveLng),
      classroomRadiusMeters: effectiveRadius,
    });

    setSessions((prev) => {
      const updated = [newSession, ...prev].slice(0, 10);
      savePeriodQrSessions(schoolId, updated);
      return updated;
    });
    setActiveSessionId(newSession.id);
    setNowMs(Date.now());
  };

  const handleRevokeSession = (session: ExpiringPeriodQrSession) => {
    revokePeriodQrToken(schoolId, session.token);
    revokePeriodQrToken(schoolId, session.shortCode);
    const revokedAt = Date.now();
    setSessions((prev) => {
      const updated = prev.map((s) => (s.id === session.id ? { ...s, revokedAt } : s));
      savePeriodQrSessions(schoolId, updated);
      return updated;
    });
  };

  const handleCopy = async (text: string, type: 'url' | 'code') => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      }
      setCopiedField(type);
      window.setTimeout(() => setCopiedField(null), 2500);
    } catch {
      setCopiedField(type);
      window.setTimeout(() => setCopiedField(null), 2500);
    }
  };

  const remainingMs = activeSession
    ? activeSession.revokedAt
      ? 0
      : Math.max(0, activeSession.expiresAt - nowMs)
    : 0;
  const totalDurationMs = activeSession
    ? Math.max(1, activeSession.expiresAt - activeSession.issuedAt)
    : 1;
  const remainingPct = activeSession
    ? Math.min(100, Math.max(0, Math.round((remainingMs / totalDurationMs) * 100)))
    : 0;
  const isExpired = Boolean(activeSession && (activeSession.revokedAt || remainingMs <= 0));
  const isRevoked = Boolean(activeSession?.revokedAt);

  // Quick presets from today's timetable
  const todayDayKey = (['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as const)[
    new Date().getDay()
  ];
  const todaySlots = useMemo(
    () =>
      timetableSlots
        .filter((s) => s.dayOfWeek === todayDayKey)
        .slice()
        .sort((a, b) => a.periodNumber - b.periodNumber),
    [timetableSlots, todayDayKey]
  );

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Generator Form */}
        <div className="lg:col-span-5 rounded-xl bg-[var(--color-card)] border border-[var(--color-border)] p-4 sm:p-5 space-y-4">
          <div className="flex items-start justify-between gap-2 pb-3 border-b border-[var(--color-border)]">
            <div>
              <h2 className="text-sm font-bold text-[var(--color-text-title)] flex items-center gap-2">
                <QrCode className="w-4 h-4 text-[var(--color-primary-text)] shrink-0" />
                <span>
                  {lang === 'th'
                    ? isSchool
                      ? 'สร้าง QR Code เช็คชื่อรายคาบแบบจำกัดเวลา'
                      : `สร้าง QR Code เช็คชื่อราย${periodShortWord}แบบจำกัดเวลา`
                    : 'Expiring Session QR Generator'}
                </span>
              </h2>
              <p className="text-xs text-[var(--color-text-muted)] mt-0.5">
                {lang === 'th'
                  ? isSchool
                    ? 'กำหนดรายวิชา คาบเรียน และอายุการใช้งานเพื่อให้นักเรียนสแกนเข้าเรียนได้รวดเร็วและป้องกันการใช้รหัสซ้ำ'
                    : `กำหนด${courseWord} ${periodWord} และอายุการใช้งานเพื่อให้${memberWord}สแกนเช็คชื่อได้รวดเร็วและป้องกันการใช้รหัสซ้ำ`
                  : 'Generate a temporary QR code scoped to a session that automatically expires after the countdown.'}
              </p>
            </div>
          </div>

          {todaySlots.length > 0 && (
            <div className="space-y-1.5">
              <span className="text-[11px] font-semibold text-[var(--color-text-muted)] block">
                {lang === 'th'
                  ? isSchool
                    ? 'เลือกด่วนจากตารางสอนวันนี้:'
                    : 'เลือกด่วนจากตารางงาน/รอบวันนี้:'
                  : "Quick select from today's schedule:"}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {todaySlots.slice(0, 6).map((slot) => {
                  const matchedCourse = availableCourses.find(
                    (c) => c.id === slot.courseId || c.code === slot.courseCode
                  );
                  return (
                    <button
                      key={slot.id}
                      type="button"
                      onClick={() => {
                        if (matchedCourse) setSelectedCourseId(matchedCourse.id);
                        setSelectedPeriodNum(slot.periodNumber);
                        setSelectedDate(todayStr);
                      }}
                      className="px-2.5 py-1 rounded-md border border-[var(--color-border)] bg-[var(--color-card-subtle)] hover:bg-[var(--color-primary-light)] text-[11px] font-semibold text-[var(--color-text-title)] cursor-pointer tabular-nums whitespace-nowrap"
                    >
                      {lang === 'th' ? `${periodShortWord} ${slot.periodNumber}` : `S${slot.periodNumber}`} ·{' '}
                      {slot.courseCode}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {teacherFilterOptions.length > 0 && (
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--color-text-muted)] mb-1">
                    {lang === 'th'
                      ? isSchool
                        ? 'กรองวิชาตามรายชื่อครู'
                        : `กรองตามรายชื่อ${leaderWord}`
                      : `Filter by ${leaderWord}`}
                  </label>
                  <select
                    aria-label={isSchool ? 'กรองวิชาตามรายชื่อครู' : `กรองตามรายชื่อ${leaderWord}`}
                    value={teacherFilter}
                    onChange={(e) => setTeacherFilter(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-[var(--color-text-title)] text-xs focus:outline-hidden focus:ring-1 focus:ring-[var(--color-primary)]"
                  >
                    <option value="all">
                      {lang === 'th'
                        ? isSchool
                          ? `ครูผู้สอนทุกคน (${teacherFilterOptions.length})`
                          : `${leaderWord}ทุกคน (${teacherFilterOptions.length})`
                        : `All ${terms.leaderPlural} (${teacherFilterOptions.length})`}
                    </option>
                    {teacherFilterOptions.map((opt) => (
                      <option key={opt.key} value={opt.key}>
                        {opt.label} ({opt.count} {isSchool ? 'วิชา' : 'รายการ'})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className={teacherFilterOptions.length > 0 ? '' : 'sm:col-span-2'}>
                <label className="block text-[11px] font-semibold text-[var(--color-text-muted)] mb-1">
                  {lang === 'th'
                    ? isSchool
                      ? 'รายวิชา / ห้องเรียน'
                      : `${courseWord} / ${roomWord}`
                    : `${courseWord} / ${roomWord}`}
                </label>
                <select
                  value={selectedCourse?.id || ''}
                  onChange={(e) => setSelectedCourseId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-[var(--color-text-title)] text-xs focus:outline-hidden focus:ring-1 focus:ring-[var(--color-primary)]"
                >
                  {filteredCourses.map((course) => (
                    <option key={course.id} value={course.id}>
                      {course.code} — {lang === 'th' ? course.titleTh : course.titleEn}{' '}
                      {course.room ? `(${course.room})` : ''}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-[var(--color-text-muted)] mb-1">
                  {lang === 'th' ? periodWord : terms.periodUnit}
                </label>
                <select
                  value={selectedPeriodNum}
                  onChange={(e) => setSelectedPeriodNum(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-[var(--color-text-title)] text-xs tabular-nums focus:outline-hidden focus:ring-1 focus:ring-[var(--color-primary)]"
                >
                  {teachablePeriods.map((p) => (
                    <option key={p.periodNumber} value={p.periodNumber}>
                      {lang === 'th'
                        ? isSchool
                          ? `คาบที่ ${p.periodNumber} (${p.startTime} - ${p.endTime})`
                          : `${periodShortWord} ${p.periodNumber} (${p.startTime} - ${p.endTime})`
                        : `${terms.periodUnit} ${p.periodNumber} (${p.startTime} - ${p.endTime})`}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[var(--color-text-muted)] mb-1">
                  {lang === 'th' ? 'วันที่เช็คชื่อ' : 'Date'}
                </label>
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value || todayStr)}
                  className="w-full px-3 py-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-[var(--color-text-title)] text-xs tabular-nums focus:outline-hidden focus:ring-1 focus:ring-[var(--color-primary)]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[var(--color-text-muted)] mb-1">
                {lang === 'th' ? 'ประเภทการเช็คชื่อ' : 'Check-in Direction'}
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setCheckType('check_in')}
                  className={`py-2 px-3 rounded-lg border text-xs font-semibold cursor-pointer transition whitespace-nowrap ${
                    checkType === 'check_in'
                      ? 'bg-[var(--color-primary)] text-white border-[var(--color-primary)]'
                      : 'bg-[var(--color-card-subtle)] text-[var(--color-text-body)] border-[var(--color-border)] hover:text-[var(--color-text-title)]'
                  }`}
                >
                  {lang === 'th'
                    ? isSchool
                      ? 'เช็คชื่อเข้าคาบ (Check-in)'
                      : `เช็คชื่อเข้า${periodShortWord} (Check-in)`
                    : `${terms.periodUnit} Check-in`}
                </button>
                <button
                  type="button"
                  onClick={() => setCheckType('check_out')}
                  className={`py-2 px-3 rounded-lg border text-xs font-semibold cursor-pointer transition whitespace-nowrap ${
                    checkType === 'check_out'
                      ? 'bg-[var(--color-primary)] text-white border-[var(--color-primary)]'
                      : 'bg-[var(--color-card-subtle)] text-[var(--color-text-body)] border-[var(--color-border)] hover:text-[var(--color-text-title)]'
                  }`}
                >
                  {lang === 'th'
                    ? isSchool
                      ? 'เช็คชื่อออกคาบ (Check-out)'
                      : `เช็คชื่อออก${periodShortWord} (Check-out)`
                    : `${terms.periodUnit} Check-out`}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[var(--color-text-muted)] mb-1">
                {lang === 'th' ? 'อายุการใช้งาน QR Code (หมดอายุอัตโนมัติ)' : 'QR Expiration Window'}
              </label>
              <div className="grid grid-cols-5 gap-1.5">
                {TTL_OPTIONS.map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => setTtlMinutes(mins)}
                    className={`py-1.5 rounded-lg border text-xs font-bold cursor-pointer transition tabular-nums whitespace-nowrap ${
                      ttlMinutes === mins
                        ? 'bg-[var(--color-primary)] text-white border-[var(--color-primary)]'
                        : 'bg-[var(--color-card-subtle)] text-[var(--color-text-body)] border-[var(--color-border)] hover:text-[var(--color-text-title)]'
                    }`}
                  >
                    {mins} {lang === 'th' ? 'น.' : 'm'}
                  </button>
                ))}
              </div>
            </div>

            {/* Mandatory Classroom GPS Configuration (Requirement 1) */}
            <div className="p-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] space-y-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-[11px] font-bold text-[var(--color-text-title)] flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[var(--color-primary-text)] shrink-0" />
                  <span>
                    {lang === 'th'
                      ? isSchool
                        ? 'พิกัดห้องเรียน (จำเป็นต้องตั้งค่าก่อนเช็คชื่อคาบ)'
                        : `พิกัด${roomWord} (จำเป็นต้องตั้งค่าก่อนเช็คชื่อ)`
                      : `${roomWord} GPS Geofence (Required)`}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={handleDetectClassroomGps}
                  disabled={isLocatingRoom}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--color-primary)] text-white text-[11px] font-bold cursor-pointer disabled:opacity-50"
                >
                  <LocateFixed className={`w-3.5 h-3.5 ${isLocatingRoom ? 'animate-spin' : ''}`} />
                  <span>
                    {isLocatingRoom
                      ? 'กำลังดึงพิกัด...'
                      : isSchool
                        ? 'ดึงพิกัดห้องเรียนนี้'
                        : `ดึงพิกัด${roomWord}นี้`}
                  </span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="number"
                  step="0.000001"
                  value={roomLatInput}
                  onChange={(e) => setRoomLatInput(e.target.value)}
                  placeholder="ละติจูด (Lat)"
                  aria-label={`ละติจูด${roomWord}`}
                  className="px-2.5 py-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] text-[var(--color-text-title)] text-xs font-mono"
                />
                <input
                  type="number"
                  step="0.000001"
                  value={roomLngInput}
                  onChange={(e) => setRoomLngInput(e.target.value)}
                  placeholder="ลองจิจูด (Lng)"
                  aria-label={`ลองจิจูด${roomWord}`}
                  className="px-2.5 py-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] text-[var(--color-text-title)] text-xs font-mono"
                />
                <div className="flex items-center gap-1.5">
                  <select
                    aria-label={`รัศมี${roomWord}`}
                    value={roomRadiusInput}
                    onChange={(e) => setRoomRadiusInput(Number(e.target.value))}
                    className="flex-1 px-2 py-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] text-[var(--color-text-title)] text-xs"
                  >
                    {[20, 30, 50, 80, 100, 150, 200].map((r) => (
                      <option key={r} value={r}>
                        รัศมี {r} ม.
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={handleSaveClassroomGps}
                    className="px-2.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-bold cursor-pointer shrink-0"
                  >
                    บันทึก
                  </button>
                </div>
              </div>

              {classroomGps ? (
                <p className="text-[11px] text-emerald-700 dark:text-emerald-300 font-semibold flex items-center gap-1 tabular-nums">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    พร้อมใช้งาน: {classroomGps.roomLabel} ({classroomGps.lat.toFixed(5)},{' '}
                    {classroomGps.lng.toFixed(5)} · รัศมี {classroomGps.radiusMeters} ม.)
                  </span>
                </p>
              ) : (
                <p className="text-[11px] text-amber-800 dark:text-amber-300 font-semibold flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {isSchool
                      ? 'ยังไม่ได้ตั้งค่าพิกัดห้องเรียน กรุณากด "ดึงพิกัดห้องเรียนนี้" หรือกรอกพิกัดก่อนสร้าง QR'
                      : `ยังไม่ได้ตั้งค่าพิกัด${roomWord} กรุณากด "ดึงพิกัด${roomWord}นี้" หรือกรอกพิกัดก่อนสร้าง QR`}
                  </span>
                </p>
              )}

              {gpsFeedback && (
                <p
                  className={`text-[11px] font-semibold ${
                    gpsFeedback.type === 'ok'
                      ? 'text-emerald-700 dark:text-emerald-300'
                      : 'text-rose-700 dark:text-rose-300'
                  }`}
                >
                  {gpsFeedback.text}
                </p>
              )}
            </div>

            <div className="pt-1">
              <button
                type="button"
                onClick={() => handleGenerateQr()}
                disabled={!hasValidClassroomGps}
                className="w-full py-2.5 px-4 rounded-xl bg-[var(--color-primary)] hover:opacity-95 disabled:opacity-45 disabled:cursor-not-allowed text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition"
              >
                <QrCode className="w-4 h-4" />
                <span>
                  {lang === 'th'
                    ? hasValidClassroomGps
                      ? `สร้าง QR Code ชั่วคราวพร้อมพิกัดจุดตรวจ (${ttlMinutes} นาที)`
                      : isSchool
                        ? 'ตั้งค่าพิกัดห้องเรียนก่อนสร้าง QR Code'
                        : `ตั้งค่าพิกัด${roomWord}ก่อนสร้าง QR Code`
                    : hasValidClassroomGps
                      ? `Generate ${ttlMinutes}-Min Expiring QR with GPS`
                      : `Configure ${roomWord} GPS to Generate QR`}
                </span>
              </button>
            </div>

            <div className="pt-2 border-t border-[var(--color-border)] flex items-center justify-between text-[11px] text-[var(--color-text-muted)] tabular-nums">
              <span className="inline-flex items-center gap-1">
                <Users className="w-3.5 h-3.5" />
                <span>
                  {lang === 'th'
                    ? isSchool
                      ? `นักเรียนในรายวิชา: ${enrolledCountForSelectedCourse} คน`
                      : `${terms.memberPlural}ใน${courseWord}: ${enrolledCountForSelectedCourse} คน`
                    : `${terms.memberPlural}: ${enrolledCountForSelectedCourse}`}
                </span>
              </span>
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>{lang === 'th' ? 'ตรวจสอบเวลาหมดอายุอัตโนมัติ' : 'Expiry enforced'}</span>
              </span>
            </div>
          </div>
        </div>

        {/* Right: Active Expiring QR Card & Live Countdown */}
        <div className="lg:col-span-7 rounded-xl bg-[var(--color-card)] border border-[var(--color-border)] p-4 sm:p-5 flex flex-col justify-between space-y-4">
          {!activeSession ? (
            <div className="flex-1 flex flex-col items-center justify-center py-12 text-center space-y-3">
              <Timer className="w-10 h-10 text-[var(--color-text-muted)]" />
              <div className="space-y-1 max-w-sm">
                <h3 className="text-sm font-bold text-[var(--color-text-title)]">
                  {lang === 'th'
                    ? isSchool
                      ? 'ยังไม่มี QR Code รายคาบที่ใช้งานอยู่'
                      : `ยังไม่มี QR Code เช็คชื่อที่ใช้งานอยู่`
                    : 'No Active Expiring QR Session'}
                </h3>
                <p className="text-xs text-[var(--color-text-muted)]">
                  {lang === 'th'
                    ? isSchool
                      ? 'เลือกรายวิชา คาบเรียน และระยะเวลาที่ต้องการทางด้านซ้าย แล้วกดสร้าง QR Code เพื่อให้นักเรียนสแกนเช็คชื่อ'
                      : `เลือก${courseWord} ${periodWord} และระยะเวลาที่ต้องการทางด้านซ้าย แล้วกดสร้าง QR Code เพื่อให้${memberWord}สแกนเช็คชื่อ`
                    : 'Select a session and validity window on the left to generate a temporary QR code.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleGenerateQr()}
                className="px-4 py-2 rounded-lg bg-[var(--color-primary)] text-white text-xs font-bold cursor-pointer"
              >
                {lang === 'th' ? 'สร้าง QR ทันที' : 'Generate Now'}
              </button>
            </div>
          ) : (
            <>
              {/* Session Header + Countdown */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[var(--color-border)]">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                    <h3 className="text-sm font-bold text-[var(--color-text-title)] truncate">
                      {activeSession.courseCode} · {activeSession.courseTitle}
                    </h3>
                    <span className="text-xs font-semibold text-[var(--color-text-muted)] tabular-nums">
                      {lang === 'th'
                        ? isSchool
                          ? `คาบที่ ${activeSession.periodNumber} (${activeSession.timeSlot})`
                          : `${periodShortWord} ${activeSession.periodNumber} (${activeSession.timeSlot})`
                        : `${terms.periodUnit} ${activeSession.periodNumber} (${activeSession.timeSlot})`}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--color-text-muted)] mt-0.5 tabular-nums">
                    {activeSession.date} ·{' '}
                    {activeSession.checkType === 'check_in'
                      ? lang === 'th'
                        ? isSchool
                          ? 'เช็คชื่อเข้าคาบ'
                          : `เช็คชื่อเข้า${periodShortWord}`
                        : 'Check-in'
                      : lang === 'th'
                        ? isSchool
                          ? 'เช็คชื่อออกคาบ'
                          : `เช็คชื่อออก${periodShortWord}`
                        : 'Check-out'}{' '}
                    ·{' '}
                    {lang === 'th'
                      ? `เช็คชื่อแล้ว ${checkedInCountForSession} คน`
                      : `${checkedInCountForSession} checked in`}
                  </p>
                  {isValidCoordinatePair(activeSession.classroomLat, activeSession.classroomLng) && (
                    <p className="text-[11px] text-emerald-700 dark:text-emerald-300 font-semibold mt-0.5 flex items-center gap-1 tabular-nums">
                      <MapPin className="w-3 h-3 shrink-0" />
                      <span>
                        พิกัดจุดตรวจ {activeSession.roomLabel || roomWord}:{' '}
                        {Number(activeSession.classroomLat).toFixed(5)},{' '}
                        {Number(activeSession.classroomLng).toFixed(5)} (รัศมี{' '}
                        {activeSession.classroomRadiusMeters || 50} ม.)
                      </span>
                    </p>
                  )}
                </div>

                {/* Live Countdown Readout */}
                <div className="flex items-center gap-3 shrink-0">
                  <div className="text-right">
                    <div
                      className={`text-xl font-mono font-bold tabular-nums leading-none ${
                        isExpired
                          ? 'text-rose-600 dark:text-rose-400'
                          : remainingPct <= 25
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      {isExpired ? '00:00' : formatCountdownMmSs(remainingMs)}
                    </div>
                    <div className="text-[11px] text-[var(--color-text-muted)] tabular-nums mt-0.5">
                      {isRevoked
                        ? lang === 'th'
                          ? 'ยกเลิกการใช้งานแล้ว'
                          : 'Revoked'
                        : isExpired
                          ? lang === 'th'
                            ? 'หมดอายุแล้ว'
                            : 'Expired'
                          : lang === 'th'
                            ? `หมดอายุ ${new Date(activeSession.expiresAt).toLocaleTimeString('th-TH', {
                                hour: '2-digit',
                                minute: '2-digit',
                                second: '2-digit',
                              })} น.`
                            : `Expires ${new Date(activeSession.expiresAt).toLocaleTimeString('en-US', {
                                hour: '2-digit',
                                minute: '2-digit',
                                second: '2-digit',
                              })}`}
                    </div>
                  </div>
                </div>
              </div>

              {/* Expiration Progress Bar */}
              <div className="w-full h-1.5 rounded-full bg-[var(--color-card-subtle)] border border-[var(--color-border)] overflow-hidden">
                <div
                  className={`h-full transition-all duration-500 ${
                    isExpired
                      ? 'bg-rose-600'
                      : remainingPct <= 25
                        ? 'bg-amber-500'
                        : 'bg-emerald-600'
                  }`}
                  style={{ width: `${isExpired ? 0 : remainingPct}%` }}
                />
              </div>

              {/* QR Code Display + Details */}
              <div className="flex flex-col sm:flex-row items-center gap-5 py-1">
                <div className="relative shrink-0">
                  <div className={isExpired ? 'opacity-25 blur-[1px] transition' : 'transition'}>
                    <QrCodeMatrix
                      value={activeSession.url}
                      size={208}
                      label={`Expiring QR for ${activeSession.courseCode} Period ${activeSession.periodNumber}`}
                    />
                  </div>
                  {isExpired && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center p-3 text-center">
                      <span className="text-xs font-bold text-rose-700 dark:text-rose-300 bg-[var(--color-card)] px-3 py-1.5 rounded-lg border border-rose-300 dark:border-rose-700 shadow-xs">
                        {isRevoked
                          ? lang === 'th'
                            ? 'QR ถูกยกเลิกแล้ว'
                            : 'QR Revoked'
                          : lang === 'th'
                            ? 'QR หมดอายุแล้ว'
                            : 'QR Expired'}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          handleGenerateQr({
                            courseId: activeSession.courseId,
                            periodNumber: activeSession.periodNumber,
                            ttlMinutes: activeSession.ttlMinutes,
                          })
                        }
                        className="mt-2 px-3 py-1.5 rounded-lg bg-[var(--color-primary)] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>{lang === 'th' ? 'สร้างรอบใหม่' : 'Regenerate'}</span>
                      </button>
                    </div>
                  )}
                </div>

                <div className="flex-1 min-w-0 w-full space-y-3 text-xs">
                  <div className="space-y-1">
                    <span className="text-[11px] font-semibold text-[var(--color-text-muted)] block">
                      {lang === 'th'
                        ? `รหัสเช็คชื่อสำรอง (กรณี${memberWord}พิมพ์กรอกเอง):`
                        : 'Manual Passcode Fallback:'}
                    </span>
                    <div className="flex items-center gap-2">
                      <code className="flex-1 px-3 py-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] font-mono font-bold text-sm text-[var(--color-text-title)] tracking-wide tabular-nums">
                        {activeSession.shortCode}
                      </code>
                      <button
                        type="button"
                        onClick={() => handleCopy(activeSession.shortCode, 'code')}
                        disabled={isExpired}
                        className="px-3 py-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] hover:bg-[var(--color-primary-light)] text-[var(--color-text-title)] font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-40 whitespace-nowrap"
                      >
                        {copiedField === 'code' ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>{copiedField === 'code' ? (lang === 'th' ? 'คัดลอกแล้ว' : 'Copied') : lang === 'th' ? 'คัดลอกรหัส' : 'Copy'}</span>
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <span className="text-[11px] font-semibold text-[var(--color-text-muted)] block">
                      {lang === 'th'
                        ? isSchool
                          ? 'ลิงก์เช็คชื่อรายคาบ (มี Timestamp หมดอายุ):'
                          : 'ลิงก์เช็คชื่อ (มี Timestamp หมดอายุ):'
                        : 'Expiring Check-in URL:'}
                    </span>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        readOnly
                        value={activeSession.url}
                        aria-label="Expiring period check-in URL"
                        className="flex-1 min-w-0 px-3 py-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] font-mono text-[11px] text-[var(--color-text-body)] focus:outline-hidden truncate"
                      />
                      <button
                        type="button"
                        onClick={() => handleCopy(activeSession.url, 'url')}
                        disabled={isExpired}
                        className="px-3 py-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] hover:bg-[var(--color-primary-light)] text-[var(--color-text-title)] font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-40 whitespace-nowrap"
                      >
                        {copiedField === 'url' ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>{copiedField === 'url' ? (lang === 'th' ? 'คัดลอกแล้ว' : 'Copied') : lang === 'th' ? 'คัดลอกลิงก์' : 'Copy Link'}</span>
                      </button>
                    </div>
                  </div>

                  {/* Session Controls */}
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setShowFullscreenModal(true)}
                      disabled={isExpired}
                      className="px-3 py-1.5 rounded-lg bg-[var(--color-primary)] hover:opacity-95 text-white font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-40 whitespace-nowrap"
                    >
                      <Maximize2 className="w-3.5 h-3.5" />
                      <span>
                        {lang === 'th'
                          ? isSchool
                            ? 'แสดงเต็มจอห้องเรียน'
                            : 'แสดงเต็มจอ (Projector)'
                          : 'Projector Mode'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        handleGenerateQr({
                          courseId: activeSession.courseId,
                          periodNumber: activeSession.periodNumber,
                          ttlMinutes: activeSession.ttlMinutes,
                        })
                      }
                      className="px-3 py-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] hover:bg-[var(--color-primary-light)] text-[var(--color-text-title)] font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>{lang === 'th' ? 'รีเฟรช QR ใหม่' : 'Regenerate'}</span>
                    </button>

                    {!isExpired && (
                      <button
                        type="button"
                        onClick={() => handleRevokeSession(activeSession)}
                        className="px-3 py-1.5 rounded-lg border border-rose-300 dark:border-rose-700 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/50 font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                      >
                        <Ban className="w-3.5 h-3.5" />
                        <span>{lang === 'th' ? 'ยกเลิก QR ทันที' : 'Revoke Now'}</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Live Roster & Teacher Proxy Check-in for Students Without Phones (Requirement 3) */}
      {onRecordPeriodAttendance && rosterCourse && (
        <div className="rounded-xl bg-[var(--color-card)] border border-[var(--color-border)] overflow-hidden">
          <div className="px-4 py-3 border-b border-[var(--color-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-bold text-[var(--color-text-title)] flex items-center gap-1.5">
                <UserCheck className="w-4 h-4 text-[var(--color-primary-text)] shrink-0" />
                <span>
                  {isSchool
                    ? 'ตรวจเช็คชื่อรายคาบ · กรณีนักเรียนไม่มีมือถือเช็คอิน (ให้ครูกดรับแทน)'
                    : `ตรวจเช็คชื่อ · กรณี${memberWord}ไม่มีมือถือเช็คอิน (ให้${leaderShort}กดรับแทน)`}
                </span>
              </h3>
              <p className="text-[11px] text-[var(--color-text-muted)] mt-0.5 tabular-nums">
                {rosterCourse.code} {rosterCourse.titleTh} · {isSchool ? `คาบที่ ${rosterPeriodNumber}` : `${periodShortWord} ${rosterPeriodNumber}`} · วันที่ {rosterDate} · เช็คชื่อแล้ว{' '}
                {sessionAttendanceByStudent.size}/{rosterStudents.length} คน
              </p>
            </div>
            <div className="relative w-full sm:w-56">
              <Search className="w-3.5 h-3.5 text-[var(--color-text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={rosterSearch}
                onChange={(e) => setRosterSearch(e.target.value)}
                placeholder={`ค้นหาชื่อ / ${terms.memberIdLabel}...`}
                className="w-full pl-8 pr-2.5 py-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-xs text-[var(--color-text-title)]"
              />
            </div>
          </div>

          <div className="px-4 py-2 border-b border-[var(--color-border)] bg-[var(--color-card-subtle)] flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              {(
                [
                  { id: 'all', label: `ทั้งหมด (${rosterStudents.length})` },
                  {
                    id: 'unchecked',
                    label: `ยังไม่เช็คชื่อ (${rosterStudents.filter((s) => !sessionAttendanceByStudent.has(s.id)).length})`,
                  },
                  {
                    id: 'proxy',
                    label: `${leaderShort}กดรับแทน (${Array.from(sessionAttendanceByStudent.values()).filter((r) => r.checkMethod === 'teacher_proxy').length})`,
                  },
                  {
                    id: 'mobile',
                    label: `สแกนมือถือ/QR (${Array.from(sessionAttendanceByStudent.values()).filter((r) => r.checkMethod === 'qr_code' || r.checkMethod === 'student_mobile').length})`,
                  },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setRosterFilter(tab.id)}
                  className={`px-2.5 py-1 rounded-md border font-semibold cursor-pointer transition ${
                    rosterFilter === tab.id
                      ? 'bg-[var(--color-primary)] text-white border-[var(--color-primary)]'
                      : 'bg-[var(--color-card)] text-[var(--color-text-body)] border-[var(--color-border)]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            {proxyNotice && (
              <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>{proxyNotice}</span>
              </span>
            )}
          </div>

          <div className="divide-y divide-[var(--color-border)] max-h-[340px] overflow-y-auto">
            {rosterStudents
              .filter((st) => {
                const rec = sessionAttendanceByStudent.get(st.id);
                if (rosterFilter === 'unchecked' && rec) return false;
                if (rosterFilter === 'proxy' && rec?.checkMethod !== 'teacher_proxy') return false;
                if (
                  rosterFilter === 'mobile' &&
                  rec?.checkMethod !== 'qr_code' &&
                  rec?.checkMethod !== 'student_mobile'
                ) {
                  return false;
                }
                const q = rosterSearch.trim().toLowerCase();
                if (!q) return true;
                return (
                  `${st.firstNameTh} ${st.lastNameTh}`.toLowerCase().includes(q) ||
                  (st.studentIdNumber || '').toLowerCase().includes(q)
                );
              })
              .map((st) => {
                const rec = sessionAttendanceByStudent.get(st.id);
                const isMobileChecked =
                  rec?.checkMethod === 'qr_code' || rec?.checkMethod === 'student_mobile';
                const isProxyChecked = rec?.checkMethod === 'teacher_proxy';

                return (
                  <div
                    key={st.id}
                    className="px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img
                        src={st.avatarUrl}
                        alt={st.firstNameTh}
                        className="w-8 h-8 rounded-lg object-cover border border-[var(--color-border)] shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-bold text-[var(--color-text-title)] truncate">
                            {st.firstNameTh} {st.lastNameTh}
                          </span>
                          {isMobileChecked && (
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-200 text-[10px] font-bold">
                              <Smartphone className="w-2.5 h-2.5" />
                              <span>สแกน QR</span>
                            </span>
                          )}
                          {isProxyChecked && (
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-sky-100 dark:bg-sky-950 text-sky-800 dark:text-sky-200 text-[10px] font-bold">
                              <UserCheck className="w-2.5 h-2.5" />
                              <span>{leaderShort}กดรับแทน</span>
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] font-mono text-[var(--color-text-muted)] truncate">
                          {st.studentIdNumber} · {st.gradeLevel} {st.room}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-end gap-1.5 shrink-0">
                      {!isMobileChecked && (
                        <button
                          type="button"
                          onClick={() => handleTeacherProxyAccept(st, 'present', true)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer transition ${
                            isProxyChecked && rec?.status === 'present'
                              ? 'bg-sky-700 text-white border-sky-700'
                              : 'bg-sky-50 dark:bg-sky-950/60 hover:bg-sky-100 dark:hover:bg-sky-900 text-sky-900 dark:text-sky-200 border-sky-300 dark:border-sky-700'
                          }`}
                        >
                          <UserCheck className="w-3.5 h-3.5 shrink-0" />
                          <span>
                            {isProxyChecked && rec?.status === 'present'
                              ? 'รับแทนแล้ว ✓'
                              : 'ไม่มีมือถือ · กดรับแทน'}
                          </span>
                        </button>
                      )}
                      {(['present', 'late', 'excused', 'absent'] as const).map((pst) => (
                        <button
                          key={pst}
                          type="button"
                          onClick={() => handleTeacherProxyAccept(st, pst, false)}
                          className={`px-2 py-1 rounded-md text-[11px] font-bold cursor-pointer transition ${
                            rec?.status === pst
                              ? pst === 'present'
                                ? 'bg-emerald-700 text-white'
                                : pst === 'late'
                                  ? 'bg-amber-500 text-slate-950'
                                  : pst === 'excused'
                                    ? 'bg-[var(--color-primary)] text-white'
                                    : 'bg-rose-700 text-white'
                              : 'bg-[var(--color-card-subtle)] border border-[var(--color-border)] text-[var(--color-text-body)]'
                          }`}
                        >
                          {pst === 'present' ? 'มา' : pst === 'late' ? 'สาย' : pst === 'excused' ? 'ลา' : 'ขาด'}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* Recent Generated Period QR Sessions */}
      {sessions.length > 0 && (
        <div className="rounded-xl bg-[var(--color-card)] border border-[var(--color-border)] overflow-hidden">
          <div className="px-4 py-2.5 border-b border-[var(--color-border)] flex items-center justify-between">
            <h3 className="text-xs font-bold text-[var(--color-text-title)] flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-[var(--color-primary-text)]" />
              <span>
                {lang === 'th'
                  ? isSchool
                    ? 'ประวัติ QR รายคาบที่สร้างล่าสุด'
                    : 'ประวัติ QR เช็คชื่อที่สร้างล่าสุด'
                  : 'Recent Generated QR Sessions'}
              </span>
            </h3>
            <span className="text-[11px] text-[var(--color-text-muted)] tabular-nums">
              {sessions.length} {lang === 'th' ? 'รายการ' : 'sessions'}
            </span>
          </div>

          <div className="divide-y divide-[var(--color-border)]">
            {sessions.slice(0, 5).map((session) => {
              const sRemaining = session.revokedAt ? 0 : Math.max(0, session.expiresAt - nowMs);
              const sExpired = Boolean(session.revokedAt) || sRemaining <= 0;
              const isSelected = activeSession?.id === session.id;
              return (
                <div
                  key={session.id}
                  onClick={() => setActiveSessionId(session.id)}
                  className={`px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs cursor-pointer transition ${
                    isSelected
                      ? 'bg-[var(--color-primary-light)]'
                      : 'hover:bg-[var(--color-card-subtle)]'
                  }`}
                >
                  <div className="min-w-0 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                    <span className="font-bold text-[var(--color-text-title)] tabular-nums">
                      {session.courseCode} ·{' '}
                      {lang === 'th'
                        ? isSchool
                          ? `คาบที่ ${session.periodNumber}`
                          : `${periodShortWord} ${session.periodNumber}`
                        : `${terms.periodUnit} ${session.periodNumber}`}
                    </span>
                    <span className="text-[var(--color-text-muted)] truncate max-w-xs">
                      {session.courseTitle}
                    </span>
                    <span className="font-mono text-[11px] text-[var(--color-text-muted)] tabular-nums">
                      · {session.shortCode} · {session.date}
                    </span>
                  </div>

                  <div className="flex items-center gap-3 shrink-0 tabular-nums">
                    <span
                      className={`font-mono font-bold text-xs ${
                        sExpired
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      {session.revokedAt
                        ? lang === 'th'
                          ? 'ถูกยกเลิก'
                          : 'Revoked'
                        : sExpired
                          ? lang === 'th'
                            ? 'หมดอายุ'
                            : 'Expired'
                          : `${lang === 'th' ? 'เหลือ' : 'Left'} ${formatCountdownMmSs(sRemaining)}`}
                    </span>

                    {!sExpired && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRevokeSession(session);
                        }}
                        className="text-rose-700 dark:text-rose-300 hover:underline font-semibold text-xs cursor-pointer"
                      >
                        {lang === 'th' ? 'ยกเลิก' : 'Revoke'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Fullscreen Projector Modal */}
      <BaseModal
        isOpen={Boolean(showFullscreenModal && activeSession)}
        onClose={() => setShowFullscreenModal(false)}
        title={activeSession ? `${activeSession.courseCode} · ${activeSession.courseTitle}` : ''}
        subtitle={
          activeSession
            ? lang === 'th'
              ? isSchool
                ? `คาบที่ ${activeSession.periodNumber} (${activeSession.timeSlot}) · วันที่ ${activeSession.date}`
                : `${periodShortWord} ${activeSession.periodNumber} (${activeSession.timeSlot}) · วันที่ ${activeSession.date}`
              : `${terms.periodUnit} ${activeSession.periodNumber} (${activeSession.timeSlot}) · ${activeSession.date}`
            : undefined
        }
        icon={<QrCode className="w-4 h-4 text-[var(--color-primary-text)]" />}
        maxWidthClass="max-w-lg"
        bodyClassName="flex-1 min-h-0 overflow-y-auto p-6 space-y-5 text-center"
        footerClassName="justify-center"
        footer={
          activeSession ? (
            <>
              <button
                type="button"
                onClick={() => handleCopy(activeSession.url, 'url')}
                disabled={isExpired}
                className="px-4 py-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-[var(--color-text-title)] text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
              >
                {copiedField === 'url' ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{copiedField === 'url' ? (lang === 'th' ? 'คัดลอกลิงก์แล้ว' : 'Link Copied') : lang === 'th' ? 'คัดลอกลิงก์เช็คชื่อ' : 'Copy Link'}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowFullscreenModal(false)}
                className="px-4 py-2 rounded-lg bg-[var(--color-primary)] text-white text-xs font-bold cursor-pointer"
              >
                {lang === 'th' ? 'ปิดหน้าจอขยาย' : 'Close'}
              </button>
            </>
          ) : undefined
        }
      >
        {activeSession && (

            <div className="flex flex-col items-center justify-center space-y-3">
              <div
                className={`text-3xl font-mono font-bold tabular-nums ${
                  isExpired
                    ? 'text-rose-600 dark:text-rose-400'
                    : remainingPct <= 25
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-emerald-600 dark:text-emerald-400'
                }`}
              >
                {isExpired
                  ? lang === 'th'
                    ? 'หมดอายุแล้ว'
                    : 'EXPIRED'
                  : formatCountdownMmSs(remainingMs)}
              </div>

              <div className="relative">
                <div className={isExpired ? 'opacity-20 blur-[1px]' : ''}>
                  <QrCodeMatrix
                    value={activeSession.url}
                    size={288}
                    label={`Fullscreen QR ${activeSession.courseCode} Period ${activeSession.periodNumber}`}
                  />
                </div>
                {isExpired && (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <button
                      type="button"
                      onClick={() =>
                        handleGenerateQr({
                          courseId: activeSession.courseId,
                          periodNumber: activeSession.periodNumber,
                          ttlMinutes: activeSession.ttlMinutes,
                        })
                      }
                      className="px-4 py-2 rounded-xl bg-[var(--color-primary)] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-md"
                    >
                      <RefreshCw className="w-4 h-4" />
                      <span>{lang === 'th' ? 'สร้าง QR รอบใหม่ทันที' : 'Regenerate QR'}</span>
                    </button>
                  </div>
                )}
              </div>

              <div className="font-mono text-sm font-bold text-[var(--color-text-title)] tabular-nums">
                {activeSession.shortCode}
              </div>
              <p className="text-xs text-[var(--color-text-muted)]">
                {lang === 'th'
                  ? isSchool
                    ? 'ให้นักเรียนสแกน QR Code นี้ผ่านมือถือเพื่อเช็คชื่อเข้าคาบเรียนก่อนหมดเวลา'
                    : `ให้${memberWord}สแกน QR Code นี้ผ่านมือถือเพื่อเช็คชื่อก่อนหมดเวลา`
                  : `${terms.memberPlural} can scan this QR code on mobile to check in before the countdown ends.`}
              </p>
            </div>
        )}
      </BaseModal>
    </div>
  );
};
