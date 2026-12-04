import React, { useEffect, useMemo, useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  Clock,
  MessageCircle,
  Plus,
  Send,
  Settings2,
  UserCheck,
  Video,
  XCircle,
} from 'lucide-react';
import { BaseModal } from '../common/BaseModal';
import { PageHeader } from '../common/PageShell';
import { StatusBadge } from '../common/StatusBadge';
import { useToast } from '../common/ToastProvider';
import { useOrgTerminology } from '../../hooks/useOrgTerminology';
import {
  WEEKDAY_LABELS_TH,
  createDefaultOfficeHours,
  createParentAppointment,
  evaluateTeacherOfficeHours,
  loadParentChatWorkspace,
  saveTeacherOfficeHoursPolicy,
  sendParentTeacherMessage,
  updateParentAppointmentStatus,
} from '../../lib/parentTeacherChat';
import type {
  ParentAppointment,
  ParentTeacherMessage,
  ParentTeacherThread,
  Student,
  Teacher,
  TeacherOfficeHoursPolicy,
  WeekdayCode,
} from '../../types';

interface ParentTeacherChatPanelProps {
  schoolId: string;
  mode: 'staff' | 'parent';
  students: Student[];
  teachers: Teacher[];
  currentUserName: string;
  currentRole: 'admin' | 'super_admin' | 'teacher' | 'parent';
  scopedStudentId?: string;
}

const ALL_WEEKDAYS: WeekdayCode[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

export const ParentTeacherChatPanel: React.FC<ParentTeacherChatPanelProps> = ({
  schoolId,
  mode,
  students,
  teachers,
  currentUserName,
  currentRole,
  scopedStudentId,
}) => {
  const toast = useToast();
  const { isSchool, terms } = useOrgTerminology('th');
  const [loading, setLoading] = useState(true);
  const [subTab, setSubTab] = useState<'chat' | 'appointments'>('chat');
  const [officeHoursList, setOfficeHoursList] = useState<TeacherOfficeHoursPolicy[]>([]);
  const [threads, setThreads] = useState<ParentTeacherThread[]>([]);
  const [messagesByThread, setMessagesByThread] = useState<Record<string, ParentTeacherMessage[]>>({});
  const [appointments, setAppointments] = useState<ParentAppointment[]>([]);

  const [selectedTeacherId, setSelectedTeacherId] = useState<string>(teachers[0]?.id || 'homeroom_default');
  const [selectedStudentId, setSelectedStudentId] = useState<string>(
    scopedStudentId || students[0]?.id || ''
  );
  const [activeThreadId, setActiveThreadId] = useState<string>('');
  const [draftMessage, setDraftMessage] = useState('');
  const [sending, setSending] = useState(false);

  // Office Hours Editor Modal (Staff)
  const [showOfficeHoursModal, setShowOfficeHoursModal] = useState(false);
  const [editingPolicy, setEditingPolicy] = useState<TeacherOfficeHoursPolicy | null>(null);

  // Appointment Modal
  const [showApptModal, setShowApptModal] = useState(false);
  const [apptDate, setApptDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [apptStart, setApptStart] = useState('15:30');
  const [apptEnd, setApptEnd] = useState('16:00');
  const [apptMode, setApptMode] = useState<'in_person' | 'online_call' | 'phone'>('in_person');
  const [apptTopic, setApptTopic] = useState('');
  const [apptNotes, setApptNotes] = useState('');
  const [savingAppt, setSavingAppt] = useState(false);

  useEffect(() => {
    if (scopedStudentId) setSelectedStudentId(scopedStudentId);
  }, [scopedStudentId]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    void loadParentChatWorkspace(schoolId)
      .then((res) => {
        if (!active) return;
        setOfficeHoursList(res.officeHours);
        setThreads(res.threads);
        setMessagesByThread(res.messagesByThread);
        setAppointments(res.appointments);
        if (res.threads[0]) {
          setActiveThreadId(res.threads[0].id);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [schoolId]);

  const effectiveTeachers = useMemo(() => {
    if (teachers.length > 0) return teachers;
    return [
      {
        id: 'homeroom_default',
        teacherIdNumber: 'T001',
        fullNameTh: isSchool ? 'คุณครูประจำชั้น' : terms.homeroomLeader,
        fullNameEn: isSchool ? 'Homeroom Teacher' : terms.homeroomLeader,
        gender: 'female',
        email: '',
        phone: '',
        avatarUrl: '',
        academicDegree: '',
        major: '',
        academicStanding: '',
        department: isSchool ? 'ครูประจำชั้น' : terms.homeroomLeader,
        teacherLicenseNo: '',
        teachingSubjects: [],
        homeroomClasses: students[0]?.gradeLevel ? [students[0].gradeLevel] : [],
        teachingGrades: [],
      } as Teacher,
    ];
  }, [teachers, students, isSchool, terms.homeroomLeader]);

  const currentStudent = useMemo(
    () => students.find((s) => s.id === (scopedStudentId || selectedStudentId)) || students[0],
    [students, scopedStudentId, selectedStudentId]
  );

  const currentTeacher = useMemo(
    () => effectiveTeachers.find((t) => t.id === selectedTeacherId) || effectiveTeachers[0],
    [effectiveTeachers, selectedTeacherId]
  );

  const currentTeacherName = currentTeacher
    ? (currentTeacher.fullNameTh || currentTeacher.fullNameEn || (isSchool ? 'ครูประจำชั้น' : terms.homeroomLeader)).trim()
    : isSchool
      ? 'ครูประจำชั้น'
      : terms.homeroomLeader;

  const activePolicy = useMemo(() => {
    const found = officeHoursList.find((p) => p.teacherId === (currentTeacher?.id || 'homeroom_default'));
    return found || createDefaultOfficeHours(schoolId, currentTeacher?.id || 'homeroom_default', currentTeacherName);
  }, [officeHoursList, currentTeacher, schoolId, currentTeacherName]);

  const officeEval = useMemo(() => evaluateTeacherOfficeHours(activePolicy), [activePolicy]);

  const visibleThreads = useMemo(() => {
    if (mode === 'parent' && scopedStudentId) {
      return threads.filter((t) => t.studentId === scopedStudentId);
    }
    return threads;
  }, [threads, mode, scopedStudentId]);

  const resolvedThreadId = useMemo(() => {
    if (activeThreadId && visibleThreads.some((t) => t.id === activeThreadId)) {
      return activeThreadId;
    }
    if (currentStudent && currentTeacher) {
      return `thr_${schoolId}_${currentStudent.id}_${currentTeacher.id}`;
    }
    return visibleThreads[0]?.id || '';
  }, [activeThreadId, visibleThreads, currentStudent, currentTeacher, schoolId]);

  const activeMessages = messagesByThread[resolvedThreadId] || [];

  const visibleAppointments = useMemo(() => {
    if (mode === 'parent' && scopedStudentId) {
      return appointments.filter((a) => a.studentId === scopedStudentId);
    }
    return appointments;
  }, [appointments, mode, scopedStudentId]);

  const handleSendMessage = async () => {
    if (!currentStudent || !currentTeacher) {
      toast.error(
        isSchool
          ? 'กรุณาเลือกนักเรียนและครูผู้รับผิดชอบก่อนส่งข้อความ'
          : `กรุณาเลือก${terms.member}และ${terms.leader}ผู้รับผิดชอบก่อนส่งข้อความ`
      );
      return;
    }
    if (!draftMessage.trim()) return;
    setSending(true);
    try {
      const { thread, message } = await sendParentTeacherMessage({
        schoolId,
        studentId: currentStudent.id,
        studentName: `${currentStudent.firstNameTh} ${currentStudent.lastNameTh}`.trim(),
        gradeRoom: `${currentStudent.gradeLevel}${currentStudent.room ? `/${currentStudent.room}` : ''}`,
        teacherId: currentTeacher.id,
        teacherName: currentTeacherName,
        senderRole: mode === 'parent' ? 'parent' : currentRole === 'teacher' ? 'teacher' : 'admin',
        senderName: currentUserName,
        body: draftMessage,
        policy: activePolicy,
      });

      setThreads((prev) => [thread, ...prev.filter((t) => t.id !== thread.id)]);
      setMessagesByThread((prev) => ({
        ...prev,
        [thread.id]: [...(prev[thread.id] || []), message],
      }));
      setActiveThreadId(thread.id);
      setDraftMessage('');

      if (message.deliveryStatus === 'queued') {
        toast.info(
          isSchool
            ? 'ฝากข้อความไว้ในคิวเรียบร้อย (จะแจ้งเตือนครูเมื่อถึงเวลาทำการ)'
            : `ฝากข้อความไว้ในคิวเรียบร้อย (จะแจ้งเตือน${terms.leader}เมื่อถึงเวลาทำการ)`
        );
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'ส่งข้อความไม่สำเร็จ');
    } finally {
      setSending(false);
    }
  };

  const handleSaveOfficeHours = async () => {
    if (!editingPolicy) return;
    try {
      const saved = await saveTeacherOfficeHoursPolicy({
        ...editingPolicy,
        updatedAt: new Date().toISOString(),
      });
      setOfficeHoursList((prev) => [saved, ...prev.filter((p) => p.teacherId !== saved.teacherId)]);
      setShowOfficeHoursModal(false);
      toast.success(
        isSchool
          ? 'บันทึกเวลาทำการสำหรับติดต่อผู้ปกครองเรียบร้อยแล้ว'
          : `บันทึกเวลาทำการสำหรับติดต่อ${terms.guardian}เรียบร้อยแล้ว`
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'บันทึกไม่สำเร็จ');
    }
  };

  const handleBookAppointment = async () => {
    if (!currentStudent || !currentTeacher) return;
    if (!apptTopic.trim()) {
      toast.error('กรุณาระบุหัวข้อการนัดหมาย');
      return;
    }
    setSavingAppt(true);
    try {
      const created = await createParentAppointment({
        schoolId,
        studentId: currentStudent.id,
        studentName: `${currentStudent.firstNameTh} ${currentStudent.lastNameTh}`.trim(),
        gradeRoom: `${currentStudent.gradeLevel}${currentStudent.room ? `/${currentStudent.room}` : ''}`,
        teacherId: currentTeacher.id,
        teacherName: currentTeacherName,
        parentName: mode === 'parent' ? currentUserName : terms.guardian,
        appointmentDate: apptDate,
        startTime: apptStart,
        endTime: apptEnd,
        meetingMode: apptMode,
        topic: apptTopic.trim(),
        notes: apptNotes.trim() || undefined,
        existingAppointments: appointments,
      });
      setAppointments((prev) => [created, ...prev]);
      setShowApptModal(false);
      setApptTopic('');
      setApptNotes('');
      toast.success(
        isSchool
          ? 'บันทึกนัดหมายผู้ปกครอง-ครูเรียบร้อยแล้ว'
          : `บันทึกนัดหมาย${terms.guardian}–${terms.leader}เรียบร้อยแล้ว`
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'นัดหมายไม่สำเร็จ');
    } finally {
      setSavingAppt(false);
    }
  };

  const handleUpdateApptStatus = async (aptId: string, status: ParentAppointment['status']) => {
    try {
      const updated = await updateParentAppointmentStatus({
        schoolId,
        appointmentId: aptId,
        status,
      });
      if (updated) {
        setAppointments((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
        toast.success('อัปเดตสถานะนัดหมายเรียบร้อยแล้ว');
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'อัปเดตสถานะไม่สำเร็จ');
    }
  };

  return (
    <div className="space-y-4">
      {mode === 'staff' && (
        <PageHeader
          title={
            isSchool
              ? 'สื่อสารครู-ผู้ปกครอง (จำกัดเวลาทัก) & นัดหมายพบครู'
              : `สื่อสาร${terms.leader}–${terms.guardian} (จำกัดเวลาทัก) & นัดหมาย`
          }
          description={
            isSchool
              ? 'แชทตรงแบบคุ้มครองเวลาพักผ่อนของครู (Office Hours) พร้อมคิวแจ้งเตือนอัตโนมัติและตารางนัดหมายผู้ปกครอง'
              : `แชทตรงแบบคุ้มครองเวลาพักผ่อนของ${terms.leader} (Office Hours) พร้อมคิวแจ้งเตือนอัตโนมัติและตารางนัดหมาย${terms.guardian}`
          }
          actions={
            <button
              type="button"
              onClick={() => {
                setEditingPolicy({ ...activePolicy });
                setShowOfficeHoursModal(true);
              }}
              className="px-3.5 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] hover:bg-[var(--color-muted-bg)] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Settings2 className="w-3.5 h-3.5" />
              <span>{isSchool ? 'ตั้งค่าเวลาทำการครู (Office Hours)' : `ตั้งค่าเวลาทำการ${terms.leader} (Office Hours)`}</span>
            </button>
          }
        />
      )}

      {/* Office Hours Live Status Banner */}
      <div className="p-4 rounded-2xl bg-[var(--color-card)] border border-[var(--color-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
              officeEval.isOpenNow
                ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                : 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
            }`}
          >
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-[var(--color-text-title)]">
                เวลาติดต่อ {currentTeacherName}
              </span>
              <StatusBadge
                status={officeEval.isOpenNow ? 'success' : 'warning'}
                label={officeEval.isOpenNow ? 'เปิดให้ติดต่อตอนนี้' : 'นอกเวลาทำการ (Auto-Queue)'}
              />
            </div>
            <p className="text-[11px] text-[var(--color-text-muted)] mt-0.5">
              ช่วงเวลาทำการ: {officeEval.windowLabelTh} • {officeEval.reasonTh}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="seg-tab-group">
            <button
              type="button"
              onClick={() => setSubTab('chat')}
              data-active={subTab === 'chat'}
              className="seg-tab-btn px-3 py-1.5 text-xs flex items-center gap-1.5 cursor-pointer"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>แชทตรง ({visibleThreads.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setSubTab('appointments')}
              data-active={subTab === 'appointments'}
              className="seg-tab-btn px-3 py-1.5 text-xs flex items-center gap-1.5 cursor-pointer"
            >
              <CalendarClock className="w-3.5 h-3.5" />
              <span>นัดหมาย ({visibleAppointments.length})</span>
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="p-8 rounded-2xl bg-[var(--color-card)] border border-[var(--color-border)] text-center text-xs text-[var(--color-text-muted)]">
          กำลังโหลดประวัติสนทนาและตารางนัดหมาย...
        </div>
      ) : null}

      {/* CHAT VIEW */}
      {!loading && subTab === 'chat' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Thread / Context Selector */}
          <div className="lg:col-span-4 p-4 rounded-2xl bg-[var(--color-card)] border border-[var(--color-border)] space-y-3">
            <div className="space-y-2 text-xs">
              {mode === 'staff' && (
                <div>
                  <label className="block font-semibold text-[var(--color-text-muted)] mb-1">
                    {isSchool ? 'เลือกนักเรียน' : `เลือก${terms.member}`}
                  </label>
                  <select
                    value={currentStudent?.id || ''}
                    onChange={(e) => setSelectedStudentId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]"
                  >
                    {students.slice(0, 100).map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.firstNameTh} {s.lastNameTh} ({s.gradeLevel}/{s.room})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block font-semibold text-[var(--color-text-muted)] mb-1">
                  {isSchool ? 'เลือกครูที่ปรึกษา / ครูผู้สอน' : `เลือก${terms.homeroomLeader} / ${terms.leader}`}
                </label>
                <select
                  value={currentTeacher?.id || ''}
                  onChange={(e) => setSelectedTeacherId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]"
                >
                  {effectiveTeachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.fullNameTh || t.fullNameEn}{' '}
                      {t.homeroomClasses?.length ? `(${t.homeroomClasses.join(', ')})` : ''}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="pt-2 border-t border-[var(--color-border)] space-y-1.5">
              <div className="text-[11px] font-bold text-[var(--color-text-muted)]">ห้องสนทนาล่าสุด</div>
              {visibleThreads.length === 0 ? (
                <p className="text-xs text-[var(--color-text-muted)] py-2">
                  ยังไม่มีบทสนทนา เริ่มพิมพ์ข้อความด้านขวาเพื่อเปิดห้องสนทนา
                </p>
              ) : (
                visibleThreads.map((thr) => (
                  <button
                    key={thr.id}
                    type="button"
                    onClick={() => {
                      setActiveThreadId(thr.id);
                      setSelectedStudentId(thr.studentId);
                      setSelectedTeacherId(thr.teacherId);
                    }}
                    className={`w-full text-left p-2.5 rounded-xl border transition-colors cursor-pointer ${
                      resolvedThreadId === thr.id
                        ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/5'
                        : 'border-[var(--color-border)] hover:bg-[var(--color-muted-bg)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs font-bold text-[var(--color-text-title)]">
                      <span className="truncate">{thr.studentName}</span>
                      <span className="text-[10px] font-normal text-[var(--color-text-muted)]">
                        {thr.teacherName}
                      </span>
                    </div>
                    <div className="text-[11px] text-[var(--color-text-muted)] truncate mt-0.5">
                      {thr.lastMessagePreview || thr.subjectTh}
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>

          {/* Active Conversation */}
          <div className="lg:col-span-8 p-4 rounded-2xl bg-[var(--color-card)] border border-[var(--color-border)] flex flex-col justify-between min-h-[380px]">
            <div className="space-y-3 overflow-y-auto max-h-80 pr-1">
              {activeMessages.length === 0 ? (
                <div className="py-12 text-center space-y-1 text-xs text-[var(--color-text-muted)]">
                  <MessageCircle className="w-7 h-7 mx-auto opacity-60" />
                  <div>
                    เริ่มส่งข้อความถึง{' '}
                    {mode === 'parent'
                      ? currentTeacherName
                      : `${terms.guardian}ของ ${currentStudent?.firstNameTh || terms.member}`}
                  </div>
                </div>
              ) : (
                activeMessages.map((msg) => {
                  const isMine =
                    (mode === 'parent' && msg.senderRole === 'parent') ||
                    (mode === 'staff' && msg.senderRole !== 'parent');
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-xs space-y-1 ${
                          isMine
                            ? 'bg-[var(--color-primary)] text-white'
                            : 'bg-[var(--color-muted-bg)] text-[var(--color-text-title)]'
                        }`}
                      >
                        <div className="text-[10px] opacity-80 font-semibold">
                          {msg.senderName} • {new Date(msg.createdAt).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })}
                        </div>
                        <div className="whitespace-pre-wrap">{msg.body}</div>
                        {msg.deliveryStatus === 'queued' && (
                          <div className="text-[10px] bg-black/20 rounded-lg px-2 py-0.5 inline-block">
                            คิวส่งอัตโนมัติ: {msg.queuedUntilLabel || (isSchool ? 'รอเวลาทำการครู' : `รอเวลาทำการ${terms.leader}`)}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="pt-3 mt-3 border-t border-[var(--color-border)] space-y-2">
              {mode === 'parent' && !officeEval.isOpenNow && (
                <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-800 dark:text-amber-300">
                  {activePolicy.autoReplyTh} ({officeEval.nextWindowLabelTh})
                </div>
              )}
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={draftMessage}
                  onChange={(e) => setDraftMessage(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      void handleSendMessage();
                    }
                  }}
                  placeholder={
                    mode === 'parent' && !officeEval.isOpenNow
                      ? 'พิมพ์ข้อความฝากไว้ในคิวเวลาทำการถัดไป...'
                      : 'พิมพ์ข้อความถึงผู้รับ...'
                  }
                  className="flex-1 px-3.5 py-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] text-xs text-[var(--color-text-title)]"
                />
                <button
                  type="button"
                  disabled={sending || !draftMessage.trim()}
                  onClick={() => void handleSendMessage()}
                  className="px-4 py-2.5 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{mode === 'parent' && !officeEval.isOpenNow ? 'ฝากข้อความ' : 'ส่งข้อความ'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* APPOINTMENTS VIEW */}
      {!loading && subTab === 'appointments' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="text-xs font-bold text-[var(--color-text-title)]">
              {isSchool
                ? `รายการนัดหมายผู้ปกครอง – ครู (${visibleAppointments.length})`
                : `รายการนัดหมาย${terms.guardian} – ${terms.leader} (${visibleAppointments.length})`}
            </div>
            <button
              type="button"
              onClick={() => setShowApptModal(true)}
              className="px-3.5 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{isSchool ? 'ขอนัดหมายพบครู' : `ขอนัดหมายพบ${terms.leader}`}</span>
            </button>
          </div>

          {visibleAppointments.length === 0 ? (
            <div className="p-8 rounded-2xl bg-[var(--color-card)] border border-[var(--color-border)] text-center text-xs text-[var(--color-text-muted)]">
              ยังไม่มีการนัดหมาย กดปุ่ม &ldquo;{isSchool ? 'ขอนัดหมายพบครู' : `ขอนัดหมายพบ${terms.leader}`}&rdquo; เพื่อจองช่วงเวลาสนทนา
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {visibleAppointments.map((apt) => (
                <div
                  key={apt.id}
                  className="p-4 rounded-2xl bg-[var(--color-card)] border border-[var(--color-border)] space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-bold text-[var(--color-text-title)]">{apt.topic}</div>
                      <div className="text-[11px] text-[var(--color-text-muted)]">
                        {apt.studentName} • {apt.teacherName}
                      </div>
                    </div>
                    <StatusBadge
                      status={
                        apt.status === 'confirmed' || apt.status === 'completed'
                          ? 'success'
                          : apt.status === 'cancelled'
                            ? 'danger'
                            : 'warning'
                      }
                      label={
                        apt.status === 'confirmed'
                          ? 'ยืนยันแล้ว'
                          : apt.status === 'completed'
                            ? 'เสร็จสิ้น'
                            : apt.status === 'cancelled'
                              ? 'ยกเลิก'
                              : 'รอยืนยัน'
                      }
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--color-text-body)]">
                    <span className="font-semibold">วันที่ {apt.appointmentDate}</span>
                    <span className="tabular-nums">
                      เวลา {apt.startTime}–{apt.endTime} น.
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-lg bg-[var(--color-muted-bg)]">
                      {apt.meetingMode === 'online_call' ? <Video className="w-3 h-3" /> : <UserCheck className="w-3 h-3" />}
                      {apt.meetingMode === 'online_call'
                        ? 'ประชุมออนไลน์'
                        : apt.meetingMode === 'phone'
                          ? 'โทรศัพท์'
                          : isSchool
                            ? 'พบที่โรงเรียน'
                            : `พบที่${terms.orgUnit}`}
                    </span>
                  </div>
                  {apt.status !== 'cancelled' && apt.status !== 'completed' && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {mode === 'staff' && apt.status === 'requested' && (
                        <button
                          type="button"
                          onClick={() => void handleUpdateApptStatus(apt.id, 'confirmed')}
                          className="px-3 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          <span>ยืนยันเวลานัด</span>
                        </button>
                      )}
                      {mode === 'staff' && apt.status === 'confirmed' && (
                        <button
                          type="button"
                          onClick={() => void handleUpdateApptStatus(apt.id, 'completed')}
                          className="px-3 py-1 rounded-lg bg-[var(--color-primary)] text-white text-[11px] font-bold cursor-pointer"
                        >
                          บันทึกพบเรียบร้อย
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => void handleUpdateApptStatus(apt.id, 'cancelled')}
                        className="px-3 py-1 rounded-lg border border-rose-500/30 text-rose-600 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <XCircle className="w-3 h-3" />
                        <span>ยกเลิกนัด</span>
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* MODAL: Edit Teacher Office Hours */}
      <BaseModal
        isOpen={showOfficeHoursModal}
        onClose={() => setShowOfficeHoursModal(false)}
        maxWidthClass="max-w-md"
        title={isSchool ? 'ตั้งค่าเวลาทำการของครู (Teacher Office Hours)' : `ตั้งค่าเวลาทำการของ${terms.leader} (Office Hours)`}
        subtitle={isSchool ? 'กำหนดวัน-เวลาที่เปิดรับข้อความตรงจากผู้ปกครอง' : `กำหนดวัน-เวลาที่เปิดรับข้อความตรงจาก${terms.guardian}`}
        footer={
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowOfficeHoursModal(false)}
              className="px-4 py-2 rounded-xl border border-[var(--color-border)] text-xs font-semibold cursor-pointer"
            >
              ยกเลิก
            </button>
            <button
              type="button"
              onClick={() => void handleSaveOfficeHours()}
              className="px-4 py-2 rounded-xl bg-[var(--color-primary)] text-white text-xs font-bold cursor-pointer"
            >
              บันทึกเวลาทำการ
            </button>
          </div>
        }
      >
        {editingPolicy && (
          <div className="space-y-3 text-xs">
            <div>
              <label className="block font-semibold mb-1.5">
                {isSchool ? 'วันที่เปิดให้ผู้ปกครองติดต่อ' : `วันที่เปิดให้${terms.guardian}ติดต่อ`}
              </label>
              <div className="flex flex-wrap gap-1.5">
                {ALL_WEEKDAYS.map((day) => {
                  const selected = editingPolicy.allowedDays.includes(day);
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() =>
                        setEditingPolicy((prev) =>
                          prev
                            ? {
                                ...prev,
                                allowedDays: selected
                                  ? prev.allowedDays.filter((d) => d !== day)
                                  : [...prev.allowedDays, day],
                              }
                            : prev
                        )
                      }
                      className={`px-2.5 py-1 rounded-lg border font-semibold cursor-pointer ${
                        selected
                          ? 'bg-[var(--color-primary)] text-white border-[var(--color-primary)]'
                          : 'border-[var(--color-border)] bg-[var(--color-surface)]'
                      }`}
                    >
                      {WEEKDAY_LABELS_TH[day]}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold mb-1">เวลาเริ่มต้น</label>
                <input
                  type="time"
                  value={editingPolicy.startTime}
                  onChange={(e) =>
                    setEditingPolicy((prev) => (prev ? { ...prev, startTime: e.target.value } : prev))
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">เวลาสิ้นสุด</label>
                <input
                  type="time"
                  value={editingPolicy.endTime}
                  onChange={(e) =>
                    setEditingPolicy((prev) => (prev ? { ...prev, endTime: e.target.value } : prev))
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={editingPolicy.allowQueueOutsideHours}
                onChange={(e) =>
                  setEditingPolicy((prev) =>
                    prev ? { ...prev, allowQueueOutsideHours: e.target.checked } : prev
                  )
                }
              />
              <span>{isSchool ? 'อนุญาตให้ผู้ปกครองฝากข้อความนอกเวลาเข้าคิว (Auto-Queue)' : `อนุญาตให้${terms.guardian}ฝากข้อความนอกเวลาเข้าคิว (Auto-Queue)`}</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={editingPolicy.vacationMode}
                onChange={(e) =>
                  setEditingPolicy((prev) => (prev ? { ...prev, vacationMode: e.target.checked } : prev))
                }
              />
              <span>เปิดโหมดพักการตอบข้อความชั่วคราว (ปิดรับสาย/แชท)</span>
            </label>

            <div>
              <label className="block font-semibold mb-1">ข้อความแจ้งเตือนอัตโนมัติเมื่ออยู่นอกเวลาทำการ</label>
              <textarea
                rows={2}
                value={editingPolicy.autoReplyTh}
                onChange={(e) =>
                  setEditingPolicy((prev) => (prev ? { ...prev, autoReplyTh: e.target.value } : prev))
                }
                className="w-full px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]"
              />
            </div>
          </div>
        )}
      </BaseModal>

      {/* MODAL: Create Appointment */}
      <BaseModal
        isOpen={showApptModal}
        onClose={() => setShowApptModal(false)}
        maxWidthClass="max-w-md"
        title={isSchool ? 'จองเวลานัดหมายผู้ปกครอง – ครู' : `จองเวลานัดหมาย${terms.guardian} – ${terms.leader}`}
        subtitle={`${isSchool ? 'ครูผู้รับนัด' : `${terms.leader}ผู้รับนัด`}: ${currentTeacherName}`}
        footer={
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowApptModal(false)}
              className="px-4 py-2 rounded-xl border border-[var(--color-border)] text-xs font-semibold cursor-pointer"
            >
              ยกเลิก
            </button>
            <button
              type="button"
              disabled={savingAppt}
              onClick={() => void handleBookAppointment()}
              className="px-4 py-2 rounded-xl bg-[var(--color-primary)] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              {savingAppt ? 'กำลังตรวจสอบคิว...' : 'ยืนยันจองนัดหมาย'}
            </button>
          </div>
        }
      >
        <div className="space-y-3 text-xs">
          <div>
            <label className="block font-semibold mb-1">หัวข้อการพบปะ / ปรึกษา *</label>
            <input
              type="text"
              value={apptTopic}
              onChange={(e) => setApptTopic(e.target.value)}
              placeholder={
                isSchool
                  ? 'เช่น ติดตามพัฒนาการการอ่าน / แนวทางการสอบปลายภาค'
                  : `เช่น ติดตามความคืบหน้า${terms.course} / นัดหารือทั่วไป`
              }
              className="w-full px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]"
            />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block font-semibold mb-1">วันที่</label>
              <input
                type="date"
                value={apptDate}
                onChange={(e) => setApptDate(e.target.value)}
                className="w-full px-2.5 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">เริ่ม</label>
              <input
                type="time"
                value={apptStart}
                onChange={(e) => setApptStart(e.target.value)}
                className="w-full px-2.5 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">สิ้นสุด</label>
              <input
                type="time"
                value={apptEnd}
                onChange={(e) => setApptEnd(e.target.value)}
                className="w-full px-2.5 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]"
              />
            </div>
          </div>
          <div>
            <label className="block font-semibold mb-1">รูปแบบการนัดหมาย</label>
            <select
              value={apptMode}
              onChange={(e) => setApptMode(e.target.value as typeof apptMode)}
              className="w-full px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]"
            >
              <option value="in_person">{isSchool ? 'พบครูที่โรงเรียน' : `พบ${terms.leader}ที่${terms.orgUnit}`}</option>
              <option value="online_call">ประชุมออนไลน์ (Video Call)</option>
              <option value="phone">พูดคุยทางโทรศัพท์</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold mb-1">หมายเหตุเพิ่มเติม</label>
            <textarea
              rows={2}
              value={apptNotes}
              onChange={(e) => setApptNotes(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]"
            />
          </div>
        </div>
      </BaseModal>
    </div>
  );
};
