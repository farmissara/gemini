import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  BellRing,
  BellOff,
  CheckCircle2,
  Trash2,
  Settings2,
  Smartphone,
  Volume2,
  Vibrate,
  X,
  Clock,
  Sparkles,
  Send,
  AlertCircle,
  CalendarDays,
  Megaphone,
  Timer,
  FileText,
  ShieldAlert,
  MapPin,
} from 'lucide-react';
import {
  EduVerseNotification,
  NotificationSettings,
  DeviceWebPushStatus,
  getScopedNotificationsForUser,
  markScopedNotificationsReadForUser,
  clearScopedNotificationsForUser,
  dismissScopedNotificationForUser,
  getNotificationSettings,
  saveNotificationSettings,
  getPushPermissionState,
  sendEduVerseNotification,
  isPushNotificationSupported,
  getDeviceWebPushStatus,
  subscribeCurrentDeviceToWebPush,
  unsubscribeCurrentDeviceFromWebPush,
  sendTestServerWebPush,
} from '../../lib/pushNotifications';
import { Announcement, AppLanguage, AuthUser, LeaveRequest, Student } from '../../types';
import { getLocalDateString } from '../../lib/date';
import { submitParentExcuseOnServer } from '../../services/supabase/absenceAlertClient';
import {
  DEFAULT_PARENT_NOTIFICATION_PREFERENCES,
  ParentNotificationPreferences,
  clearParentNotifications,
  deleteParentNotification,
  disableParentPushNotifications,
  enableParentPushNotifications,
  listParentNotifications,
  loadParentNotificationPreferences,
  markParentNotificationsRead,
  saveParentNotificationPreferences,
} from '../../lib/parentNotifications';
import { BaseModal } from '../common/BaseModal';
import { BaanPakKruLogo } from '../common/BaanPakKruLogo';
import { useOrgTerminology } from '../../hooks/useOrgTerminology';
import {
  EMERGENCY_STATUS_META,
  fetchEmergencyIncidentsForSchool,
  getEmergencyRoleLabel,
  getIncidentTypeLabel,
  parseLocationContext,
  type EmergencyIncidentRecord,
} from '../../lib/emergencySos';

interface NotificationCenterModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: AuthUser;
  schoolId?: string;
  ownStudentIds?: string[];
  linkedStudents?: Student[];
  announcements?: Announcement[];
  onParentLeaveSubmitted?: (req: LeaveRequest) => void;
  onUnreadCountChange?: (count: number) => void;
  lang?: AppLanguage;
}

const EMPTY_OWN_STUDENT_IDS: string[] = [];
const EMPTY_LINKED_STUDENTS: Student[] = [];
const EMPTY_ANNOUNCEMENTS: Announcement[] = [];

function isSameNotificationList(a: EduVerseNotification[], b: EduVerseNotification[]): boolean {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i].id !== b[i].id || a[i].read !== b[i].read || a[i].timestamp !== b[i].timestamp) {
      return false;
    }
  }
  return true;
}

export const NotificationCenterModal: React.FC<NotificationCenterModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  schoolId,
  ownStudentIds = EMPTY_OWN_STUDENT_IDS,
  linkedStudents = EMPTY_LINKED_STUDENTS,
  announcements = EMPTY_ANNOUNCEMENTS,
  onParentLeaveSubmitted,
  onUnreadCountChange,
  lang = 'th',
}) => {
  const { isSchool, terms, brand } = useOrgTerminology(lang);
  const [notifications, setNotifications] = useState<EduVerseNotification[]>([]);
  const [settings, setSettings] = useState<NotificationSettings>(getNotificationSettings());
  const [parentPreferences, setParentPreferences] = useState<ParentNotificationPreferences>(DEFAULT_PARENT_NOTIFICATION_PREFERENCES);
  const [parentError, setParentError] = useState('');
  const [parentBusy, setParentBusy] = useState(false);
  const [permission, setPermission] = useState<NotificationPermission>('default');
  const [pushStatus, setPushStatus] = useState<DeviceWebPushStatus | null>(null);
  const [pushBusy, setPushBusy] = useState(false);
  const [pushError, setPushError] = useState('');
  const [pushFeedback, setPushFeedback] = useState('');
  const [activeTab, setActiveTab] = useState<'list' | 'settings'>('list');
  const [testSentNotice, setTestSentNotice] = useState(false);
  const [excuseOpenNotifId, setExcuseOpenNotifId] = useState<string | null>(null);
  const [excuseStudentId, setExcuseStudentId] = useState<string>('');
  const [excuseLeaveType, setExcuseLeaveType] = useState<'sick' | 'personal'>('sick');
  const [excuseDate, setExcuseDate] = useState<string>(() => getLocalDateString());
  const [excuseReason, setExcuseReason] = useState<string>('');
  const [excuseSubmitting, setExcuseSubmitting] = useState<boolean>(false);
  const [excuseError, setExcuseError] = useState<string>('');
  const [excuseSubmittedMap, setExcuseSubmittedMap] = useState<Record<string, boolean>>({});
  const [emergencyIncidents, setEmergencyIncidents] = useState<EmergencyIncidentRecord[]>([]);
  const [showClosedEmergency, setShowClosedEmergency] = useState(false);
  const actionSequenceRef = useRef(0);
  const onUnreadCountChangeRef = useRef(onUnreadCountChange);
  onUnreadCountChangeRef.current = onUnreadCountChange;
  const lastReportedUnreadRef = useRef<number | null>(null);

  const reportUnreadCount = useCallback((count: number) => {
    if (lastReportedUnreadRef.current === count) return;
    lastReportedUnreadRef.current = count;
    onUnreadCountChangeRef.current?.(count);
  }, []);

  const effectiveSchoolId = schoolId || currentUser.schoolId;
  const canSimulateNotifications = !import.meta.env.PROD && ['admin', 'super_admin', 'teacher'].includes(currentUser.role);
  const isEmergencyStaff = ['teacher', 'admin', 'super_admin'].includes(currentUser.role);

  useEffect(() => {
    if (!isOpen || !effectiveSchoolId) return;
    let active = true;

    const loadEmergencyIncidents = async () => {
      const items = await fetchEmergencyIncidentsForSchool({
        schoolId: effectiveSchoolId,
        currentUser,
        ownStudentIds,
        includeClosed: showClosedEmergency,
      });
      if (active) setEmergencyIncidents(items);
    };

    void loadEmergencyIncidents();
    const handleEmergencyUpdate = () => void loadEmergencyIncidents();
    window.addEventListener('eduverse:emergency-updated', handleEmergencyUpdate);
    const intervalId = window.setInterval(() => void loadEmergencyIncidents(), 5000);
    return () => {
      active = false;
      window.removeEventListener('eduverse:emergency-updated', handleEmergencyUpdate);
      window.clearInterval(intervalId);
    };
  }, [isOpen, effectiveSchoolId, currentUser, ownStudentIds, showClosedEmergency]);

  const refreshPushStatus = useCallback(async () => {
    const status = await getDeviceWebPushStatus();
    setPushStatus(status);
    setPermission(status.permission);
  }, []);

  const loadScopedNotifications = useCallback(() => {
    return getScopedNotificationsForUser({
      currentUser,
      schoolId: effectiveSchoolId,
      ownStudentIds,
      announcements,
      lang,
    });
  }, [currentUser, effectiveSchoolId, ownStudentIds, announcements, lang]);

  useEffect(() => {
    if (!isOpen) return;
    setPermission(getPushPermissionState());
    setPushError('');
    setPushFeedback('');
    void refreshPushStatus();
    if (currentUser.role === 'parent') {
      const seqAtStart = actionSequenceRef.current;
      setParentError('');
      void Promise.all([listParentNotifications(), loadParentNotificationPreferences()])
        .then(([items, preferences]) => {
          if (seqAtStart !== actionSequenceRef.current) return;
          // Merge parent-only announcements and holiday alerts without leaking push from other accounts
          const schoolAndHolidayAlerts = loadScopedNotifications().filter(
            (n) => n.sourceKind === 'announcement' || n.sourceKind === 'holiday'
          );
          const merged = [...items, ...schoolAndHolidayAlerts].sort(
            (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
          );
          setNotifications((prev) => (isSameNotificationList(prev, merged) ? prev : merged));
          setParentPreferences(preferences);
          reportUnreadCount(merged.filter((item) => !item.read).length);
        })
        .catch((error: unknown) => {
          if (seqAtStart !== actionSequenceRef.current) return;
          const fallback = loadScopedNotifications();
          setNotifications((prev) => (isSameNotificationList(prev, fallback) ? prev : fallback));
          reportUnreadCount(fallback.filter((i) => !i.read).length);
          setParentError(error instanceof Error ? error.message : `โหลดการแจ้งเตือนของ${terms.member}ไม่สำเร็จ`);
        });
    } else {
      const scoped = loadScopedNotifications();
      setNotifications((prev) => (isSameNotificationList(prev, scoped) ? prev : scoped));
      setSettings(getNotificationSettings());
      reportUnreadCount(scoped.filter((item) => !item.read).length);
    }
  }, [isOpen, currentUser.role, loadScopedNotifications, reportUnreadCount, refreshPushStatus, terms.member]);

  useEffect(() => {
    if (!isOpen || currentUser.role !== 'parent') return;
    let active = true;
    let refreshing = false;
    const refresh = async () => {
      if (!active || document.visibilityState === 'hidden' || refreshing) return;
      refreshing = true;
      const seqAtStart = actionSequenceRef.current;
      try {
        const items = await listParentNotifications();
        if (!active || seqAtStart !== actionSequenceRef.current) return;
        const schoolAndHolidayAlerts = loadScopedNotifications().filter(
          (n) => n.sourceKind === 'announcement' || n.sourceKind === 'holiday'
        );
        const merged = [...items, ...schoolAndHolidayAlerts].sort(
          (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
        );
        setNotifications((prev) => (isSameNotificationList(prev, merged) ? prev : merged));
        reportUnreadCount(merged.filter((item) => !item.read).length);
      } catch (error) {
        if (active && seqAtStart === actionSequenceRef.current) {
          setParentError(error instanceof Error ? error.message : `โหลดการแจ้งเตือนของ${terms.member}ไม่สำเร็จ`);
        }
      } finally {
        refreshing = false;
      }
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') void refresh();
    };
    const interval = window.setInterval(() => void refresh(), 180_000);
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('focus', onVisibilityChange);
    return () => {
      active = false;
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('focus', onVisibilityChange);
    };
  }, [isOpen, currentUser.role, loadScopedNotifications, reportUnreadCount, terms.member]);

  // Listen to notification updates while modal is open
  useEffect(() => {
    if (currentUser.role === 'parent') return;
    const handler = () => {
      const scoped = loadScopedNotifications();
      setNotifications((prev) => (isSameNotificationList(prev, scoped) ? prev : scoped));
      reportUnreadCount(scoped.filter((item) => !item.read).length);
    };
    window.addEventListener('eduverse:notification', handler);
    return () => window.removeEventListener('eduverse:notification', handler);
  }, [currentUser.role, loadScopedNotifications, reportUnreadCount]);

  const handleRequestPermission = async () => {
    if (currentUser.role === 'parent') {
      await handleToggleParentPush();
      await refreshPushStatus();
      return;
    }
    setPushBusy(true);
    setPushError('');
    setPushFeedback('');
    try {
      const res = await subscribeCurrentDeviceToWebPush();
      setPermission(res.permission);
      const updated = { ...settings, enabled: true };
      setSettings(updated);
      saveNotificationSettings(updated);
      await refreshPushStatus();
      setPushFeedback(
        lang === 'th'
          ? `ลงทะเบียนอุปกรณ์ (${res.deviceLabel}) สำเร็จ พร้อมแจ้งเตือน Pop-up + เสียง + สั่น แม้ปิดแอป`
          : `Device registered (${res.deviceLabel}) for background push alerts.`
      );
      await sendEduVerseNotification({
        title: lang === 'th' ? `เปิดรับแจ้งเตือน ${brand.brandName} สำเร็จ` : `${brand.brandName} Notifications Enabled`,
        body:
          lang === 'th'
            ? 'อุปกรณ์นี้พร้อมรับ Pop-up เสียง และสั่นเตือนแม้ปิดหน้าจอหรือไม่ได้เปิดแอป'
            : 'This device is now registered for background pop-up, sound, and vibration alerts.',
        category: 'system',
        schoolId: effectiveSchoolId,
        targetUserIds: [currentUser.id],
      });
      setNotifications(loadScopedNotifications());
    } catch (err) {
      setPushError(err instanceof Error ? err.message : 'เปิดรับแจ้งเตือนบนเครื่องนี้ไม่สำเร็จ');
    } finally {
      setPushBusy(false);
    }
  };

  const handleDisableDevicePush = async () => {
    setPushBusy(true);
    setPushError('');
    setPushFeedback('');
    try {
      await unsubscribeCurrentDeviceFromWebPush(false);
      const updated = { ...settings, enabled: false };
      setSettings(updated);
      saveNotificationSettings(updated);
      await refreshPushStatus();
      setPushFeedback(lang === 'th' ? 'ปิดรับแจ้งเตือนพื้นหลังบนอุปกรณ์นี้แล้ว' : 'Background push disabled on this device.');
    } catch (err) {
      setPushError(err instanceof Error ? err.message : 'ปิดรับแจ้งเตือนไม่สำเร็จ');
    } finally {
      setPushBusy(false);
    }
  };

  const handleServerPushTest = async (delaySeconds: 0 | 5) => {
    setPushBusy(true);
    setPushError('');
    setPushFeedback('');
    try {
      const result = await sendTestServerWebPush({ delaySeconds });
      if (result.scheduled) {
        setPushFeedback(
          lang === 'th'
            ? `ตั้งเวลาส่งแจ้งเตือนจริงในอีก ${result.delaySeconds} วินาที — กดปุ่มโฮมหรือล็อกหน้าจอตอนนี้ได้เลย`
            : `Real background push scheduled in ${result.delaySeconds}s — lock your phone or close the app now.`
        );
      } else {
        setPushFeedback(
          lang === 'th'
            ? `ส่งแจ้งเตือนจริงไปยังอุปกรณ์ที่ลงทะเบียนแล้ว (${result.delivered ?? 1} เครื่อง)`
            : `Real push dispatched to ${result.delivered ?? 1} device(s).`
        );
      }
    } catch (err) {
      setPushError(err instanceof Error ? err.message : 'ส่งแจ้งเตือนทดสอบไม่สำเร็จ');
    } finally {
      setPushBusy(false);
    }
  };

  const handleTestNotification = async (
    typeOrEvent?: 'gate_checkin' | 'period_start' | 'period_end' | 'late_alert' | 'teacher_leave' | React.MouseEvent
  ) => {
    if (!canSimulateNotifications) return;
    const type = typeof typeOrEvent === 'string' ? typeOrEvent : 'gate_checkin';
    const scopePayload = {
      schoolId: effectiveSchoolId,
      targetUserIds: [currentUser.id],
      targetRoles: [currentUser.role],
    };

    if (type === 'period_start') {
      await sendEduVerseNotification({
        ...scopePayload,
        title: isSchool ? '[ทดสอบ] ใกล้เริ่มคาบเรียนที่ 2 (09:20 - 10:10)' : `[ทดสอบ] ใกล้เริ่ม${terms.periodUnit}ถัดไป (09:20 - 10:10)`,
        body: isSchool
          ? 'วิชา ว21101 วิทยาศาสตร์กายภาพ (ห้อง 402) อย่าลืมเช็คอินเข้าเรียน (Check-in)'
          : `${terms.course}ประจำ${terms.periodUnit} (${terms.groupSub} 402) อย่าลืมเช็คอิน (Check-in)`,
        category: 'attendance',
        priority: 'urgent',
      });
    } else if (type === 'period_end') {
      await sendEduVerseNotification({
        ...scopePayload,
        title: isSchool ? '[ทดสอบ] สิ้นสุดคาบเรียนที่ 2 (10:10 น.)' : `[ทดสอบ] สิ้นสุด${terms.periodUnit} (10:10 น.)`,
        body: isSchool
          ? 'หมดเวลาคาบเรียนวิชา ว21101 กรุณาเช็คชื่อออก (Check-out)'
          : `หมดเวลา${terms.periodUnit} กรุณาเช็คเอาท์ออกระบบ (Check-out)`,
        category: 'attendance',
        priority: 'normal',
      });
    } else if (type === 'late_alert') {
      await sendEduVerseNotification({
        ...scopePayload,
        title: '[ทดสอบ] แจ้งเตือนลืมเช็คชื่อ / มาสาย',
        body: isSchool
          ? 'คาบเรียนที่ 2 เริ่มไปแล้ว 10 นาที ยังไม่พบการเช็คชื่อ กรุณาตรวจสอบ'
          : `${terms.periodUnit}เริ่มไปแล้ว 10 นาที ยังไม่พบการลงเวลา กรุณาตรวจสอบ`,
        category: 'attendance',
        priority: 'urgent',
      });
    } else if (type === 'teacher_leave') {
      await sendEduVerseNotification({
        ...scopePayload,
        title: isSchool ? '[ทดสอบ] แจ้งเตือนครูยื่นลาสอนรายคาบ (CC ผู้เกี่ยวข้อง)' : `[ทดสอบ] แจ้งเตือน${terms.leader}ยื่นลา (CC ผู้เกี่ยวข้อง)`,
        body: isSchool
          ? 'ครูสมศรี ลาสอนคาบที่ 3 (ค21101) มอบหมาย ครูประเสริฐ สอนแทน | CC: หัวหน้าหมวด, รอง ผอ.วิชาการ'
          : `${terms.leader}สมศรี แจ้งลาช่วงที่ 3 มอบหมายผู้ปฏิบัติหน้าที่แทน | CC: หัวหน้าฝ่าย, ผู้บริหาร`,
        category: 'announcement',
        priority: 'urgent',
      });
    } else {
      await sendEduVerseNotification({
        ...scopePayload,
        title: lang === 'th' ? `[ทดสอบ] เช็คชื่อเข้า${terms.orgUnit}สำเร็จ` : `[Test] ${terms.orgUnit} Check-In Verified`,
        body:
          lang === 'th'
            ? `สแกนผ่านประตูหลัก${terms.orgUnit} เวลา 07:42 น. (ตรงเวลาปกติ)`
            : 'Scanned at Main Gate 07:42 AM.',
        category: 'attendance',
        priority: 'urgent',
      });
    }
    setNotifications(loadScopedNotifications());
    setTestSentNotice(true);
    setTimeout(() => setTestSentNotice(false), 3000);
  };

  const handleMarkAllRead = () => {
    actionSequenceRef.current += 1;
    if (currentUser.role === 'parent') {
      const seq = actionSequenceRef.current;
      setParentBusy(true);
      markScopedNotificationsReadForUser({
        currentUser,
        schoolId: effectiveSchoolId,
        ownStudentIds,
        announcements,
        lang,
      });
      setNotifications((prev) => prev.map((item) => ({ ...item, read: true })));
      onUnreadCountChange?.(0);
      void markParentNotificationsRead()
        .then(async () => {
          if (seq !== actionSequenceRef.current) return;
          const items = await listParentNotifications();
          if (seq !== actionSequenceRef.current) return;
          const schoolAndHolidayAlerts = loadScopedNotifications().filter(
            (n) => n.sourceKind === 'announcement' || n.sourceKind === 'holiday'
          );
          const merged = [...items, ...schoolAndHolidayAlerts].sort(
            (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
          );
          setNotifications(merged);
          onUnreadCountChange?.(0);
        })
        .catch((error: unknown) => {
          if (seq !== actionSequenceRef.current) return;
          const message = error instanceof Error ? error.message : 'อัปเดตสถานะการอ่านไม่สำเร็จ';
          if (!message.includes('Supabase is not configured')) {
            setParentError(message);
          }
        })
        .finally(() => setParentBusy(false));
      return;
    }

    const updated = markScopedNotificationsReadForUser({
      currentUser,
      schoolId: effectiveSchoolId,
      ownStudentIds,
      announcements,
      lang,
    });
    setNotifications(updated);
    onUnreadCountChange?.(0);
  };

  const handleClearAll = () => {
    actionSequenceRef.current += 1;
    if (currentUser.role === 'parent') {
      const seq = actionSequenceRef.current;
      setParentBusy(true);
      setParentError('');
      clearScopedNotificationsForUser({
        currentUser,
        schoolId: effectiveSchoolId,
        ownStudentIds,
        announcements,
        lang,
      });
      setNotifications([]);
      onUnreadCountChange?.(0);
      void clearParentNotifications()
        .catch((error: unknown) => {
          if (seq !== actionSequenceRef.current) return;
          const message = error instanceof Error ? error.message : 'ล้างประวัติไม่สำเร็จ';
          if (!message.includes('Supabase is not configured')) {
            setParentError(message);
          }
        })
        .finally(() => setParentBusy(false));
      return;
    }

    clearScopedNotificationsForUser({
      currentUser,
      schoolId: effectiveSchoolId,
      ownStudentIds,
      announcements,
      lang,
    });
    setNotifications([]);
    onUnreadCountChange?.(0);
  };

  const handleDismissOne = (notif: EduVerseNotification) => {
    actionSequenceRef.current += 1;
    setNotifications((prev) => {
      const next = prev.filter((item) => item.id !== notif.id);
      onUnreadCountChange?.(next.filter((item) => !item.read).length);
      return next;
    });

    if (
      currentUser.role === 'parent' &&
      notif.sourceKind !== 'announcement' &&
      notif.sourceKind !== 'holiday'
    ) {
      void deleteParentNotification(notif.id).catch((error: unknown) => {
        const message = error instanceof Error ? error.message : 'ลบการแจ้งเตือนไม่สำเร็จ';
        if (!message.includes('Supabase is not configured')) {
          setParentError(message);
        }
      });
      return;
    }

    dismissScopedNotificationForUser(notif.id, {
      currentUser,
      schoolId: effectiveSchoolId,
      ownStudentIds,
      announcements,
      lang,
    });
  };

  const handleChangeRetentionDays = (days: 3 | 7 | 14 | 30) => {
    const next: NotificationSettings = {
      ...settings,
      retentionDays: days,
    };
    setSettings(next);
    saveNotificationSettings(next);
    const updated = loadScopedNotifications();
    setNotifications(updated);
    onUnreadCountChange?.(updated.filter((item) => !item.read).length);
  };

  const handleToggleParentPush = async () => {
    setParentBusy(true);
    setParentError('');
    try {
      if (parentPreferences.pushEnabled) {
        await disableParentPushNotifications();
        setParentPreferences((previous) => ({ ...previous, pushEnabled: false }));
      } else {
        await enableParentPushNotifications();
        setPermission('granted');
        setParentPreferences((previous) => ({ ...previous, pushEnabled: true }));
      }
    } catch (error) {
      let message = error instanceof Error ? error.message : 'ปรับการแจ้งเตือนไม่สำเร็จ';
      if (parentPreferences.pushEnabled) {
        try {
          setParentPreferences(await loadParentNotificationPreferences());
        } catch (refreshError) {
          message += ` (${refreshError instanceof Error ? refreshError.message : 'ไม่สามารถโหลดสถานะล่าสุดได้'})`;
        }
      }
      setParentError(message);
    } finally {
      setParentBusy(false);
    }
  };

  const handleToggleParentCategory = async (
    key: keyof Omit<ParentNotificationPreferences, 'pushEnabled'>
  ) => {
    const updated = { ...parentPreferences, [key]: !parentPreferences[key] };
    setParentBusy(true);
    setParentError('');
    try {
      await saveParentNotificationPreferences(updated);
      setParentPreferences(updated);
    } catch (error) {
      setParentError(error instanceof Error ? error.message : 'บันทึกหมวดการแจ้งเตือนไม่สำเร็จ');
    } finally {
      setParentBusy(false);
    }
  };

  const handleToggleSetting = (
    key: keyof NotificationSettings | 'category',
    subKey?: keyof NotificationSettings['categories']
  ) => {
    if (key === 'enabled') {
      if (!settings.enabled || !pushStatus?.browserSubscribed) {
        void handleRequestPermission();
      } else {
        void handleDisableDevicePush();
      }
      return;
    }
    let next: NotificationSettings;
    if (key === 'category' && subKey) {
      next = {
        ...settings,
        categories: {
          ...settings.categories,
          [subKey]: !settings.categories[subKey],
        },
      };
    } else if (typeof settings[key as keyof NotificationSettings] === 'boolean') {
      next = {
        ...settings,
        [key]: !settings[key as keyof NotificationSettings],
      };
    } else {
      return;
    }
    setSettings(next);
    saveNotificationSettings(next);
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      maxWidthClass="max-w-lg"
      heightClass="max-h-[85dvh]"
      bodyClassName="flex-1 min-h-0 flex flex-col overflow-hidden"
      icon={<BaanPakKruLogo size={24} brandVariant={brand.brandKey} />}
      title={
        <span className="inline-flex items-center gap-2">
          <span>{lang === 'th' ? 'การแจ้งเตือนของคุณ' : 'Your Notifications'}</span>
          {unreadCount > 0 && (
            <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-600 text-white tabular-nums">
              {unreadCount} {lang === 'th' ? 'ใหม่' : 'new'}
            </span>
          )}
        </span>
      }
      subtitle={
        currentUser.role === 'parent'
          ? lang === 'th'
            ? isSchool
              ? 'แสดงเฉพาะข้อมูลบุตรหลานและประกาศจากโรงเรียน'
              : `แสดงเฉพาะข้อมูล${terms.member}ที่ดูแลและประกาศจาก${terms.orgUnit}`
            : `Only notifications for linked ${terms.memberPlural.toLowerCase()} and ${terms.orgUnit.toLowerCase()} announcements`
          : currentUser.role === 'student'
            ? lang === 'th'
              ? `แสดงเฉพาะแจ้งเตือนส่วนตัวของ${terms.member} วันหยุด และประกาศจาก${terms.orgUnit}`
              : `Personal ${terms.member.toLowerCase()} alerts, holidays, and bulletins`
            : lang === 'th'
              ? `แจ้งเตือนเฉพาะบัญชีของคุณและประกาศภายใน${terms.orgUnit}`
              : `Scoped real-time alerts for your ${terms.orgUnit.toLowerCase()} account`
      }
      headerActions={
        <button
          type="button"
          onClick={() => setActiveTab(activeTab === 'list' ? 'settings' : 'list')}
          className={`btn-icon-tool ${
            activeTab === 'settings'
              ? 'bg-[var(--color-primary)] text-white border-[var(--color-primary)]'
              : ''
          }`}
          title={lang === 'th' ? 'ตั้งค่าการแจ้งเตือน' : 'Notification Settings'}
          aria-label={lang === 'th' ? 'ตั้งค่าการแจ้งเตือน' : 'Notification Settings'}
        >
          <Settings2 className="w-4 h-4" />
        </button>
      }
      footer={
        <div className="flex items-center justify-between text-xs">
          <span className="text-[11px] text-[var(--color-text-muted)]">
            Scoped Notifications · {currentUser.role.toUpperCase()}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="btn-tool-neutral px-4 py-1.5 text-xs"
          >
            {lang === 'th' ? 'ปิด' : 'Close'}
          </button>
        </div>
      }
    >

        {/* iOS Home Screen Requirement Guidance */}
        {pushStatus?.isIOS && !pushStatus.isStandalone && (
          <div className="px-3.5 py-2.5 bg-indigo-50 dark:bg-indigo-950/60 border-b border-indigo-200 dark:border-indigo-800 text-[11px] text-indigo-900 dark:text-indigo-200 shrink-0 leading-relaxed">
            <strong>{lang === 'th' ? 'คำแนะนำสำหรับ iPhone / iPad:' : 'iPhone / iPad Tip:'}</strong>{' '}
            {lang === 'th'
              ? 'หากต้องการให้แจ้งเตือนเด้ง Pop-up + เสียง + สั่นขณะไม่ได้เปิดแอป กรุณาเปิดผ่าน Safari แล้วกด แชร์ → เพิ่มไปยังหน้าจอโฮม จากนั้นเปิดแอปจากไอคอนบนหน้าจอโฮม'
              : 'Add this app to your Home Screen via Safari Share menu, then open it from the Home Screen icon to enable background push notifications.'}
          </div>
        )}

        {/* Permission / Device Registration Request Banner (All non-parent roles) */}
        {currentUser.role !== 'parent' && (permission !== 'granted' || (pushStatus && !pushStatus.browserSubscribed && pushStatus.serverConfigured)) && isPushNotificationSupported() && (
          <div className="p-3 bg-amber-50 dark:bg-amber-950/60 border-b border-amber-200 dark:border-amber-800 flex items-center justify-between gap-3 text-xs shrink-0">
            <div className="flex items-center gap-2 text-amber-900 dark:text-amber-200">
              <AlertCircle className="w-4 h-4 shrink-0 text-amber-600" />
              <span>
                {lang === 'th'
                  ? 'ยังไม่ได้เปิดรับแจ้งเตือน Pop-up/เสียง/สั่นบนเครื่องนี้ (รับได้แม้ปิดแอป)'
                  : 'Background push notifications are not active on this device'}
              </span>
            </div>
            <button
              type="button"
              disabled={pushBusy}
              onClick={() => void handleRequestPermission()}
              className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white font-bold text-xs shrink-0 transition cursor-pointer shadow-xs"
            >
              {pushBusy
                ? lang === 'th' ? 'กำลังเปิด...' : 'Enabling...'
                : lang === 'th' ? 'เปิดแจ้งเตือนบนเครื่องนี้' : 'Enable Push'}
            </button>
          </div>
        )}

        {(pushError || (currentUser.role === 'parent' && parentError)) && (
          <div className="px-4 py-2 border-b border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200 text-xs shrink-0">
            {pushError || parentError}
          </div>
        )}

        {pushFeedback && (
          <div className="px-4 py-2 border-b border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200 text-xs font-medium shrink-0">
            {pushFeedback}
          </div>
        )}

        {activeTab === 'list' && (isEmergencyStaff || emergencyIncidents.length > 0) && (
          <section className="px-3.5 py-3 border-b border-rose-200 dark:border-rose-900/70 bg-rose-50/75 dark:bg-rose-950/25 shrink-0">
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-2 text-xs font-extrabold text-rose-900 dark:text-rose-200">
                <ShieldAlert className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                <span>
                  {lang === 'th' ? 'เหตุฉุกเฉิน SOS ล่าสุด' : 'Emergency SOS Cases'}
                </span>
                {emergencyIncidents.filter((item) => item.status === 'open').length > 0 && (
                  <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-rose-600 text-white text-[10px] font-black tabular-nums">
                    {emergencyIncidents.filter((item) => item.status === 'open').length}
                  </span>
                )}
              </div>
              {isEmergencyStaff && (
                <button
                  type="button"
                  onClick={() => setShowClosedEmergency((prev) => !prev)}
                  className="h-7 px-2.5 rounded-lg border border-rose-200 dark:border-rose-800 bg-[var(--color-card)] text-[11px] font-semibold text-[var(--color-text-body)] hover:text-[var(--color-text-title)] cursor-pointer transition"
                >
                  {showClosedEmergency
                    ? lang === 'th'
                      ? 'เฉพาะเคสที่เปิดอยู่'
                      : 'Active only'
                    : lang === 'th'
                      ? 'ดูประวัติเคสทั้งหมด'
                      : 'Include closed'}
                </button>
              )}
            </div>
            {emergencyIncidents.length === 0 ? (
              <p className="text-[11px] text-[var(--color-text-muted)]">
                {lang === 'th' ? 'ยังไม่มีเหตุฉุกเฉินที่กำลังดำเนินการ' : 'No active emergency incidents'}
              </p>
            ) : (
              <div className="flex gap-2.5 overflow-x-auto pb-1">
                {emergencyIncidents.slice(0, 8).map((incident) => {
                  const mapUrl =
                    incident.latitude != null && incident.longitude != null
                      ? `https://www.google.com/maps?q=${incident.latitude},${incident.longitude}`
                      : null;
                  const roleLabel = getEmergencyRoleLabel(incident.reporter_role, lang);
                  const incidentLabel = getIncidentTypeLabel(incident.incident_type, lang);
                  const statusMeta = EMERGENCY_STATUS_META[incident.status];
                  const context = parseLocationContext(
                    incident.location_error,
                    incident.place_note,
                    incident.detail_note
                  );
                  return (
                    <div
                      key={incident.id}
                      className="min-w-[248px] max-w-[260px] rounded-xl border border-rose-200 dark:border-rose-800/80 bg-[var(--color-card)] p-3 space-y-2 shrink-0"
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="inline-flex items-center gap-1.5 text-[10px] font-bold text-[var(--color-text-body)]">
                          <span
                            className={`w-2 h-2 rounded-full ${
                              incident.status === 'open'
                                ? 'bg-rose-600 animate-pulse'
                                : incident.status === 'acknowledged'
                                  ? 'bg-amber-500'
                                  : incident.status === 'responding'
                                    ? 'bg-sky-500'
                                    : incident.status === 'resolved'
                                      ? 'bg-emerald-500'
                                      : 'bg-slate-400'
                            }`}
                          />
                          <span>{lang === 'th' ? statusMeta.labelTh : statusMeta.labelEn}</span>
                        </span>
                        <span className="text-[10px] text-[var(--color-text-muted)] tabular-nums">
                          {new Date(incident.created_at).toLocaleTimeString(lang === 'th' ? 'th-TH' : 'en-US', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>

                      <div>
                        <div className="text-xs font-extrabold text-rose-800 dark:text-rose-200 truncate">
                          {incidentLabel}
                        </div>
                        <div className="text-[11px] font-semibold text-[var(--color-text-title)] truncate mt-0.5">
                          {incident.reporter_name} · {roleLabel}
                        </div>
                        {(context.placeNote || context.gpsError) && (
                          <div className="text-[10px] text-[var(--color-text-muted)] truncate mt-0.5">
                            {context.placeNote || context.gpsError}
                          </div>
                        )}
                      </div>

                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            window.dispatchEvent(new CustomEvent('eduverse:open-emergency', {
                              detail: { incidentId: incident.id },
                            }));
                            onClose();
                          }}
                          className="flex-1 min-h-[34px] px-2.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold cursor-pointer transition"
                        >
                          {lang === 'th' ? 'เปิดดู / จัดการเคส' : 'Open case'}
                        </button>
                        {mapUrl && (
                          <a
                            href={mapUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="w-9 min-h-[34px] rounded-lg border border-sky-300 dark:border-sky-700 bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 flex items-center justify-center hover:opacity-90"
                            aria-label={lang === 'th' ? 'เปิดพิกัดบนแผนที่' : 'Open map'}
                            title={lang === 'th' ? 'เปิดพิกัดบนแผนที่' : 'Open map'}
                          >
                            <MapPin className="w-4 h-4" />
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {canSimulateNotifications && testSentNotice && (
          <div className="p-2.5 bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-2 shrink-0">
            <CheckCircle2 className="w-4 h-4" />
            <span>{lang === 'th' ? 'ส่งการแจ้งเตือนทดสอบเรียบร้อยแล้ว' : 'Test notification dispatched'}</span>
          </div>
        )}

        {/* TAB 1: NOTIFICATION LIST */}
        {activeTab === 'list' && (
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
            <div className="px-4 py-2.5 border-b border-[var(--color-border)] flex flex-wrap items-center justify-between gap-2 text-xs shrink-0 bg-[var(--color-card)]">
              <div className="min-w-0">
                <span className="text-[11px] text-[var(--color-text-muted)] font-medium tabular-nums block">
                  {lang === 'th' ? `รายการแจ้งเตือนทั้งหมด (${notifications.length})` : `Notifications (${notifications.length})`}
                </span>
                <span className="text-[10px] text-[var(--color-text-muted)] tabular-nums">
                  {lang === 'th'
                    ? `เก็บย้อนหลังอัตโนมัติ ${settings.retentionDays} วัน (สูงสุด 80 รายการ)`
                    : `Auto-cleaned after ${settings.retentionDays} days (max 80)`}
                </span>
              </div>
              <div className="flex items-center gap-3">
                {unreadCount > 0 && (
                  <button
                    type="button"
                    disabled={parentBusy}
                    onClick={handleMarkAllRead}
                    className="text-[11px] text-[var(--color-primary-text)] font-semibold hover:underline cursor-pointer"
                  >
                    {lang === 'th' ? 'อ่านทั้งหมดแล้ว' : 'Mark all read'}
                  </button>
                )}
                {notifications.length > 0 && (
                  <button
                    type="button"
                    disabled={parentBusy}
                    onClick={handleClearAll}
                    className="text-[11px] text-rose-600 dark:text-rose-400 font-semibold hover:underline cursor-pointer flex items-center gap-1"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>{lang === 'th' ? 'ล้างทั้งหมด' : 'Clear all'}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Staff/Teacher simulation toolbar (never shown to students or parents) */}
            {canSimulateNotifications && (
              <div className="px-3 py-2 bg-[var(--color-card-subtle)] border-b border-[var(--color-border)] space-y-1.5 shrink-0 text-xs">
                <span className="text-[10px] font-bold text-[var(--color-text-muted)] flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-amber-500" />
                  <span>{isSchool ? 'ทดสอบส่งการแจ้งเตือน (เฉพาะบัญชีครู/แอดมิน):' : `ทดสอบส่งการแจ้งเตือน (เฉพาะบัญชี${terms.leader}/${terms.adminLabel}):`}</span>
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleTestNotification('period_start')}
                    className="px-2 py-1 rounded-lg bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700 text-[10px] font-bold hover:opacity-90 cursor-pointer"
                  >
                    เริ่ม{terms.periodUnit} &amp; เช็คอิน
                  </button>
                  <button
                    type="button"
                    onClick={() => handleTestNotification('period_end')}
                    className="px-2 py-1 rounded-lg bg-indigo-100 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-300 border border-indigo-300 dark:border-indigo-700 text-[10px] font-bold hover:opacity-90 cursor-pointer"
                  >
                    หมด{terms.periodUnit} &amp; เช็คเอาท์
                  </button>
                  <button
                    type="button"
                    onClick={() => handleTestNotification('late_alert')}
                    className="px-2 py-1 rounded-lg bg-amber-100 dark:bg-amber-950 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-700 text-[10px] font-bold hover:opacity-90 cursor-pointer"
                  >
                    ลืมเช็คชื่อ / มาสาย
                  </button>
                  <button
                    type="button"
                    onClick={() => handleTestNotification('teacher_leave')}
                    className="px-2 py-1 rounded-lg bg-purple-100 dark:bg-purple-950 text-purple-900 dark:text-purple-200 border border-purple-300 dark:border-purple-700 text-[10px] font-bold hover:opacity-90 cursor-pointer"
                  >
                    {isSchool ? 'ครูลาสอน (CC)' : `${terms.leader}ลา (CC)`}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleTestNotification('gate_checkin')}
                    className="px-2 py-1 rounded-lg bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300 border border-blue-300 dark:border-blue-700 text-[10px] font-bold hover:opacity-90 cursor-pointer"
                  >
                    {isSchool ? 'เช็คชื่อเข้า รร.' : `เช็คชื่อเข้า${terms.orgUnit}`}
                  </button>
                </div>
              </div>
            )}

            {/* List */}
            <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-2.5">
              {notifications.length === 0 ? (
                <div className="text-center py-14 space-y-2 text-[var(--color-text-muted)]">
                  <div className="w-12 h-12 rounded-2xl bg-[var(--color-card-subtle)] border border-[var(--color-border)] flex items-center justify-center mx-auto">
                    <BellOff className="w-6 h-6" />
                  </div>
                  <p className="text-sm font-semibold text-[var(--color-text-title)]">
                    {lang === 'th' ? 'ยังไม่มีการแจ้งเตือนใหม่' : 'No notifications yet'}
                  </p>
                  <p className="text-xs max-w-xs mx-auto leading-relaxed">
                    {lang === 'th'
                      ? isSchool
                        ? 'รายการเช็คชื่อเข้า-ออก การบ้าน ผลการเรียน วันหยุดราชการ และประกาศจากโรงเรียนจะแสดงที่นี่'
                        : `รายการเช็คอิน-เอาท์ ${terms.task} ${terms.evaluation} วันหยุด และประกาศจาก${terms.orgUnit}จะแสดงที่นี่`
                      : `Your personal check-ins, ${terms.task.toLowerCase()}, holidays, and bulletins will appear here.`}
                  </p>
                </div>
              ) : (
                notifications.map((notif) => {
                  const isHoliday = notif.sourceKind === 'holiday';
                  const isAnnouncement = notif.sourceKind === 'announcement';
                  const isGradeAlert = notif.metadata?.alertType === 'grade_update';

                  const categoryLabel = isHoliday
                    ? lang === 'th'
                      ? `วันหยุดราชการ/${terms.orgUnit}`
                      : 'Holiday'
                    : isAnnouncement
                      ? lang === 'th'
                        ? `ประกาศ${terms.orgUnit}`
                        : `${terms.orgUnit} Notice`
                      : isGradeAlert
                        ? lang === 'th'
                          ? terms.evaluation
                          : `${terms.evaluation} Alert`
                        : {
                            attendance: lang === 'th' ? 'เช็คชื่อ' : 'Attendance',
                            homework: lang === 'th' ? terms.task : terms.task,
                            announcement: lang === 'th' ? 'ประกาศ' : 'Bulletin',
                            system: lang === 'th' ? 'ระบบ' : 'System',
                          }[notif.category as 'attendance' | 'homework' | 'announcement' | 'system'];

                  const parsedDate = new Date(notif.timestamp);
                  const timeText = Number.isNaN(parsedDate.getTime())
                    ? ''
                    : parsedDate.toLocaleDateString('th-TH', { day: 'numeric', month: 'short' }) +
                      ' · ' +
                      parsedDate.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' });

                  return (
                    <div
                      key={notif.id}
                      className={`p-3.5 rounded-2xl border transition ${
                        notif.read
                          ? 'bg-[var(--color-card)] border-[var(--color-border)]'
                          : 'bg-[var(--color-primary-light)] border-[var(--color-primary)]/30'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--color-text-muted)]">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--color-text-title)]">
                          {isHoliday ? (
                            <CalendarDays className="w-3.5 h-3.5 text-rose-500" />
                          ) : isAnnouncement ? (
                            <Megaphone className="w-3.5 h-3.5 text-amber-500" />
                          ) : null}
                          <span>{categoryLabel}</span>
                          {!notif.read && (
                            <span className="text-[10px] font-bold text-[var(--color-primary-text)]">· ใหม่</span>
                          )}
                        </span>
                        <div className="flex items-center gap-2 shrink-0">
                          {timeText && (
                            <span className="inline-flex items-center gap-1 tabular-nums">
                              <Clock className="w-3 h-3" />
                              {timeText}
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDismissOne(notif)}
                            className="p-1 rounded-md text-[var(--color-text-muted)] hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer transition"
                            title={lang === 'th' ? 'ลบข้อความนี้' : 'Dismiss'}
                            aria-label={lang === 'th' ? 'ลบข้อความแจ้งเตือนนี้' : 'Dismiss notification'}
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <h4 className="text-xs font-bold text-[var(--color-text-title)] mt-1 leading-snug">
                        {notif.title}
                      </h4>
                      <p className="text-[11px] text-[var(--color-text-body)] mt-0.5 leading-relaxed">
                        {notif.body}
                      </p>

                      {notif.metadata?.incidentId && (
                        <button
                          type="button"
                          onClick={() => {
                            const incidentId = String(notif.metadata?.incidentId);
                            window.dispatchEvent(new CustomEvent('eduverse:open-emergency', {
                              detail: { incidentId },
                            }));
                            onClose();
                          }}
                          className="mt-2.5 w-full min-h-[40px] rounded-xl border border-rose-300 bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200 text-xs font-black hover:bg-rose-100 dark:hover:bg-rose-950 cursor-pointer"
                        >
                          {lang === 'th' ? 'เปิดข้อมูลเหตุฉุกเฉินและพิกัด' : 'Open emergency incident and location'}
                        </button>
                      )}

                      {currentUser.role === 'parent' &&
                        notif.category === 'attendance' &&
                        linkedStudents.length > 0 &&
                        /ขาด|ยังไม่พบการเข้าเรียน|ยังไม่สแกน|absent/i.test(`${notif.title} ${notif.body}`) && (
                          <div className="mt-2.5 pt-2 border-t border-[var(--color-border)]/70">
                            {excuseSubmittedMap[notif.id] ? (
                              <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                                <span>
                                  {lang === 'th'
                                    ? `ส่งคำชี้แจง/ใบลาถึง${terms.homeroomLeader}แล้ว`
                                    : `Excuse / leave request sent to ${terms.leader.toLowerCase()}`}
                                </span>
                              </p>
                            ) : excuseOpenNotifId === notif.id ? (
                              <form
                                onSubmit={async (event) => {
                                  event.preventDefault();
                                  if (excuseSubmitting) return;
                                  const targetStudentId =
                                    excuseStudentId ||
                                    (typeof notif.metadata?.studentId === 'string' ? notif.metadata.studentId : '') ||
                                    linkedStudents[0]?.id ||
                                    '';
                                  if (!targetStudentId) {
                                    setExcuseError(`ไม่พบข้อมูล${terms.member}ที่เชื่อมโยง`);
                                    return;
                                  }
                                  if (!excuseReason.trim()) {
                                    setExcuseError(`กรุณาระบุสาเหตุหรือข้อความชี้แจงถึง${terms.leader}`);
                                    return;
                                  }
                                  setExcuseSubmitting(true);
                                  setExcuseError('');
                                  try {
                                    const createdLeave = await submitParentExcuseOnServer({
                                      schoolId: notif.schoolId || effectiveSchoolId,
                                      studentId: targetStudentId,
                                      leaveType: excuseLeaveType,
                                      startDate: excuseDate || getLocalDateString(),
                                      endDate: excuseDate || getLocalDateString(),
                                      reason: excuseReason.trim(),
                                    });
                                    onParentLeaveSubmitted?.(createdLeave);
                                    setExcuseSubmittedMap((prev) => ({ ...prev, [notif.id]: true }));
                                    setExcuseOpenNotifId(null);
                                    setExcuseReason('');
                                  } catch (err) {
                                    setExcuseError(err instanceof Error ? err.message : 'ส่งคำชี้แจงไม่สำเร็จ');
                                  } finally {
                                    setExcuseSubmitting(false);
                                  }
                                }}
                                className="space-y-2.5 p-2.5 rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)]"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-[11px] font-bold text-[var(--color-text-title)]">
                                    {lang === 'th' ? 'แจ้งเหตุผล / ยื่นใบลาออนไลน์' : 'Submit Absence Excuse / Leave'}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setExcuseOpenNotifId(null);
                                      setExcuseError('');
                                    }}
                                    className="text-[11px] text-[var(--color-text-muted)] hover:text-[var(--color-text-title)] cursor-pointer"
                                  >
                                    {lang === 'th' ? 'ยกเลิก' : 'Cancel'}
                                  </button>
                                </div>

                                {linkedStudents.length > 1 && (
                                  <div>
                                    <label className="block text-[10px] font-semibold text-[var(--color-text-muted)] mb-0.5">
                                      {lang === 'th' ? `เลือก${terms.member}` : terms.member}
                                    </label>
                                    <select
                                      value={excuseStudentId}
                                      onChange={(e) => setExcuseStudentId(e.target.value)}
                                      className="w-full px-2.5 py-1.5 text-[11px] rounded-lg bg-[var(--color-card)] border border-[var(--color-border)] text-[var(--color-text-title)]"
                                    >
                                      {linkedStudents.map((stu) => (
                                        <option key={stu.id} value={stu.id}>
                                          {`${stu.firstNameTh || ''} ${stu.lastNameTh || ''}`.trim() ||
                                            `${stu.firstNameEn || ''} ${stu.lastNameEn || ''}`.trim() ||
                                            stu.studentIdNumber}{' '}
                                          ({stu.gradeLevel}/{stu.room})
                                        </option>
                                      ))}
                                    </select>
                                  </div>
                                )}

                                <div className="grid grid-cols-2 gap-2">
                                  <div>
                                    <label className="block text-[10px] font-semibold text-[var(--color-text-muted)] mb-0.5">
                                      {lang === 'th' ? 'ประเภทการลา' : 'Leave Type'}
                                    </label>
                                    <select
                                      value={excuseLeaveType}
                                      onChange={(e) => setExcuseLeaveType(e.target.value as 'sick' | 'personal')}
                                      className="w-full px-2.5 py-1.5 text-[11px] rounded-lg bg-[var(--color-card)] border border-[var(--color-border)] text-[var(--color-text-title)]"
                                    >
                                      <option value="sick">{lang === 'th' ? 'ลาป่วย' : 'Sick Leave'}</option>
                                      <option value="personal">{lang === 'th' ? 'ลากิจ' : 'Personal Leave'}</option>
                                    </select>
                                  </div>
                                  <div>
                                    <label className="block text-[10px] font-semibold text-[var(--color-text-muted)] mb-0.5">
                                      {lang === 'th' ? 'วันที่' : 'Date'}
                                    </label>
                                    <input
                                      type="date"
                                      value={excuseDate}
                                      onChange={(e) => setExcuseDate(e.target.value)}
                                      className="w-full px-2.5 py-1.5 text-[11px] rounded-lg bg-[var(--color-card)] border border-[var(--color-border)] text-[var(--color-text-title)]"
                                    />
                                  </div>
                                </div>

                                <div>
                                  <textarea
                                    rows={2}
                                    value={excuseReason}
                                    onChange={(e) => setExcuseReason(e.target.value)}
                                    placeholder={
                                      lang === 'th'
                                        ? 'เช่น น้องมีไข้ขอลาป่วย 1 วัน / เดินทางมาสายเนื่องจากรถติด'
                                        : 'Reason for absence or late arrival...'
                                    }
                                    className="w-full px-2.5 py-1.5 text-[11px] rounded-lg bg-[var(--color-card)] border border-[var(--color-border)] text-[var(--color-text-title)] focus:outline-none focus:ring-1 focus:ring-emerald-600"
                                  />
                                </div>

                                {excuseError && (
                                  <p role="alert" className="text-[11px] text-rose-600 dark:text-rose-400">
                                    {excuseError}
                                  </p>
                                )}

                                <div className="flex justify-end">
                                  <button
                                    type="submit"
                                    disabled={excuseSubmitting}
                                    className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                                  >
                                    <Send className="w-3 h-3" />
                                    <span>
                                      {excuseSubmitting
                                        ? lang === 'th'
                                          ? 'กำลังส่ง...'
                                          : 'Submitting...'
                                        : lang === 'th'
                                          ? `ส่งคำชี้แจงให้${terms.leader}`
                                          : `Send to ${terms.leader}`}
                                    </span>
                                  </button>
                                </div>
                              </form>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  const metaStudentId =
                                    typeof notif.metadata?.studentId === 'string' &&
                                    linkedStudents.some((s) => s.id === notif.metadata?.studentId)
                                      ? notif.metadata.studentId
                                      : linkedStudents[0]?.id || '';
                                  const parsedNotifDate =
                                    !Number.isNaN(parsedDate.getTime())
                                      ? getLocalDateString(parsedDate)
                                      : getLocalDateString();
                                  setExcuseOpenNotifId(notif.id);
                                  setExcuseStudentId(metaStudentId);
                                  setExcuseLeaveType('sick');
                                  setExcuseDate(parsedNotifDate);
                                  setExcuseReason('');
                                  setExcuseError('');
                                }}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/50 border border-amber-200 dark:border-amber-800 text-[11px] font-semibold text-amber-800 dark:text-amber-200 cursor-pointer transition"
                              >
                                <FileText className="w-3.5 h-3.5" />
                                <span>{lang === 'th' ? 'แจ้งเหตุผล / ยื่นใบลา' : 'Reply / Submit Leave'}</span>
                              </button>
                            )}
                          </div>
                        )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* TAB 2: SETTINGS */}
        {activeTab === 'settings' && currentUser.role === 'parent' && (
          <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-4 text-xs">
            <section className="p-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] space-y-3">
              <div className="flex items-start gap-3">
                <Smartphone className="w-5 h-5 text-[var(--color-primary-text)] shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold text-[var(--color-text-title)]">
                    {lang === 'th' ? 'แจ้งเตือนบนมือถือแบบ Pop-up + เสียง + สั่น (แม้ปิดแอป)' : 'Background Mobile Push Alerts'}
                  </h4>
                  <p className="mt-1 text-[11px] leading-relaxed text-[var(--color-text-muted)]">
                    {lang === 'th'
                      ? (isSchool
                          ? 'รับแจ้งเตือนทันทีเมื่อบุตรหลานเช็คชื่อเข้า-ออก ผลคะแนน หรือประกาศโรงเรียนโดยไม่ต้องเปิด LINE (ลงทะเบียนแล้ว '
                          : `รับแจ้งเตือนทันทีเมื่อ${terms.member}เช็คอิน-เอาท์ ${terms.evaluation} หรือประกาศ${terms.orgUnit} (ลงทะเบียนแล้ว `) +
                        (pushStatus?.serverDeviceCount ?? 0) +
                        ' เครื่อง)'
                      : 'Receive pop-up, sound, and vibration alerts even when the app is closed.'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={parentBusy || pushBusy}
                onClick={() => void handleToggleParentPush().then(() => refreshPushStatus())}
                className={`w-full px-4 py-2.5 rounded-xl font-bold text-xs transition disabled:opacity-50 cursor-pointer ${
                  parentPreferences.pushEnabled
                    ? 'bg-rose-100 text-rose-800 border border-rose-200 dark:bg-rose-950 dark:text-rose-200 dark:border-rose-800'
                    : 'bg-[var(--color-primary)] text-white'
                }`}
              >
                {parentBusy || pushBusy
                  ? lang === 'th'
                    ? 'กำลังบันทึก...'
                    : 'Saving...'
                  : parentPreferences.pushEnabled
                    ? lang === 'th'
                      ? 'ปิดการแจ้งเตือนผ่านแอปสำหรับบัญชีนี้'
                      : 'Turn off app notifications'
                    : lang === 'th'
                      ? 'เปิดรับการแจ้งเตือนบนอุปกรณ์นี้ (Pop-up + เสียง + สั่น)'
                      : 'Enable app notifications on this device'}
              </button>

              {pushStatus?.browserSubscribed && pushStatus?.serverConfigured && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    disabled={pushBusy}
                    onClick={() => void handleServerPushTest(0)}
                    className="px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] hover:bg-[var(--color-card-subtle)] text-[var(--color-text-title)] font-semibold text-[11px] flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5 text-[var(--color-primary-text)]" />
                    <span>{lang === 'th' ? 'ทดสอบแจ้งเตือนทันที' : 'Test Push Now'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={pushBusy}
                    onClick={() => void handleServerPushTest(5)}
                    className="px-3 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-[11px] flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Timer className="w-3.5 h-3.5" />
                    <span>{lang === 'th' ? 'ทดสอบตอนปิดแอป (รอ 5 วิ)' : 'Test Closed App (5s)'}</span>
                  </button>
                </div>
              )}
            </section>

            <section className="space-y-2.5">
              <h4 className="font-bold text-[var(--color-text-title)]">
                {lang === 'th' ? 'เลือกหมวดแจ้งเตือนในแอป' : 'Choose in-app notification categories'}
              </h4>
              {[
                { key: 'attendanceEnabled', labelTh: isSchool ? 'การเข้าเรียน มาสาย และการลา' : 'การเข้างาน มาสาย และการลา', labelEn: 'Attendance, late arrivals, and leave' },
                { key: 'homeworkEnabled', labelTh: isSchool ? 'การบ้านและผลการเรียน' : `${terms.task}และ${terms.evaluation}`, labelEn: `${terms.task} and ${terms.evaluation}` },
                { key: 'announcementEnabled', labelTh: `ประกาศจาก${terms.orgUnit}`, labelEn: `${terms.orgUnit} announcements` },
              ].map((item) => {
                const key = item.key as keyof Omit<ParentNotificationPreferences, 'pushEnabled'>;
                return (
                  <div key={item.key} className="p-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] flex items-center justify-between gap-3">
                    <span>{lang === 'th' ? item.labelTh : item.labelEn}</span>
                    <button
                      type="button"
                      disabled={parentBusy}
                      aria-label={lang === 'th' ? item.labelTh : item.labelEn}
                      aria-pressed={parentPreferences[key]}
                      onClick={() => void handleToggleParentCategory(key)}
                      className={`w-10 h-5 rounded-full transition-colors relative disabled:opacity-50 ${
                        parentPreferences[key] ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-700'
                      }`}
                    >
                      <span
                        className={`w-4 h-4 rounded-full bg-white shadow-md absolute top-0.5 transition-transform ${
                          parentPreferences[key] ? 'right-0.5' : 'left-0.5'
                        }`}
                      />
                    </button>
                  </div>
                );
              })}
            </section>
          </div>
        )}

        {activeTab === 'settings' && currentUser.role !== 'parent' && (
          <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-4 text-xs">
            <div className="p-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <span className="font-bold text-[var(--color-text-title)] block">
                    {lang === 'th' ? 'แจ้งเตือนพื้นหลังบนมือถือ (แม้ปิดแอป)' : 'Background Mobile Push'}
                  </span>
                  <span className="text-[11px] text-[var(--color-text-muted)]">
                    {pushStatus?.browserSubscribed
                      ? lang === 'th'
                        ? `ลงทะเบียนเครื่องนี้แล้ว (${pushStatus.serverDeviceCount} อุปกรณ์ในบัญชี) — เด้ง Pop-up + เสียง + สั่น`
                        : `Registered on this device (${pushStatus.serverDeviceCount} total)`
                      : lang === 'th'
                        ? 'รับการแจ้งเตือนเข้าเครื่องทันทีแม้ไม่ได้เปิดแอปและไม่ใช้ LINE'
                        : 'Receive pop-up, sound, and vibration alerts even when closed'}
                  </span>
                </div>
                <button
                  type="button"
                  disabled={pushBusy}
                  onClick={() => handleToggleSetting('enabled')}
                  className={`w-12 h-6 rounded-full transition-colors relative cursor-pointer shrink-0 disabled:opacity-50 ${
                    settings.enabled && pushStatus?.browserSubscribed ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-700'
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded-full bg-white shadow-md absolute top-0.5 transition-transform ${
                      settings.enabled && pushStatus?.browserSubscribed ? 'right-0.5' : 'left-0.5'
                    }`}
                  />
                </button>
              </div>

              {pushStatus && !pushStatus.serverConfigured && (
                <p className="text-[11px] text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 rounded-xl px-3 py-2">
                  {lang === 'th'
                    ? 'ยังไม่ได้ตั้งค่า VAPID_PUBLIC_KEY และ VAPID_PRIVATE_KEY บนเซิร์ฟเวอร์ (ดูคู่มือหลังบันทึก)'
                    : 'Server VAPID keys are not configured yet.'}
                </p>
              )}

              {pushStatus?.migrationRequired && (
                <p className="text-[11px] text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 rounded-xl px-3 py-2">
                  {lang === 'th'
                    ? 'กรุณารันไฟล์ SQL 20261202000002_all_roles_web_push.sql ใน Supabase ก่อนลงทะเบียนอุปกรณ์'
                    : 'Run 20261202000002_all_roles_web_push.sql in Supabase first.'}
                </p>
              )}

              {pushStatus?.browserSubscribed && pushStatus?.serverConfigured && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    disabled={pushBusy}
                    onClick={() => void handleServerPushTest(0)}
                    className="px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] hover:bg-[var(--color-card-subtle)] text-[var(--color-text-title)] font-semibold text-[11px] flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5 text-[var(--color-primary-text)]" />
                    <span>{lang === 'th' ? 'ทดสอบแจ้งเตือนทันที' : 'Test Push Now'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={pushBusy}
                    onClick={() => void handleServerPushTest(5)}
                    className="px-3 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-[11px] flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Timer className="w-3.5 h-3.5" />
                    <span>{lang === 'th' ? 'ทดสอบตอนปิดแอป (รอ 5 วิ)' : 'Test Closed App (5s)'}</span>
                  </button>
                </div>
              )}
            </div>

            <div className="space-y-2.5">
              <h4 className="font-bold text-[var(--color-text-title)] uppercase tracking-wider text-[11px]">
                {lang === 'th' ? 'เสียงและการสั่น' : 'Sound & Vibration'}
              </h4>
              <div className="p-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Volume2 className="w-4 h-4 text-blue-600" />
                  <span>{lang === 'th' ? 'เสียงแจ้งเตือน' : 'Notification sound'}</span>
                </div>
                <button
                  type="button"
                  onClick={() => handleToggleSetting('sound')}
                  className={`w-10 h-5 rounded-full transition-colors relative cursor-pointer ${
                    settings.sound ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-700'
                  }`}
                >
                  <span
                    className={`w-4 h-4 rounded-full bg-white shadow-md absolute top-0.5 transition-transform ${
                      settings.sound ? 'right-0.5' : 'left-0.5'
                    }`}
                  />
                </button>
              </div>
              <div className="p-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Vibrate className="w-4 h-4 text-purple-600" />
                  <span>{lang === 'th' ? 'การสั่นเตือนบนมือถือ' : 'Haptic vibration'}</span>
                </div>
                <button
                  type="button"
                  onClick={() => handleToggleSetting('vibrate')}
                  className={`w-10 h-5 rounded-full transition-colors relative cursor-pointer ${
                    settings.vibrate ? 'bg-purple-600' : 'bg-slate-300 dark:bg-slate-700'
                  }`}
                >
                  <span
                    className={`w-4 h-4 rounded-full bg-white shadow-md absolute top-0.5 transition-transform ${
                      settings.vibrate ? 'right-0.5' : 'left-0.5'
                    }`}
                  />
                </button>
              </div>
            </div>

            <div className="space-y-2.5">
              <h4 className="font-bold text-[var(--color-text-title)] uppercase tracking-wider text-[11px]">
                {lang === 'th' ? 'หมวดหมู่การแจ้งเตือน' : 'Notification Categories'}
              </h4>
              {[
                { key: 'attendance', labelTh: 'เช็คชื่อเข้า-ออก & ขาด ลา มาสาย', labelEn: 'Attendance & Late Alerts' },
                { key: 'homework', labelTh: isSchool ? 'การบ้านใหม่ & ผลการเรียน' : `${terms.task}ใหม่ & ${terms.evaluation}`, labelEn: `New ${terms.task} & ${terms.evaluation}` },
                { key: 'announcement', labelTh: `ประกาศจาก${terms.orgUnit} & วันหยุดราชการ`, labelEn: `${terms.orgUnit} Bulletins & Holidays` },
              ].map((item) => (
                <div key={item.key} className="p-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] flex items-center justify-between">
                  <span>{lang === 'th' ? item.labelTh : item.labelEn}</span>
                  <button
                    type="button"
                    onClick={() => handleToggleSetting('category', item.key as any)}
                    className={`w-10 h-5 rounded-full transition-colors relative cursor-pointer ${
                      settings.categories[item.key as keyof NotificationSettings['categories']]
                        ? 'bg-blue-600'
                        : 'bg-slate-300 dark:bg-slate-700'
                    }`}
                  >
                    <span
                      className={`w-4 h-4 rounded-full bg-white shadow-md absolute top-0.5 transition-transform ${
                        settings.categories[item.key as keyof NotificationSettings['categories']]
                          ? 'right-0.5'
                          : 'left-0.5'
                      }`}
                    />
                  </button>
                </div>
              ))}
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h4 className="font-bold text-[var(--color-text-title)] uppercase tracking-wider text-[11px]">
                  {lang === 'th' ? 'ระยะเวลาเก็บข้อความ (ลบอัตโนมัติ)' : 'Auto-Delete Retention'}
                </h4>
                <span className="text-[11px] font-semibold text-[var(--color-primary-text)] tabular-nums">
                  {settings.retentionDays} {lang === 'th' ? 'วัน' : 'days'}
                </span>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {([3, 7, 14, 30] as const).map((days) => (
                  <button
                    key={days}
                    type="button"
                    onClick={() => handleChangeRetentionDays(days)}
                    className={`min-h-[36px] rounded-xl border text-xs font-bold tabular-nums cursor-pointer transition ${
                      settings.retentionDays === days
                        ? 'border-[var(--color-primary)] bg-[var(--color-primary-light)] text-[var(--color-primary-text)]'
                        : 'border-[var(--color-border)] bg-[var(--color-card)] text-[var(--color-text-body)] hover:bg-[var(--color-card-subtle)]'
                    }`}
                  >
                    {days} {lang === 'th' ? 'วัน' : 'd'}
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-[var(--color-text-muted)]">
                {lang === 'th'
                  ? 'ข้อความแจ้งเตือนที่เก่ากว่าจำนวนวันที่เลือกจะถูกลบออกจากรายการอัตโนมัติ (ค่าเริ่มต้น 7 วัน)'
                  : 'Notifications older than the selected days are removed automatically (default 7 days).'}
              </p>
            </div>

            {canSimulateNotifications && (
              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleTestNotification}
                  className="w-full py-2.5 px-4 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{lang === 'th' ? 'ทดสอบส่งการแจ้งเตือนเข้าอุปกรณ์เดี๋ยวนี้' : 'Dispatch Test Notification'}</span>
                </button>
              </div>
            )}
          </div>
        )}

    </BaseModal>
  );
};

