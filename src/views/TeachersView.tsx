import React, { useEffect, useMemo, useState } from 'react';
import { Teacher, Student, AppLanguage, UserRole, TeacherPortfolioWork, LeaveRequest, OrganizationType } from '../types';
import { ModuleTourTrigger } from '../components/guide/GuideTourContext';
import { FutureNavIcon } from '../components/common/FutureIcon';
import { BaseModal } from '../components/common/BaseModal';
import { PageHeader } from '../components/common/PageShell';
import { getOrgTerms, normalizeOrganizationType, resolveBrandIdentity } from '../lib/orgTerminology';
import { 
  GraduationCap, 
  Search, 
  Filter, 
  Plus, 
  Mail, 
  Phone, 
  Award, 
  BookOpen, 
  ShieldCheck, 
  Edit3, 
  Trash2, 
  Download, 
  CheckCircle2, 
  MessageSquare,
  X,
  UserCheck,
  Building2,
  Camera,
  Sparkles,
  TrendingUp,
  FileCheck2,
  FileText,
  BrainCircuit,
  ExternalLink,
  Target,
  BarChart3,
  Calendar,
  Tag,
  FileSpreadsheet,
  Send,
  RefreshCw,
  Briefcase,
  Copy,
  Check,
  Link2,
  AlertTriangle,
  Users,
} from 'lucide-react';
import { ImageCaptureUploadModal } from '../components/modals/ImageCaptureUploadModal';
import { ConfirmActionModal } from '../components/modals/ConfirmActionModal';
import { PagedList } from '../components/PagedList';
import { StaffPositionConfigPanel } from '../components/StaffPositionConfigPanel';
import { StaffOrganizationView } from './StaffOrganizationView';
import { getTeacherDuplicateReasons } from '../lib/duplicateRecords';
import { DEFAULT_STAFF_POSITION_OPTIONS } from '../lib/schoolSettings';
import { useSchoolCustomPresets } from '../lib/schoolCustomPresets';
import { ALL_GRADE_LEVELS } from '../data/studentAcademicData';
import { getModuleTone } from '../lib/moduleTheme';
import {
  canonicalSchoolRoom,
  dedupeTimetableRooms,
  extractShortThaiGradePrefix,
  isSameThaiGradeLevel,
  isSameTimetableRoom,
  normalizeThaiGradeLevel,
} from '../lib/timetableRoomMatch';
import { loadStaffInviteRpcSql, saveTeachersToDb } from '../lib/supabase';
import { emitAppToast } from '../components/common/ToastProvider';
import {
  approveStaffParentAccountInSupabase,
  InviteBackendSetupError,
  inviteTeacherOrParentAccount,
  listSchoolStaffParentAccounts,
  sendStaffInvitationSystemEmail,
  type StaffParentAccountLink,
  type TeacherParentInviteResult,
} from '../lib/authDb';
import { TableActionMenu, TableActionItem } from '../components/common/TableActionMenu';
import { PaginatedTableRows } from '../components/common/PaginatedTableRows';
import { EmptyState } from '../components/common/EmptyState';
import { StatusBadge } from '../components/common/StatusBadge';
import { TeacherHrAndDutyPanel } from '../components/admin/TeacherHrAndDutyPanel';
import { analyzeTeacherLicenseExpiry, mergeTeachersWithHrCache } from '../lib/schoolHrAndOpsStore';
import { teacherFormSchema, validateWithSchema } from '../lib/formValidation';

interface TeachersViewProps {
  teachers: Teacher[];
  students?: Student[];
  leaveRequests?: LeaveRequest[];
  lang: AppLanguage;
  currentRole: UserRole;
  schoolId?: string;
  onAddTeacher?: (teacher: Teacher) => void;
  onUpdateTeacher?: (teacher: Teacher) => void | Promise<void>;
  onDeleteTeacher?: (teacherId: string) => void;
  onPurgeSampleTeachers?: () => void;
  onOpenImportExport?: () => void;
  staffPositionOptions?: string[];
  onUpdateStaffPositionOptions?: (options: string[]) => Promise<void> | void;
  academicYear?: string;
  organizationType?: OrganizationType;
  onOpenFullHrPayroll?: () => void;
}

const getSubordinateTeacherIds = (teachers: Teacher[], teacherId: string): Set<string> => {
  const descendants = new Set<string>();
  const pendingIds = [teacherId];

  while (pendingIds.length > 0) {
    const managerId = pendingIds.pop();
    if (!managerId) continue;
    teachers.forEach((teacher) => {
      if (teacher.reportsToTeacherId === managerId && !descendants.has(teacher.id)) {
        descendants.add(teacher.id);
        pendingIds.push(teacher.id);
      }
    });
  }

  return descendants;
};

export const TeachersView: React.FC<TeachersViewProps> = ({
  teachers: rawTeachers,
  students = [],
  leaveRequests = [],
  lang,
  currentRole,
  schoolId = 'default-school',
  onAddTeacher = () => {},
  onUpdateTeacher = () => {},
  onDeleteTeacher = () => {},
  onPurgeSampleTeachers,
  onOpenImportExport,
  staffPositionOptions = [],
  onUpdateStaffPositionOptions,
  academicYear = '2569',
  organizationType = 'school',
  onOpenFullHrPayroll,
}) => {
  const teachers = useMemo(() => mergeTeachersWithHrCache(schoolId, rawTeachers), [schoolId, rawTeachers]);
  const { presets, updatePresets } = useSchoolCustomPresets(schoolId);
  const resolvedOrgType = normalizeOrganizationType(organizationType);
  const orgTerms = getOrgTerms(resolvedOrgType, lang);
  const isSchoolOrg = resolvedOrgType === 'school';
  const orgLeaderShort = orgTerms.leader.split('/')[0].trim();
  const orgBrand = resolveBrandIdentity({ organizationType: resolvedOrgType });
  const [searchTerm, setSearchTerm] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [positionFilter, setPositionFilter] = useState('all');
  const [homeroomFilter, setHomeroomFilter] = useState('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showPositionConfigPanel, setShowPositionConfigPanel] = useState(false);
  const [showPositionConfigModal, setShowPositionConfigModal] = useState(false);
  const [showStaffMetaModal, setShowStaffMetaModal] = useState(false);
  const [newDepartmentInput, setNewDepartmentInput] = useState('');
  const [newStandingInput, setNewStandingInput] = useState('');
  const [customPositionMode, setCustomPositionMode] = useState(false);
  const [teacherFormStep, setTeacherFormStep] = useState<1 | 2>(1);
  const [editingTeacher, setEditingTeacher] = useState<Teacher | null>(null);
  const [selectedTeacherForDetail, setSelectedTeacherForDetail] = useState<Teacher | null>(null);
  const [detailTab, setDetailTab] = useState<'profile' | 'pa_portfolio' | 'teaching_analytics'>('profile');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [staffPage, setStaffPage] = useState<'directory' | 'organization' | 'hr_compliance' | 'duty_roster'>('directory');
  const [teacherAccounts, setTeacherAccounts] = useState<StaffParentAccountLink[]>([]);
  const [accountsLoading, setAccountsLoading] = useState(false);
  const [showAccountsPanel, setShowAccountsPanel] = useState(false);
  const [inviteModalTeacher, setInviteModalTeacher] = useState<Teacher | null>(null);
  const [inviteEmailInput, setInviteEmailInput] = useState('');
  const [inviteSubmitting, setInviteSubmitting] = useState(false);
  const [inviteFeedback, setInviteFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [inviteResult, setInviteResult] = useState<TeacherParentInviteResult | null>(null);
  const [inviteNeedsBackendSql, setInviteNeedsBackendSql] = useState<{ message: string; detail?: string } | null>(null);
  const [resendingSystemEmail, setResendingSystemEmail] = useState(false);
  const [staffInviteRpcSql, setStaffInviteRpcSql] = useState('');
  const [copiedInviteField, setCopiedInviteField] = useState<'link' | 'message' | 'sql' | null>(null);
  useEffect(() => {
    if (inviteNeedsBackendSql && !staffInviteRpcSql) {
      void loadStaffInviteRpcSql().then(setStaffInviteRpcSql);
    }
  }, [inviteNeedsBackendSql, staffInviteRpcSql]);
  const [approvingAccountId, setApprovingAccountId] = useState<string | null>(null);
  
  // Image Capture / Upload Modal State
  const [showPhotoModal, setShowPhotoModal] = useState(false);
  const [photoTarget, setPhotoTarget] = useState<'form' | 'detail'>('form');

  // New PA Portfolio Work state in detail modal
  const [showAddPaModal, setShowAddPaModal] = useState(false);
  const [paTitle, setPaTitle] = useState('');
  const [paCategory, setPaCategory] = useState<TeacherPortfolioWork['category']>('pa_agreement');
  const [paAspect, setPaAspect] = useState<TeacherPortfolioWork['paAspect']>('ด้านที่ 1 การจัดการเรียนรู้');
  const [paYear, setPaYear] = useState(academicYear);
  const [paDescription, setPaDescription] = useState('');
  const [paEvidenceType, setPaEvidenceType] = useState<TeacherPortfolioWork['evidenceType']>('pdf');
  const [paFileUrl, setPaFileUrl] = useState('');

  // Form state for adding/editing
  const [formData, setFormData] = useState<Partial<Teacher>>({
    teacherIdNumber: `TCH-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
    fullNameTh: '',
    fullNameEn: '',
    positionTitle: '',
    reportsToTeacherId: '',
    gender: 'male',
    email: '',
    phone: '',
    academicDegree: '',
    major: '',
    minor: '',
    academicStanding: '',
    department: '',
    teacherLicenseNo: '',
    teachingSubjects: [],
    homeroomClasses: [],
    teachingGrades: [],
    isSchoolAdmin: false,
    teachingExperienceYears: undefined,
    otherSkills: [],
    certifications: [],
    paScore: undefined,
    selfDevelopmentPlan: '',
    avatarUrl: '',
  });

  const [subjectInput, setSubjectInput] = useState('');
  const [homeroomInput, setHomeroomInput] = useState('');
  const [newSkillInput, setNewSkillInput] = useState('');
  const [gradeInput, setGradeInput] = useState('');
  const [certificationInput, setCertificationInput] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [pendingConfirm, setPendingConfirm] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    tone?: 'danger' | 'primary';
    action: () => void;
  } | null>(null);

  const departments = presets.departments;
  const academicStandings = presets.academicStandings;
  const validPropPositions = staffPositionOptions.map((s) => s.trim()).filter(Boolean);
  const configuredPositionOptions = Array.from(
    new Set(validPropPositions.length > 0 ? validPropPositions : DEFAULT_STAFF_POSITION_OPTIONS)
  );
  const resolvedPositionOptions = Array.from(
    new Set([
      ...configuredPositionOptions,
      ...teachers.map((t) => (t.positionTitle || '').trim()).filter(Boolean),
    ])
  );
  const unavailableManagerIds = editingTeacher
    ? getSubordinateTeacherIds(teachers, editingTeacher.id)
    : new Set<string>();

  const handleRenamePositionAcrossTeachers = (oldTitle: string, newTitle: string) => {
    teachers.forEach((teacher) => {
      if ((teacher.positionTitle || '').trim() === oldTitle.trim()) {
        const updated = { ...teacher, positionTitle: newTitle };
        onUpdateTeacher(updated);
        if (selectedTeacherForDetail?.id === teacher.id) {
          setSelectedTeacherForDetail(updated);
        }
      }
    });
    if ((formData.positionTitle || '').trim() === oldTitle.trim()) {
      setFormData((prev) => ({ ...prev, positionTitle: newTitle }));
    }
    if (positionFilter === oldTitle) {
      setPositionFilter(newTitle);
    }
  };
  const normalizeTeacherHomeroomLabel = (rawRoom: string): string => {
    const trimmed = rawRoom.normalize('NFC').trim();
    if (!trimmed) return '';
    if (extractShortThaiGradePrefix(trimmed)) {
      return canonicalSchoolRoom('', trimmed) || trimmed;
    }
    return trimmed;
  };
  const dedupeTeacherHomerooms = (rooms: string[] | undefined): string[] => {
    const result: string[] = [];
    for (const rawRoom of rooms || []) {
      const normalized = normalizeTeacherHomeroomLabel(rawRoom);
      if (!normalized) continue;
      if (!result.some((existing) => isSameTimetableRoom(existing, normalized))) {
        result.push(normalized);
      }
    }
    return result;
  };
  const dedupeTeacherGrades = (grades: string[] | undefined): string[] => {
    const result: string[] = [];
    for (const rawGrade of grades || []) {
      const trimmed = (rawGrade || '').normalize('NFC').trim();
      if (!trimmed) continue;
      const normalized = normalizeThaiGradeLevel(trimmed) || trimmed;
      if (
        !result.some(
          (existing) =>
            isSameThaiGradeLevel(existing, normalized) ||
            existing.toLocaleLowerCase() === normalized.toLocaleLowerCase()
        )
      ) {
        result.push(normalized);
      }
    }
    return result;
  };
  const studentHomeroomOptions = dedupeTimetableRooms([
    students.map((student) => canonicalSchoolRoom(student.gradeLevel, student.room)),
    presets.roomOptions,
  ]);
  const homeroomClassOptions = dedupeTimetableRooms([
    teachers.flatMap((t) => t.homeroomClasses || []),
    studentHomeroomOptions,
  ]).sort((a, b) => a.localeCompare(b, 'th'));
  const teachingGradeSuggestions = useMemo(
    () =>
      dedupeTeacherGrades([
        ...ALL_GRADE_LEVELS.map((g) => g.value),
        ...presets.gradeLevels,
        ...students.map((s) => s.gradeLevel),
      ]),
    [presets.gradeLevels, students]
  );

  const filteredTeachers = teachers.filter((t) => {
    const q = searchTerm.toLowerCase();
    const matchesSearch =
      (t.fullNameTh || '').toLowerCase().includes(q) ||
      (t.fullNameEn || '').toLowerCase().includes(q) ||
      (t.teacherIdNumber || '').toLowerCase().includes(q) ||
      (t.positionTitle || '').toLowerCase().includes(q) ||
      (t.email || '').toLowerCase().includes(q) ||
      (t.major || '').toLowerCase().includes(q) ||
      (t.minor && t.minor.toLowerCase().includes(q)) ||
      (t.department || '').toLowerCase().includes(q) ||
      (t.homeroomClasses || []).some((cls) => (cls || '').toLowerCase().includes(q)) ||
      (t.teachingGrades || []).some((g) => (g || '').toLowerCase().includes(q)) ||
      (t.teachingSubjects || []).some((s) => (s || '').toLowerCase().includes(q)) ||
      (t.otherSkills && t.otherSkills.some((s) => (s || '').toLowerCase().includes(q)));

    const matchesDept = departmentFilter === 'all' || t.department === departmentFilter;
    const matchesPosition = positionFilter === 'all' || (t.positionTitle || '') === positionFilter;
    const teacherHomerooms = (t.homeroomClasses || []).filter((cls) => Boolean(cls?.trim()));
    const matchesHomeroom =
      homeroomFilter === 'all'
        ? true
        : homeroomFilter === '__homeroom_only__'
          ? teacherHomerooms.length > 0
          : homeroomFilter === '__unassigned__'
            ? teacherHomerooms.length === 0
            : teacherHomerooms.some((cls) => isSameTimetableRoom(cls, homeroomFilter));
    return matchesSearch && matchesDept && matchesPosition && matchesHomeroom;
  });

  const handleOpenAdd = () => {
    setTeacherFormStep(1);
    setFormError(null);
    setCustomPositionMode(false);
    setFormData({
      teacherIdNumber: `TCH-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
      fullNameTh: '',
      fullNameEn: '',
      positionTitle: '',
      reportsToTeacherId: '',
      gender: 'male',
      email: '',
      phone: '',
      academicDegree: '',
      major: '',
      minor: '',
      academicStanding: '',
      department: '',
      teacherLicenseNo: '',
      teachingSubjects: [],
      homeroomClasses: [],
      teachingGrades: [],
      isSchoolAdmin: false,
      teachingExperienceYears: undefined,
      otherSkills: [],
      certifications: [],
      paScore: undefined,
      selfDevelopmentPlan: '',
      avatarUrl: '',
    });
    setSubjectInput('');
    setHomeroomInput('');
    setNewSkillInput('');
    setGradeInput('');
    setCertificationInput('');
    setEditingTeacher(null);
    setShowAddModal(true);
  };

  const handleOpenEdit = (teacher: Teacher) => {
    setTeacherFormStep(1);
    setFormError(null);
    const existingPos = (teacher.positionTitle || '').trim();
    setCustomPositionMode(Boolean(existingPos) && !configuredPositionOptions.includes(existingPos));
    setEditingTeacher(teacher);
    setFormData({
      ...teacher,
    });
    setSubjectInput('');
    setHomeroomInput('');
    setNewSkillInput('');
    setGradeInput('');
    setCertificationInput('');
    setShowAddModal(true);
  };

  const handleSaveTeacher = (e: React.FormEvent) => {
    e.preventDefault();
    const experience = formData.teachingExperienceYears;
    if (experience !== undefined && (!Number.isFinite(experience) || experience < 0)) {
      setFormError('ประสบการณ์สอนต้องเป็นจำนวนปีตั้งแต่ 0 ขึ้นไป (เช่น 5 หรือ 0)');
      setTeacherFormStep(1);
      return;
    }
    const resolvedTeacherIdNumber =
      formData.teacherIdNumber?.trim() ||
      editingTeacher?.teacherIdNumber ||
      `TCH-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const resolvedDepartment =
      formData.department?.trim() || departments[0] || 'ฝ่ายบริหารงานทั่วไป';
    const teacherValidation = validateWithSchema(teacherFormSchema, {
      teacherIdNumber: resolvedTeacherIdNumber,
      fullNameTh: formData.fullNameTh || '',
      fullNameEn: formData.fullNameEn || '',
      department: resolvedDepartment,
      email: formData.email || '',
      phone: formData.phone || '',
    });
    if (!teacherValidation.success) {
      setFormError(teacherValidation.firstError || 'ข้อมูลบุคลากรไม่ถูกต้องตามรูปแบบที่กำหนด');
      setTeacherFormStep(teacherValidation.errors.email || teacherValidation.errors.phone ? 2 : 1);
      return;
    }
    const validatedFullNameTh = teacherValidation.data?.fullNameTh ?? (formData.fullNameTh || '').trim();
    const reportsToTeacherId = formData.reportsToTeacherId?.trim() || undefined;
    if (reportsToTeacherId) {
      const managerExists = teachers.some((teacher) => teacher.id === reportsToTeacherId);
      const managerIsSubordinate = editingTeacher
        ? getSubordinateTeacherIds(teachers, editingTeacher.id).has(reportsToTeacherId)
        : false;
      if (
        !managerExists
        || reportsToTeacherId === editingTeacher?.id
        || managerIsSubordinate
      ) {
        setFormError(`เลือกผู้บังคับบัญชาที่มีอยู่ใน${orgTerms.orgUnit}เดียวกัน และไม่เป็นผู้ใต้บังคับบัญชาของบุคลากรคนนี้`);
        setTeacherFormStep(2);
        return;
      }
    }
    setFormError(null);
    const trimmedPosition = formData.positionTitle?.trim() || '';
    if (trimmedPosition && onUpdateStaffPositionOptions && !configuredPositionOptions.includes(trimmedPosition)) {
      void onUpdateStaffPositionOptions([...configuredPositionOptions, trimmedPosition]);
    }

    if (editingTeacher) {
      const updated: Teacher = {
        ...editingTeacher,
        ...formData,
        homeroomClasses: dedupeTeacherHomerooms(formData.homeroomClasses),
        teachingGrades: dedupeTeacherGrades(formData.teachingGrades),
        reportsToTeacherId,
        positionTitle: formData.positionTitle?.trim() || '',
        fullNameTh: validatedFullNameTh,
        fullNameEn: formData.fullNameEn?.trim() || '',
        email: formData.email?.trim() || '',
        phone: formData.phone?.trim() || '',
        academicDegree: formData.academicDegree?.trim() || '',
        major: formData.major?.trim() || '',
        minor: formData.minor?.trim() || undefined,
        academicStanding: formData.academicStanding?.trim() || '',
        department: formData.department?.trim() || '',
        teacherLicenseNo: formData.teacherLicenseNo?.trim() || '',
        teachingExperienceYears: experience,
      };
      const applyUpdate = async () => {
        try {
          await Promise.resolve(onUpdateTeacher(updated));
          if (selectedTeacherForDetail && selectedTeacherForDetail.id === updated.id) {
            setSelectedTeacherForDetail(updated);
          }
          setShowAddModal(false);
          setEditingTeacher(null);
          emitAppToast({ tone: 'success', message: 'บันทึกข้อมูลครู/บุคลากรสำเร็จ' });
        } catch (error) {
          const message = error instanceof Error ? error.message : 'บันทึกข้อมูลครู/บุคลากรไม่สำเร็จ';
          setFormError(message);
          emitAppToast({ tone: 'error', message });
        }
      };
      const duplicateReasons = getTeacherDuplicateReasons(
        [updated],
        teachers,
        [editingTeacher.id]
      );
      if (duplicateReasons.length > 0) {
        setPendingConfirm({
          title: 'พบข้อมูลบุคลากรซ้ำ',
          description: `${duplicateReasons.join(' และ ')} ต้องการบันทึกต่อหรือไม่?`,
          confirmLabel: 'ยืนยันบันทึกต่อ',
          tone: 'primary',
          action: applyUpdate,
        });
        return;
      }
      applyUpdate();
      return;
    } else {
      const newTeacher: Teacher = {
        id: `tch-${Date.now()}`,
        teacherIdNumber: resolvedTeacherIdNumber,
        fullNameTh: validatedFullNameTh,
        fullNameEn: formData.fullNameEn?.trim() || validatedFullNameTh,
        positionTitle: formData.positionTitle?.trim() || '',
        reportsToTeacherId,
        gender: formData.gender || 'male',
        email: formData.email?.trim() || '',
        phone: formData.phone?.trim() || '',
        avatarUrl: formData.avatarUrl || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200',
        academicDegree: formData.academicDegree?.trim() || '',
        major: formData.major?.trim() || '',
        minor: formData.minor?.trim() || '',
        academicStanding: formData.academicStanding?.trim() || 'ครูผู้ช่วย',
        department: formData.department?.trim() || departments[0] || 'ฝ่ายบริหารงานทั่วไป',
        teacherLicenseNo: formData.teacherLicenseNo?.trim() || '',
        teachingSubjects: formData.teachingSubjects || [],
        homeroomClasses: dedupeTeacherHomerooms(formData.homeroomClasses),
        teachingGrades: dedupeTeacherGrades(formData.teachingGrades),
        isSchoolAdmin: Boolean(formData.isSchoolAdmin),
        teachingExperienceYears: experience,
        otherSkills: formData.otherSkills || [],
        certifications: formData.certifications || [],
        paScore: formData.paScore,
        selfDevelopmentPlan: formData.selfDevelopmentPlan?.trim() || undefined,
        paPortfolio: formData.paPortfolio || [],
      };
      const applyAdd = () => {
        onAddTeacher(newTeacher);
        setShowAddModal(false);
        setEditingTeacher(null);
      };
      const duplicateReasons = getTeacherDuplicateReasons([newTeacher], teachers);
      if (duplicateReasons.length > 0) {
        setPendingConfirm({
          title: 'พบข้อมูลบุคลากรซ้ำ',
          description: `${duplicateReasons.join(' และ ')} ต้องการบันทึกต่อหรือไม่?`,
          confirmLabel: 'ยืนยันเพิ่มข้อมูล',
          tone: 'primary',
          action: applyAdd,
        });
        return;
      }
      applyAdd();
      return;
    }
  };

  // Handle Photo selection from camera or upload
  const handlePhotoSelected = (newAvatarUrl: string) => {
    if (photoTarget === 'form') {
      setFormData((prev) => ({ ...prev, avatarUrl: newAvatarUrl }));
    } else if (photoTarget === 'detail' && selectedTeacherForDetail) {
      const updated = {
        ...selectedTeacherForDetail,
        avatarUrl: newAvatarUrl,
      };
      setSelectedTeacherForDetail(updated);
      onUpdateTeacher(updated);
    }
  };

  // Handle Adding PA Portfolio item to selected teacher
  const handleAddPaItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTeacherForDetail || !paTitle.trim()) return;

    const newPaWork: TeacherPortfolioWork = {
      id: `pa-${Date.now()}`,
      title: paTitle.trim(),
      category: paCategory,
      paAspect: paAspect,
      academicYear: paYear,
      description: paDescription.trim(),
      evidenceType: paEvidenceType,
      fileUrl: paFileUrl.trim() || undefined,
      verifiedStatus: 'approved',
      dateSubmitted: new Date().toISOString().split('T')[0],
      targetStanding: selectedTeacherForDetail.academicStanding,
    };

    const updatedPortfolio = [
      ...(selectedTeacherForDetail.paPortfolio || []),
      newPaWork,
    ];

    const updatedTeacher: Teacher = {
      ...selectedTeacherForDetail,
      paPortfolio: updatedPortfolio,
      paScore: Math.min(100, Math.round(((selectedTeacherForDetail.paScore ?? 0) + 2) * 10) / 10),
    };

    setSelectedTeacherForDetail(updatedTeacher);
    onUpdateTeacher(updatedTeacher);

    // Reset PA form
    setPaTitle('');
    setPaDescription('');
    setPaFileUrl('');
    setShowAddPaModal(false);
  };

  const handleExportCSV = () => {
    const headers = isSchoolOrg
      ? ['รหัสครู', 'ชื่อ-สกุล (ไทย)', 'Name (English)', 'ตำแหน่ง', 'กลุ่มสาระ', 'วิทยฐานะ', 'วุฒิการศึกษา', 'วิชาเอก', 'วิชาโท', 'ประสบการณ์ (ปี)', 'ความสามารถพิเศษ', 'วิชาที่สอน', 'เบอร์โทร', 'อีเมล', 'สิทธิ์แอดมิน']
      : ['รหัสพนักงาน', 'ชื่อ-สกุล (ไทย)', 'Name (English)', 'ตำแหน่ง', orgTerms.group, 'ระดับ / ประเภท', 'วุฒิการศึกษา', 'ความเชี่ยวชาญหลัก', 'ความเชี่ยวชาญรอง', 'ประสบการณ์ (ปี)', 'ความสามารถพิเศษ', 'หน้าที่/หลักสูตรที่ดูแล', 'เบอร์โทร', 'อีเมล', 'สิทธิ์ผู้ดูแลระบบ'];
    const rows = filteredTeachers.map((t) => [
      `"${t.teacherIdNumber}"`,
      `"${t.fullNameTh}"`,
      `"${t.fullNameEn}"`,
      `"${t.positionTitle || ''}"`,
      `"${t.department}"`,
      `"${t.academicStanding}"`,
      `"${t.academicDegree}"`,
      `"${t.major}"`,
      `"${t.minor || '-'}"`,
      `"${t.teachingExperienceYears || '-'}"`,
      `"${(t.otherSkills || []).join('; ')}"`,
      `"${t.teachingSubjects.join(', ')}"`,
      `"${t.phone}"`,
      `"${t.email}"`,
      t.isSchoolAdmin ? '"ใช่"' : '"ไม่ใช่"',
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `EduVerse_Teachers_Full_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const canManage = currentRole === 'admin' || currentRole === 'super_admin';
  const canPurgeSampleTeachers = canManage
    && Boolean(onPurgeSampleTeachers)
    && teachers.some(t => t.id.startsWith('tch-0') || t.id.startsWith('tch-demo') || t.id.startsWith('tch-mock'));

  const refreshTeacherAccounts = React.useCallback(async () => {
    if (!canManage || !schoolId || schoolId === 'default-school') return;
    setAccountsLoading(true);
    try {
      const list = await listSchoolStaffParentAccounts(schoolId);
      setTeacherAccounts(list.filter((item) => item.role === 'teacher'));
    } finally {
      setAccountsLoading(false);
    }
  }, [canManage, schoolId]);

  React.useEffect(() => {
    void refreshTeacherAccounts();
  }, [refreshTeacherAccounts]);

  const handleCopyInviteText = async (value: string, field: 'link' | 'message' | 'sql') => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedInviteField(field);
      window.setTimeout(() => {
        setCopiedInviteField((prev) => (prev === field ? null : prev));
      }, 2200);
    } catch {
      // Clipboard blocked in restricted context
    }
  };

  const handleOpenTeacherInviteModal = (teacher: Teacher) => {
    setInviteModalTeacher(teacher);
    setInviteEmailInput(teacher.email?.trim() || '');
    setInviteFeedback(null);
    setInviteResult(null);
    setInviteNeedsBackendSql(null);
    setResendingSystemEmail(false);
    setCopiedInviteField(null);
  };

  const handleApproveTeacherAccount = async (userId: string) => {
    if (!schoolId || schoolId === 'default-school') return;
    setApprovingAccountId(userId);
    try {
      await approveStaffParentAccountInSupabase(schoolId, userId);
      setInviteFeedback({
        type: 'success',
        message: isSchoolOrg
          ? 'อนุมัติเปิดใช้งานบัญชีครูเรียบร้อยแล้ว คุณครูสามารถเข้าสู่ระบบได้ทันที'
          : `อนุมัติเปิดใช้งานบัญชี${orgLeaderShort}เรียบร้อยแล้ว สามารถเข้าสู่ระบบได้ทันที`,
      });
      await refreshTeacherAccounts();
    } catch (error) {
      setInviteFeedback({
        type: 'error',
        message: error instanceof Error ? error.message : `ไม่สามารถอนุมัติบัญชี${orgLeaderShort}ได้`,
      });
    } finally {
      setApprovingAccountId(null);
    }
  };

  const submitTeacherInvite = async () => {
    if (!inviteModalTeacher) return;
    const targetEmail = inviteEmailInput.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(targetEmail)) {
      setInviteFeedback({ type: 'error', message: 'กรุณากรอกอีเมลที่ถูกต้องสำหรับส่งคำเชิญ' });
      return;
    }

    setInviteSubmitting(true);
    setInviteFeedback(null);
    setInviteResult(null);
    setInviteNeedsBackendSql(null);
    try {
      if (schoolId && schoolId !== 'default-school') {
        await saveTeachersToDb(schoolId, [inviteModalTeacher]).catch((err) => {
          console.warn('[TeachersView] Pre-invite teacher save failed:', err);
        });
      }
      const result = await inviteTeacherOrParentAccount({
        schoolId,
        inviteRole: 'teacher',
        email: targetEmail,
        fullNameTh: inviteModalTeacher.fullNameTh,
        fullNameEn: inviteModalTeacher.fullNameEn,
        teacherId: inviteModalTeacher.id,
      });

      if (result.deliveryMethod === 'email_edge_function' || result.deliveryMethod === 'email_server') {
        setInviteFeedback({
          type: 'success',
          message: `ส่งอีเมลคำเชิญเข้าสู่ระบบไปยัง ${targetEmail} เรียบร้อยแล้ว`,
        });
        setInviteModalTeacher(null);
      } else {
        setInviteResult(result);
        setInviteFeedback({
          type: 'success',
          message: `สร้างลิงก์เชิญสำหรับ ${inviteModalTeacher.fullNameTh} (${targetEmail}) เรียบร้อยแล้ว`,
        });
      }
      await refreshTeacherAccounts();
    } catch (error) {
      if (
        error instanceof InviteBackendSetupError ||
        (error as { code?: string })?.code === 'INVITE_BACKEND_MISSING'
      ) {
        setInviteNeedsBackendSql({
          message: error instanceof Error ? error.message : 'ยังไม่ได้ติดตั้งฟังก์ชันคำเชิญใน Supabase',
          detail: error instanceof InviteBackendSetupError ? error.technicalDetail : undefined,
        });
      } else {
        setInviteFeedback({
          type: 'error',
          message: error instanceof Error ? error.message : `ไม่สามารถส่งคำเชิญบัญชี${orgLeaderShort}ได้`,
        });
      }
    } finally {
      setInviteSubmitting(false);
    }
  };

  const handleSubmitTeacherInvite = async (event: React.FormEvent) => {
    event.preventDefault();
    await submitTeacherInvite();
  };

  return (
    <div className={`${getModuleTone('teachers')} h-full flex flex-col min-h-0 overflow-hidden space-y-4`}>
      {/* Compact Header and Controls */}
      <PageHeader
        compact
        icon={<FutureNavIcon tab="teachers" size={20} active />}
        kicker={`01 · ${isSchoolOrg ? (lang === 'th' ? 'ทะเบียน & ตารางเรียน' : 'Directory & Schedule') : (lang === 'th' ? 'ทำเนียบบุคลากร & โครงสร้าง' : 'Directory & Structure')}`}
        title={
          <>
            {orgTerms.leaderPlural}
            <span className="ml-2 text-xs font-normal text-[var(--color-text-muted)] tabular-nums">
              · {filteredTeachers.length} {lang === 'th' ? 'คน' : 'staff'}
            </span>
          </>
        }
        actions={
          <div data-guide-id="teachers-tools" className="flex flex-wrap items-center gap-2">
            <div data-guide-id="teachers-tabs" role="group" aria-label="มุมมองข้อมูลบุคลากร" className="seg-tab-group">
              <button
                type="button"
                aria-pressed={staffPage === 'directory'}
                data-active={staffPage === 'directory'}
                onClick={() => setStaffPage('directory')}
                className="seg-tab-btn"
              >
                <span>ทำเนียบบุคลากร</span>
              </button>
              <button
                type="button"
                aria-pressed={staffPage === 'organization'}
                data-active={staffPage === 'organization'}
                onClick={() => setStaffPage('organization')}
                className="seg-tab-btn"
              >
                <Building2 className="h-3.5 w-3.5" />
                <span>ผังองค์กร</span>
              </button>
              <button
                type="button"
                aria-pressed={staffPage === 'hr_compliance'}
                data-active={staffPage === 'hr_compliance'}
                onClick={() => setStaffPage('hr_compliance')}
                className="seg-tab-btn"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>ทะเบียน HR &amp; วันลา</span>
              </button>
              <button
                type="button"
                aria-pressed={staffPage === 'duty_roster'}
                data-active={staffPage === 'duty_roster'}
                onClick={() => setStaffPage('duty_roster')}
                className="seg-tab-btn"
              >
                <Calendar className="h-3.5 w-3.5" />
                <span>{isSchoolOrg ? 'ตารางเวรครู' : 'ตารางเวร & กะงาน'}</span>
              </button>
            </div>
            <ModuleTourTrigger moduleId="teachers" lang={lang} />
            {canManage && (
              <button
                type="button"
                onClick={handleOpenAdd}
                className="btn-action-primary h-9 px-3"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{isSchoolOrg ? (lang === 'th' ? 'เพิ่มครู' : 'Add Teacher') : (lang === 'th' ? `เพิ่ม${orgLeaderShort}` : `Add ${orgLeaderShort}`)}</span>
              </button>
            )}
            <TableActionMenu
              size="md"
              ariaLabel={lang === 'th' ? 'เครื่องมือจัดการบุคลากร' : 'Manage staff tools'}
              menuWidth={240}
              items={[
                ...(onOpenImportExport
                  ? [
                      {
                        id: 'import_export_excel',
                        label: lang === 'th' ? 'นำเข้า/ส่งออก Excel' : 'Import / Export Excel',
                        icon: <FileSpreadsheet className="h-3.5 w-3.5" />,
                        variant: 'success' as const,
                        onClick: () => onOpenImportExport(),
                      },
                    ]
                  : []),
                {
                  id: 'export_csv',
                  label: lang === 'th' ? 'ดาวน์โหลด CSV' : 'Export CSV',
                  icon: <Download className="h-3.5 w-3.5" />,
                  variant: 'success',
                  onClick: () => handleExportCSV(),
                },
                ...(canManage
                  ? [
                      {
                        id: 'teacher_accounts',
                        label:
                          lang === 'th'
                            ? `บัญชีเข้าสู่ระบบ${orgLeaderShort} (${teacherAccounts.length})`
                            : `Staff accounts (${teacherAccounts.length})`,
                        icon: <Mail className="h-3.5 w-3.5" />,
                        variant: 'primary' as const,
                        dividerBefore: true,
                        onClick: () => {
                          setShowAccountsPanel((prev) => !prev);
                          void refreshTeacherAccounts();
                        },
                      },
                      {
                        id: 'staff_positions',
                        label:
                          lang === 'th'
                            ? `ตั้งค่าตำแหน่งบุคลากร (${configuredPositionOptions.length})`
                            : `Staff positions (${configuredPositionOptions.length})`,
                        icon: <Briefcase className="h-3.5 w-3.5" />,
                        onClick: () => setShowPositionConfigPanel((prev) => !prev),
                      },
                      {
                        id: 'staff_meta',
                        label: isSchoolOrg
                          ? (lang === 'th' ? 'จัดการฝ่าย/วิทยฐานะ' : 'Departments & standings')
                          : (lang === 'th' ? `จัดการ${orgTerms.group}/ระดับตำแหน่ง` : 'Departments & levels'),
                        icon: <Tag className="h-3.5 w-3.5" />,
                        onClick: () => setShowStaffMetaModal(true),
                      },
                    ]
                  : []),
                ...(canPurgeSampleTeachers && onPurgeSampleTeachers
                  ? [
                      {
                        id: 'purge_sample_teachers',
                        label: lang === 'th' ? 'ล้างข้อมูลตัวอย่าง' : 'Remove sample data',
                        icon: <Trash2 className="h-3.5 w-3.5" />,
                        variant: 'danger' as const,
                        dividerBefore: true,
                        onClick: () => onPurgeSampleTeachers(),
                      },
                    ]
                  : []),
              ]}
            />
          </div>
        }
      />

      {staffPage === 'organization' ? (
        <div className="flex min-h-0 flex-1" role="region" aria-label="ผังองค์กรบุคลากร">
          <StaffOrganizationView
            teachers={teachers}
            canManage={canManage}
            onEditTeacher={canManage ? (teacher) => {
              setStaffPage('directory');
              handleOpenEdit(teacher);
            } : undefined}
          />
        </div>
      ) : staffPage === 'hr_compliance' || staffPage === 'duty_roster' ? (
        <div className="flex-1 min-h-0 overflow-y-auto pr-1">
          <TeacherHrAndDutyPanel
            mode={staffPage}
            schoolId={schoolId}
            teachers={teachers}
            leaveRequests={leaveRequests}
            canManage={canManage}
            lang={lang}
            onUpdateTeacher={onUpdateTeacher}
            onOpenFullHrPayroll={onOpenFullHrPayroll}
          />
        </div>
      ) : (
      <>
      {canManage && showPositionConfigPanel && (
        <StaffPositionConfigPanel
          positions={configuredPositionOptions}
          teachers={teachers}
          lang={lang}
          onSavePositions={(next) => onUpdateStaffPositionOptions?.(next)}
          onRenamePositionAcrossTeachers={handleRenamePositionAcrossTeachers}
          onClose={() => setShowPositionConfigPanel(false)}
        />
      )}

      {inviteFeedback && !inviteModalTeacher && (
        <div
          role={inviteFeedback.type === 'error' ? 'alert' : 'status'}
          className={`shrink-0 rounded-xl border px-3.5 py-2 text-xs font-medium flex items-center justify-between gap-2 ${
            inviteFeedback.type === 'error'
              ? 'border-rose-300 dark:border-rose-700 bg-rose-50 dark:bg-rose-950/60 text-rose-900 dark:text-rose-200'
              : 'border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-200'
          }`}
        >
          <span>{inviteFeedback.message}</span>
          <button
            type="button"
            onClick={() => setInviteFeedback(null)}
            aria-label="ปิดการแจ้งเตือน"
            className="opacity-75 hover:opacity-100 cursor-pointer inline-flex items-center justify-center p-0.5"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {canManage && showAccountsPanel && (
        <div className="shrink-0 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-4 space-y-3 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-bold text-[var(--color-text-title)]">
                บัญชี{orgLeaderShort}ที่ได้รับคำเชิญ / เปิดใช้งานแล้ว ({teacherAccounts.length} บัญชี)
              </h3>
              <p className="text-[11px] text-[var(--color-text-muted)]">
                กดปุ่มซองจดหมายบนการ์ดหรือตารางรายชื่อ เพื่อส่งอีเมลเชิญให้{orgLeaderShort}ตั้งรหัสผ่านเข้าสู่ระบบ
              </p>
            </div>
            <button
              type="button"
              onClick={() => void refreshTeacherAccounts()}
              disabled={accountsLoading}
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--color-text-title)] hover:bg-[var(--color-primary-light)] cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3 h-3 ${accountsLoading ? 'animate-spin' : ''}`} />
              <span>รีเฟรช</span>
            </button>
          </div>
          {teacherAccounts.length === 0 ? (
            <p className="text-xs text-[var(--color-text-muted)] py-2">
              ยังไม่มีบัญชี{orgLeaderShort}ที่เชื่อมกับ{orgTerms.orgUnit}นี้
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-44 overflow-y-auto pr-1">
              {teacherAccounts.map((acc) => (
                <div
                  key={acc.id}
                  className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-[var(--color-text-title)] truncate">{acc.full_name_th || acc.full_name_en}</p>
                    <p className="text-[11px] font-mono text-[var(--color-text-muted)] truncate">{acc.email || '—'}</p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <StatusBadge
                      size="xs"
                      status={acc.status === 'active' ? 'complete' : acc.status === 'pending' ? 'pending' : 'delayed'}
                      label={acc.status === 'active' ? 'ใช้งานได้' : acc.status === 'pending' ? 'รออนุมัติ' : acc.status}
                    />
                    {acc.status === 'pending' && (
                      <TableActionMenu
                        ariaLabel={`จัดการบัญชี ${acc.full_name_th || acc.full_name_en}`}
                        items={[
                          {
                            id: 'approve_teacher_account',
                            label: approvingAccountId === acc.id ? 'กำลังอนุมัติ...' : 'อนุมัติใช้งานบัญชี',
                            icon: <UserCheck className="w-3.5 h-3.5" />,
                            variant: 'success',
                            disabled: approvingAccountId === acc.id,
                            onClick: () => void handleApproveTeacherAccount(acc.id),
                          },
                        ]}
                      />
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="shrink-0 app-filter-bar flex flex-col lg:flex-row lg:items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0">
          <div className="relative flex-1 min-w-44">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)] pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={isSchoolOrg
                ? (lang === 'th' ? 'ค้นหาชื่อ รหัส ตำแหน่ง ห้องประจำชั้น หรือวิชาที่สอน...' : 'Search by name, ID, position, homeroom, or subject...')
                : (lang === 'th' ? `ค้นหาชื่อ รหัส ตำแหน่ง ${orgTerms.groupSub} หรือ${orgTerms.course}...` : 'Search by name, ID, position, team, or specialty...')}
              className="h-9 w-full pl-8 pr-3 text-xs rounded-lg bg-[var(--color-card)] border border-[var(--color-border)] text-[var(--color-text-title)] focus:outline-none focus:border-[var(--tone)]"
            />
          </div>

          <select
            aria-label={isSchoolOrg ? (lang === 'th' ? 'กรองตามห้องประจำชั้น' : 'Filter by homeroom class') : (lang === 'th' ? `กรองตาม${orgTerms.groupSub}` : 'Filter by unit')}
            value={homeroomFilter}
            onChange={(e) => setHomeroomFilter(e.target.value)}
            className="h-9 w-full sm:w-44 px-2.5 text-xs font-medium rounded-lg bg-[var(--color-card)] border border-[var(--color-border)] text-[var(--color-text-title)] focus:outline-none focus:border-[var(--tone)]"
          >
            <option value="all">{isSchoolOrg ? (lang === 'th' ? 'ทุกห้องประจำชั้น' : 'All Homeroom Classes') : (lang === 'th' ? `ทุก${orgTerms.groupSub}` : 'All Units')}</option>
            <option value="__homeroom_only__">{isSchoolOrg ? (lang === 'th' ? 'เฉพาะครูประจำชั้น' : 'Homeroom Teachers Only') : (lang === 'th' ? `เฉพาะ${orgTerms.homeroomLeader}` : 'Team Leads Only')}</option>
            <option value="__unassigned__">{isSchoolOrg ? (lang === 'th' ? 'ยังไม่ระบุห้องประจำชั้น' : 'No Homeroom Assigned') : (lang === 'th' ? `ยังไม่ระบุ${orgTerms.groupSub}` : 'Unassigned')}</option>
            {homeroomClassOptions.map((room) => (
              <option key={room} value={room}>
                {isSchoolOrg ? (lang === 'th' ? `ประจำชั้น ${room}` : `Homeroom ${room}`) : (lang === 'th' ? `${orgTerms.groupSub} ${room}` : room)}
              </option>
            ))}
          </select>

          <select
            aria-label={lang === 'th' ? 'กรองตามตำแหน่งบุคลากร' : 'Filter by staff position'}
            value={positionFilter}
            onChange={(e) => setPositionFilter(e.target.value)}
            className="h-9 w-full sm:w-44 px-2.5 text-xs font-medium rounded-lg bg-[var(--color-card)] border border-[var(--color-border)] text-[var(--color-text-title)] focus:outline-none focus:border-[var(--tone)]"
          >
            <option value="all">{lang === 'th' ? 'ทุกตำแหน่งบุคลากร' : 'All Staff Positions'}</option>
            {resolvedPositionOptions.map((pos) => (
              <option key={pos} value={pos}>{pos}</option>
            ))}
          </select>

          <select
            aria-label={isSchoolOrg ? (lang === 'th' ? 'กรองตามกลุ่มสาระหรือฝ่ายงาน' : 'Filter by department') : (lang === 'th' ? `กรองตาม${orgTerms.group}` : 'Filter by department')}
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
            className="h-9 w-full sm:w-48 px-2.5 text-xs font-medium rounded-lg bg-[var(--color-card)] border border-[var(--color-border)] text-[var(--color-text-title)] focus:outline-none focus:border-[var(--tone)]"
          >
            <option value="all">{isSchoolOrg ? (lang === 'th' ? 'ทุกกลุ่มสาระ/ฝ่ายงาน' : 'All Departments') : (lang === 'th' ? `ทุก${orgTerms.group}` : 'All Departments')}</option>
            {departments.map((dept) => (
              <option key={dept} value={dept}>
                {dept.replace('กลุ่มสาระการเรียนรู้', '')}
              </option>
            ))}
          </select>

          {(searchTerm.trim() !== '' || positionFilter !== 'all' || departmentFilter !== 'all' || homeroomFilter !== 'all') && (
            <button
              type="button"
              onClick={() => {
                setSearchTerm('');
                setPositionFilter('all');
                setDepartmentFilter('all');
                setHomeroomFilter('all');
              }}
              className="h-9 px-2.5 rounded-lg text-xs font-semibold text-rose-600 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer whitespace-nowrap"
            >
              {lang === 'th' ? 'ล้าง' : 'Clear'}
            </button>
          )}
        </div>

        <div className="seg-tab-group shrink-0 self-end lg:self-center">
          <button
            type="button"
            data-active={viewMode === 'cards'}
            onClick={() => setViewMode('cards')}
            className="seg-tab-btn"
          >
            การ์ดโปรไฟล์
          </button>
          <button
            type="button"
            data-active={viewMode === 'table'}
            onClick={() => setViewMode('table')}
            className="seg-tab-btn"
          >
            ตารางรายชื่อ
          </button>
        </div>
      </div>

      {/* Teachers Scrollable Container */}
      <div className="flex-1 min-h-0 overflow-y-auto pr-1">
        {/* Teachers Cards View */}
        {viewMode === 'cards' ? (
        <div>
          <PagedList
            items={filteredTeachers}
            pageSize={6}
            emptyState={(
              <EmptyState
                icon={UserCheck}
                title={
                  teachers.length === 0
                    ? (lang === 'th' ? 'ยังไม่มีข้อมูลบุคลากร' : 'No staff records yet')
                    : (lang === 'th' ? 'ไม่พบรายชื่อที่ตรงกับการค้นหา' : 'No staff match your search')
                }
                description={
                  teachers.length > 0
                    ? (lang === 'th' ? 'ลองเปลี่ยนคำค้นหาหรือตัวกรองกลุ่มสาระ' : 'Try a different search or department filter.')
                    : (lang === 'th' ? 'เพิ่มข้อมูลครูและบุคลากรเพื่อเชื่อมตารางสอนและสิทธิ์ใช้งานระบบ' : 'Add faculty records to link timetables and access.')
                }
              />
            )}
            renderItem={(teacher) => (
            <div
              key={teacher.id}
              className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-2xl p-4 shadow-sm hover:shadow-md transition-all flex flex-col justify-between group"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="relative">
                      <img
                        src={teacher.avatarUrl}
                        alt={teacher.fullNameTh}
                        className="w-13 h-13 rounded-2xl object-cover border-2 border-[var(--color-primary)]/40 shadow-sm"
                      />
                      {teacher.isSchoolAdmin && (
                        <span className="absolute -bottom-1 -right-1 p-0.5 bg-amber-400 text-slate-950 rounded-full shadow" title="School Admin">
                          <ShieldCheck className="w-3.5 h-3.5" />
                        </span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-semibold text-sm text-[var(--color-text-title)] tracking-tight truncate">
                        {teacher.fullNameTh}
                      </h3>
                      {teacher.fullNameEn.trim() && (
                        <p className="text-[11px] text-[var(--color-text-muted)] truncate">{teacher.fullNameEn}</p>
                      )}
                      {(teacher.positionTitle || teacher.academicStanding.trim()) && (
                        <p className="mt-0.5 text-xs font-medium text-[var(--color-primary-text)] truncate">
                          {[teacher.positionTitle, teacher.academicStanding.trim()].filter(Boolean).join(' · ')}
                        </p>
                      )}
                    </div>
                  </div>

                  {canManage && (
                    <TableActionMenu
                      ariaLabel={`จัดการข้อมูล ${teacher.fullNameTh}`}
                      items={[
                        {
                          id: 'detail',
                          label: 'ดูรายละเอียด & แฟ้ม ว.PA',
                          icon: <FileText className="w-3.5 h-3.5" />,
                          variant: 'primary',
                          onClick: () => {
                            setSelectedTeacherForDetail(teacher);
                            setDetailTab('profile');
                          },
                        },
                        {
                          id: 'edit',
                          label: 'แก้ไขข้อมูลครู',
                          icon: <Edit3 className="w-3.5 h-3.5" />,
                          onClick: () => handleOpenEdit(teacher),
                        },
                        {
                          id: 'invite',
                          label: 'เชิญครูเข้าสู่ระบบทางอีเมล',
                          icon: <Send className="w-3.5 h-3.5" />,
                          variant: 'success',
                          onClick: () => handleOpenTeacherInviteModal(teacher),
                        },
                        {
                          id: 'delete',
                          label: 'ลบข้อมูลครู',
                          icon: <Trash2 className="w-3.5 h-3.5" />,
                          variant: 'danger',
                          dividerBefore: true,
                          onClick: () => {
                            setPendingConfirm({
                              title: 'ยืนยันลบข้อมูลครู/บุคลากร',
                              description: `คุณต้องการลบข้อมูลอาจารย์ "${teacher.fullNameTh}" ออกจากระบบหรือไม่?`,
                              confirmLabel: 'ยืนยันลบข้อมูล',
                              tone: 'danger',
                              action: () => onDeleteTeacher(teacher.id),
                            });
                          },
                        },
                      ]}
                    />
                  )}
                </div>

                <div className="mt-3 space-y-2 text-xs">
                  {teacher.department.trim() && (
                    <div className="flex items-center gap-1.5 text-[var(--color-text-body)]">
                      <Building2 className="w-3.5 h-3.5 text-[var(--color-text-muted)] shrink-0" />
                      <span className="truncate">{teacher.department.replace('กลุ่มสาระการเรียนรู้', '').trim()}</span>
                    </div>
                  )}

                  <div className="flex items-start gap-1.5">
                    <Users className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
                    {(teacher.homeroomClasses || []).filter((c) => Boolean(c?.trim())).length > 0 ? (
                      <div className="flex flex-wrap items-center gap-1 min-w-0">
                        <span className="text-[11px] font-semibold text-[var(--color-text-muted)]">ประจำชั้น:</span>
                        {(teacher.homeroomClasses || [])
                          .filter((c) => Boolean(c?.trim()))
                          .map((room, idx) => (
                            <span
                              key={`${room}-${idx}`}
                              className="inline-flex items-center rounded-md border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 px-1.5 py-0.5 text-[11px] font-bold text-emerald-800 dark:text-emerald-200"
                            >
                              {room}
                            </span>
                          ))}
                      </div>
                    ) : (
                      <span className="text-[11px] text-[var(--color-text-muted)]">ประจำชั้น: ยังไม่ได้ระบุ</span>
                    )}
                  </div>

                  {isSchoolOrg && (teacher.teachingGrades || []).filter((g) => Boolean(g?.trim())).length > 0 && (
                    <div className="flex items-start gap-1.5">
                      <GraduationCap className="w-3.5 h-3.5 text-[var(--color-primary-text)] shrink-0 mt-0.5" />
                      <div className="flex flex-wrap items-center gap-1 min-w-0">
                        <span className="text-[11px] font-semibold text-[var(--color-text-muted)]">สอนชั้น:</span>
                        {(teacher.teachingGrades || [])
                          .filter((g) => Boolean(g?.trim()))
                          .slice(0, 3)
                          .map((grade, idx) => (
                            <span
                              key={`${grade}-${idx}`}
                              className="inline-flex items-center rounded-md border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--color-text-body)]"
                            >
                              {grade}
                            </span>
                          ))}
                        {(teacher.teachingGrades || []).filter((g) => Boolean(g?.trim())).length > 3 && (
                          <span className="text-[10px] font-semibold text-[var(--color-text-muted)]">
                            +{(teacher.teachingGrades || []).filter((g) => Boolean(g?.trim())).length - 3}
                          </span>
                        )}
                      </div>
                    </div>
                  )}

                  {(teacher.major.trim() || teacher.minor?.trim() || typeof teacher.teachingExperienceYears === 'number') && (
                    <div className="p-2 rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)] space-y-1">
                      {teacher.major.trim() && (
                        <div className="flex justify-between items-center text-[11px]">
                          <span className="text-[var(--color-text-muted)]">วิชาเอก:</span>
                          <span className="font-bold text-[var(--color-text-title)] truncate max-w-[170px]">{teacher.major.trim()}</span>
                        </div>
                      )}
                      {teacher.minor?.trim() && (
                      <div className="flex justify-between items-center text-[11px]">
                        <span className="text-[var(--color-text-muted)]">วิชาโท:</span>
                        <span className="font-semibold text-[var(--color-primary-text)] truncate max-w-[170px]">{teacher.minor.trim()}</span>
                      </div>
                      )}
                      {typeof teacher.teachingExperienceYears === 'number' && (
                        <div className="flex justify-between items-center text-[11px]">
                          <span className="text-[var(--color-text-muted)]">ประสบการณ์:</span>
                          <span className="font-mono text-[var(--color-text-body)]">
                            {teacher.teachingExperienceYears} ปี
                          </span>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Other skills summary */}
                  {teacher.otherSkills && teacher.otherSkills.length > 0 && (
                    <p className="text-[11px] text-[var(--color-text-muted)] truncate pt-0.5">
                      ความถนัด: {teacher.otherSkills.slice(0, 3).join(' · ')}
                      {teacher.otherSkills.length > 3 ? ` (+${teacher.otherSkills.length - 3})` : ''}
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-3 pt-2.5 border-t border-[var(--color-border)] flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-[11px] text-[var(--color-text-muted)]">
                  <FileCheck2 className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                  <span>{isSchoolOrg ? 'ผลงาน PA:' : 'ผลงาน KPI:'} <strong className="text-[var(--color-text-title)]">{teacher.paPortfolio?.length || 0}</strong> ชิ้น</span>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedTeacherForDetail(teacher);
                    setDetailTab('profile');
                  }}
                  className="px-3 py-1.5 rounded-xl bg-[var(--color-primary-light)] hover:bg-[var(--color-primary)] hover:text-white text-[var(--color-primary-text)] border border-[var(--color-border)] text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                >
                  <span>{isSchoolOrg ? 'ดูแฟ้มประวัติ & ว.PA' : 'ดูแฟ้มประวัติ & KPI'}</span>
                </button>
              </div>
            </div>
          )} />
        </div>
      ) : (
        /* Table View */
        <div className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-3xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto overflow-y-auto">
            <table className="table-comfortable w-full text-left text-xs">
              <thead className="bg-[var(--color-card-subtle)] text-[var(--color-text-title)] border-b border-[var(--color-border)] font-bold uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3">{isSchoolOrg ? 'ครูผู้สอน' : orgLeaderShort}</th>
                  <th className="px-4 py-3">{isSchoolOrg ? 'ครูประจำชั้น / ที่ปรึกษา' : `${orgTerms.groupSub}ที่ดูแล`}</th>
                  <th className="px-4 py-3">{isSchoolOrg ? 'กลุ่มสาระ / ฝ่ายงาน' : orgTerms.group}</th>
                  <th className="px-4 py-3">{isSchoolOrg ? 'วิชาเอก / โท' : 'ความเชี่ยวชาญ'}</th>
                  <th className="px-4 py-3">ตำแหน่ง</th>
                  <th className="px-4 py-3">{isSchoolOrg ? 'วิทยฐานะ (ว.PA)' : 'ระดับ / สัญญาจ้าง'}</th>
                  <th className="px-4 py-3">ประสบการณ์</th>
                  <th className="px-4 py-3 text-right w-16">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)]">
                <PaginatedTableRows items={filteredTeachers} colSpan={8} renderRow={(teacher) => (
                  <tr key={teacher.id} className="hover:bg-[var(--color-card-subtle)] transition">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={teacher.avatarUrl}
                          alt={teacher.fullNameTh}
                          className="w-9 h-9 rounded-xl object-cover border border-[var(--color-border)]"
                        />
                        <div>
                          <p className="font-bold text-[var(--color-text-title)]">{teacher.fullNameTh}</p>
                          <p className="text-[11px] text-[var(--color-text-muted)] font-mono">{teacher.teacherIdNumber}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {(teacher.homeroomClasses || []).filter((c) => Boolean(c?.trim())).length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {(teacher.homeroomClasses || [])
                            .filter((c) => Boolean(c?.trim()))
                            .map((room, idx) => (
                              <span
                                key={`${room}-${idx}`}
                                className="inline-flex items-center rounded-md border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 text-[11px] font-bold text-emerald-800 dark:text-emerald-200"
                              >
                                {room}
                              </span>
                            ))}
                        </div>
                      ) : (
                        <span className="text-[var(--color-text-muted)]">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-[var(--color-text-body)]">
                      {teacher.department.replace('กลุ่มสาระการเรียนรู้', '')}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-[var(--color-text-title)]">{teacher.major}</div>
                      {teacher.minor && <div className="text-[10px] text-[var(--color-primary-text)] font-medium">โท: {teacher.minor}</div>}
                    </td>
                    <td className="px-4 py-3 text-[var(--color-text-body)]">{teacher.positionTitle || '—'}</td>
                    <td className="px-4 py-3 text-xs font-medium text-[var(--color-primary-text)]">
                      {teacher.academicStanding || '—'}
                    </td>
                    <td className="px-4 py-3 font-mono text-[var(--color-text-body)]">
                      {teacher.teachingExperienceYears === undefined ? 'ไม่ระบุ' : `${teacher.teachingExperienceYears} ปี`}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {(() => {
                        const actionItems: TableActionItem[] = [
                          {
                            id: 'detail',
                            label: isSchoolOrg ? 'ดูรายละเอียด & แฟ้ม ว.PA' : 'ดูรายละเอียด & แฟ้ม KPI',
                            icon: <FileText className="w-3.5 h-3.5" />,
                            variant: 'primary',
                            onClick: () => {
                              setSelectedTeacherForDetail(teacher);
                              setDetailTab('profile');
                            },
                          },
                          ...(canManage
                            ? [
                                {
                                  id: 'edit',
                                  label: isSchoolOrg ? 'แก้ไขข้อมูลครู' : `แก้ไขข้อมูล${orgLeaderShort}`,
                                  icon: <Edit3 className="w-3.5 h-3.5" />,
                                  onClick: () => handleOpenEdit(teacher),
                                },
                                {
                                  id: 'invite',
                                  label: 'ส่งคำเชิญเข้าสู่ระบบทางอีเมล',
                                  icon: <Send className="w-3.5 h-3.5" />,
                                  variant: 'success' as const,
                                  onClick: () => handleOpenTeacherInviteModal(teacher),
                                },
                                {
                                  id: 'delete',
                                  label: isSchoolOrg ? 'ลบข้อมูลครู' : `ลบข้อมูล${orgLeaderShort}`,
                                  icon: <Trash2 className="w-3.5 h-3.5" />,
                                  variant: 'danger' as const,
                                  dividerBefore: true,
                                  onClick: () => {
                                    setPendingConfirm({
                                      title: isSchoolOrg ? 'ยืนยันลบข้อมูลครู/บุคลากร' : 'ยืนยันลบข้อมูลบุคลากร',
                                      description: `คุณต้องการลบข้อมูล "${teacher.fullNameTh}" ออกจากระบบหรือไม่?`,
                                      confirmLabel: 'ยืนยันลบข้อมูล',
                                      tone: 'danger',
                                      action: () => onDeleteTeacher(teacher.id),
                                    });
                                  },
                                },
                              ]
                            : []),
                        ];
                        return (
                          <TableActionMenu
                            items={actionItems}
                            ariaLabel={`จัดการข้อมูล ${teacher.fullNameTh}`}
                          />
                        );
                      })()}
                    </td>
                  </tr>
                )} />
              </tbody>
            </table>
          </div>
        </div>
      )}
      </div>

      {/* ======================================================== */}
      {/* 1. TEACHER DETAIL & PA PORTFOLIO & TEACHING ANALYTICS MODAL */}
      {/* ======================================================== */}
      <BaseModal
        isOpen={Boolean(selectedTeacherForDetail)}
        onClose={() => setSelectedTeacherForDetail(null)}
        hideHeader
        maxWidthClass="max-w-4xl"
        heightClass="max-h-[92vh]"
        zIndexClass="z-50"
        surfaceClassName="rounded-3xl"
        bodyClassName="flex-1 min-h-0 flex flex-col overflow-hidden p-0"
      >
        {selectedTeacherForDetail && (
          <>
            
            {/* Modal Header */}
            <div className="px-6 py-4 bg-[var(--color-primary)] text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3.5">
                <div 
                  onClick={() => {
                    setPhotoTarget('detail');
                    setShowPhotoModal(true);
                  }}
                  className="relative group cursor-pointer"
                  title="แตะเพื่อถ่ายรูป หรืออัปโหลดรูปภาพใหม่"
                >
                  <img
                    src={selectedTeacherForDetail.avatarUrl}
                    alt={selectedTeacherForDetail.fullNameTh}
                    className="w-13 h-13 rounded-2xl object-cover border-2 border-blue-400 shadow-md group-hover:ring-2 group-hover:ring-blue-300 transition"
                  />
                  <span className="absolute -bottom-1 -right-1 p-1 bg-[var(--color-primary)] group-hover:opacity-90 rounded-full text-white shadow transition">
                    <Camera className="w-3 h-3" />
                  </span>
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-semibold text-base sm:text-lg tracking-tight text-white">
                      {selectedTeacherForDetail.fullNameTh}
                    </h2>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-200 border border-blue-400/40 uppercase font-bold">
                      {selectedTeacherForDetail.academicStanding}
                    </span>
                  </div>
                  <p className="text-xs text-slate-200 font-mono mt-0.5">
                    {selectedTeacherForDetail.teacherIdNumber} • {selectedTeacherForDetail.email}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {canManage && (
                  <button
                    type="button"
                    onClick={() => {
                      handleOpenEdit(selectedTeacherForDetail);
                    }}
                    className="px-3 py-1.5 rounded-xl bg-blue-600/80 hover:opacity-90 text-white text-xs font-bold border border-blue-400/40 transition flex items-center gap-1.5 cursor-pointer shadow-sm"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>แก้ไขข้อมูล</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedTeacherForDetail(null)}
                  className="p-2 rounded-xl text-slate-200 hover:text-white hover:bg-white/10 transition cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Tab Navigation */}
            <div className="flex border-b border-[var(--color-border)] bg-[var(--color-card-subtle)] px-6 pt-3 gap-2 text-xs font-bold">
              <button
                type="button"
                onClick={() => setDetailTab('profile')}
                className={`pb-2.5 px-3 border-b-2 transition flex items-center gap-1.5 cursor-pointer ${
                  detailTab === 'profile'
                    ? 'border-[var(--color-primary)] text-[var(--color-primary-text)]'
                    : 'border-transparent text-[var(--color-text-muted)] hover:text-[var(--color-text-title)]'
                }`}
              >
                <GraduationCap className="w-4 h-4" />
                <span>{isSchoolOrg ? 'ประวัติ & คุณวุฒิครู' : 'ประวัติ & คุณวุฒิ'}</span>
              </button>

              <button
                type="button"
                onClick={() => setDetailTab('pa_portfolio')}
                className={`pb-2.5 px-3 border-b-2 transition flex items-center gap-1.5 cursor-pointer ${
                  detailTab === 'pa_portfolio'
                    ? 'border-[var(--color-primary)] text-[var(--color-primary-text)]'
                    : 'border-transparent text-[var(--color-text-muted)] hover:text-[var(--color-text-title)]'
                }`}
              >
                <FileCheck2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                <span>{isSchoolOrg ? 'แฟ้มผลงานเพิ่มวิทยฐานะ (ว.PA)' : 'แฟ้มผลงาน & KPI ประจำปี'}</span>
                <span className="px-1.5 py-0.5 rounded text-[10px] bg-emerald-100 dark:bg-emerald-950 text-emerald-900 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-700">
                  {selectedTeacherForDetail.paPortfolio?.length || 0}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setDetailTab('teaching_analytics')}
                className={`pb-2.5 px-3 border-b-2 transition flex items-center gap-1.5 cursor-pointer ${
                  detailTab === 'teaching_analytics'
                    ? 'border-[var(--color-primary)] text-[var(--color-primary-text)]'
                    : 'border-transparent text-[var(--color-text-muted)] hover:text-[var(--color-text-title)]'
                }`}
              >
                <BrainCircuit className="w-4 h-4 text-[var(--color-primary-text)]" />
                <span>{isSchoolOrg ? 'วิเคราะห์การสอน & ID Plan' : 'วิเคราะห์สมรรถนะ & ID Plan'}</span>
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-6">
              {/* TAB 1: PROFILE & QUALIFICATIONS */}
              {detailTab === 'profile' && (
                <div className="space-y-6 text-xs">
                  {/* Quick Highlight Cards */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="p-3.5 rounded-2xl bg-[var(--color-primary-light)] border border-[var(--color-border)]">
                      <span className="text-[10px] text-[var(--color-primary-text)] font-bold uppercase block">{isSchoolOrg ? 'วิชาเอก (Major)' : 'สาขา / ความเชี่ยวชาญหลัก'}</span>
                      <p className="font-semibold text-[var(--color-text-title)] mt-1 leading-snug">{selectedTeacherForDetail.major}</p>
                    </div>

                    <div className="p-3.5 rounded-2xl bg-[var(--color-primary-light)] border border-[var(--color-border)]">
                      <span className="text-[10px] text-[var(--color-primary-text)] font-bold uppercase block">{isSchoolOrg ? 'วิชาโท (Minor)' : 'ความเชี่ยวชาญเสริม'}</span>
                      <p className="font-semibold text-[var(--color-text-title)] mt-1 leading-snug">{selectedTeacherForDetail.minor || 'ไม่ระบุ'}</p>
                    </div>

                    <div className="p-3.5 rounded-2xl bg-amber-100 dark:bg-amber-950 border border-amber-300 dark:border-amber-800">
                      <span className="text-[10px] text-amber-900 dark:text-amber-200 font-bold uppercase block">{isSchoolOrg ? 'ประสบการณ์สอน' : 'อายุงาน / ประสบการณ์'}</span>
                      <p className="font-semibold text-[var(--color-text-title)] mt-1 leading-snug">
                        {selectedTeacherForDetail.teachingExperienceYears === undefined
                          ? 'ไม่ระบุ'
                          : `${selectedTeacherForDetail.teachingExperienceYears} ปี`}
                      </p>
                    </div>

                    <div className="p-3.5 rounded-2xl bg-emerald-100 dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-800">
                      <span className="text-[10px] text-emerald-900 dark:text-emerald-200 font-bold uppercase block">{isSchoolOrg ? 'คะแนนประเมิน PA' : 'คะแนนประเมิน KPI'}</span>
                      <p className="font-semibold text-[var(--color-text-title)] mt-1 leading-snug">
                        {selectedTeacherForDetail.paScore === undefined ? 'ไม่ระบุ' : `${selectedTeacherForDetail.paScore}/100`}
                      </p>
                    </div>
                  </div>

                  {/* General Qualifications Grid */}
                  <div className="p-4 rounded-2xl bg-[var(--color-card-subtle)] border border-[var(--color-border)] space-y-3">
                    <h4 className="font-bold text-[var(--color-text-title)] border-b border-[var(--color-border)] pb-2">
                      คุณวุฒิการศึกษาและการรับรองวิชาชีพ
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <span className="text-[var(--color-text-muted)] block">วุฒิการศึกษาสูงสุด:</span>
                        <span className="font-semibold text-[var(--color-text-title)]">{selectedTeacherForDetail.academicDegree}</span>
                      </div>
                      <div>
                        <span className="text-[var(--color-text-muted)] block">{isSchoolOrg ? 'เลขที่ใบอนุญาตประกอบวิชาชีพครู:' : 'เลขที่ใบอนุญาต / ใบรับรองวิชาชีพ:'}</span>
                        <div className="flex flex-wrap items-center gap-2 mt-0.5">
                          <span className="font-mono text-[var(--color-text-title)]">{selectedTeacherForDetail.teacherLicenseNo || '-'}</span>
                          {(() => {
                            const lic = analyzeTeacherLicenseExpiry(selectedTeacherForDetail.teacherLicenseExpiry);
                            return (
                              <StatusBadge
                                status={
                                  lic.status === 'valid'
                                    ? 'success'
                                    : lic.status === 'expiring_soon'
                                      ? 'warning'
                                      : lic.status === 'expired'
                                        ? 'danger'
                                        : 'neutral'
                                }
                                label={lic.labelTh}
                              />
                            );
                          })()}
                        </div>
                      </div>
                      <div>
                        <span className="text-[var(--color-text-muted)] block">{isSchoolOrg ? 'กลุ่มสาระ / ฝ่ายงาน:' : `${orgTerms.group}:`}</span>
                        <span className="font-semibold text-[var(--color-text-title)]">{selectedTeacherForDetail.department}</span>
                      </div>
                      <div>
                        <span className="text-[var(--color-text-muted)] block">เบอร์โทรศัพท์และอีเมล:</span>
                        <span className="font-mono text-[var(--color-text-title)]">{selectedTeacherForDetail.phone} • {selectedTeacherForDetail.email}</span>
                      </div>
                    </div>
                  </div>

                  {/* Other Skills & Talents */}
                  <div className="space-y-2">
                    <h4 className="font-bold text-[var(--color-text-title)] flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                      <span>ความสามารถพิเศษและทักษะอื่นๆ (Other Competencies &amp; Talents)</span>
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {selectedTeacherForDetail.otherSkills && selectedTeacherForDetail.otherSkills.length > 0 ? (
                        <PagedList items={selectedTeacherForDetail.otherSkills} pageSize={4} renderItem={(skill, idx) => (
                          <span
                            key={idx}
                            className="px-3 py-1.5 rounded-xl bg-amber-100 dark:bg-amber-950 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-700 font-semibold"
                          >
                            ⭐ {skill}
                          </span>
                        )} />
                      ) : (
                        <p className="text-[var(--color-text-muted)]">ยังไม่มีการบันทึกทักษะเพิ่มเติม</p>
                      )}
                    </div>
                  </div>

                  {/* Teaching Subjects & Homerooms */}
                  <div className="space-y-3">
                    <h4 className="font-bold text-[var(--color-text-title)] flex items-center gap-1.5">
                      <BookOpen className="w-4 h-4 text-[var(--color-primary-text)]" />
                      <span>{isSchoolOrg ? 'ภาระงานสอนและห้องที่ปรึกษา (Teaching Load)' : `ภาระงานรับผิดชอบและ${orgTerms.groupSub}`}</span>
                    </h4>
                    <div className="p-3 rounded-2xl bg-[var(--color-card-subtle)] border border-[var(--color-border)] space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-[var(--color-text-title)] flex items-center gap-1.5">
                          <Users className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                          <span>{isSchoolOrg ? 'ห้องประจำชั้น / ห้องที่ปรึกษา' : `${orgTerms.groupSub}ที่รับผิดชอบ`}</span>
                        </span>
                        {canManage && (
                          <button
                            type="button"
                            onClick={() => {
                              handleOpenEdit(selectedTeacherForDetail);
                              setTeacherFormStep(2);
                            }}
                            className="text-[11px] font-semibold text-[var(--color-primary-text)] hover:underline cursor-pointer"
                          >
                            {isSchoolOrg ? 'แก้ไขห้องประจำชั้น' : `แก้ไข${orgTerms.groupSub}`}
                          </button>
                        )}
                      </div>
                      {(selectedTeacherForDetail.homeroomClasses || []).filter((c) => Boolean(c?.trim())).length > 0 ? (
                        <div className="flex flex-wrap gap-1.5">
                          {(selectedTeacherForDetail.homeroomClasses || [])
                            .filter((c) => Boolean(c?.trim()))
                            .map((room, idx) => (
                              <span
                                key={`${room}-${idx}`}
                                className="px-2.5 py-1 rounded-lg bg-emerald-100 dark:bg-emerald-950 text-emerald-900 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-700 font-bold text-xs"
                              >
                                {room}
                              </span>
                            ))}
                        </div>
                      ) : (
                        <p className="text-[var(--color-text-muted)]">ยังไม่ได้กำหนดห้องประจำชั้น</p>
                      )}
                      {(selectedTeacherForDetail.teachingGrades || []).filter((g) => Boolean(g?.trim())).length > 0 && (
                        <div className="pt-2 border-t border-[var(--color-border)] flex flex-wrap items-center gap-1.5">
                          <span className="text-[11px] font-semibold text-[var(--color-text-muted)]">ระดับชั้นที่สอน:</span>
                          {(selectedTeacherForDetail.teachingGrades || [])
                            .filter((g) => Boolean(g?.trim()))
                            .map((grade, idx) => (
                              <span
                                key={`${grade}-${idx}`}
                                className="px-2 py-0.5 rounded-md bg-[var(--color-card)] border border-[var(--color-border)] text-[11px] font-semibold text-[var(--color-text-title)]"
                              >
                                {grade}
                              </span>
                            ))}
                        </div>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {selectedTeacherForDetail.teachingSubjects.length > 0 ? (
                        <PagedList items={selectedTeacherForDetail.teachingSubjects} pageSize={4} renderItem={(sub, idx) => (
                          <span
                            key={idx}
                            className="px-3 py-1.5 rounded-xl bg-[var(--color-primary-light)] text-[var(--color-primary-text)] border border-[var(--color-border)] font-semibold"
                          >
                            📖 {sub}
                          </span>
                        )} />
                      ) : (
                        <p className="text-[var(--color-text-muted)]">ยังไม่ได้ระบุรายวิชาที่สอน</p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: PA PORTFOLIO & EVIDENCE (ว.PA ก.ค.ศ.) */}
              {detailTab === 'pa_portfolio' && (
                <div className="space-y-6 text-xs">
                  {/* PA Header Card */}
                  <div className="p-4 rounded-2xl bg-[var(--color-primary)] border border-emerald-500/40 text-white flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <FileCheck2 className="w-5 h-5 text-emerald-400" />
                        <h4 className="font-semibold text-sm text-emerald-300">
                          {isSchoolOrg ? 'แฟ้มสะสมผลงานข้อตกลงในการพัฒนางาน (ว.PA / PA Agreement)' : 'แฟ้มสะสมผลงาน & ตัวชี้วัดผลการปฏิบัติงาน (KPI Portfolio)'}
                        </h4>
                      </div>
                      <p className="text-slate-200 mt-1">
                        {isSchoolOrg
                          ? <>รองรับเกณฑ์ ก.ค.ศ. ว9/2564 สำหรับการประเมินเพื่อขอมีหรือเลื่อนวิทยฐานะ: <strong>{selectedTeacherForDetail.academicStanding}</strong></>
                          : <>ระดับตำแหน่ง / สถานะปัจจุบัน: <strong>{selectedTeacherForDetail.academicStanding || selectedTeacherForDetail.positionTitle || '—'}</strong></>}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowAddPaModal(true)}
                      className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-bold flex items-center gap-1.5 shadow-md shrink-0 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>{isSchoolOrg ? 'เพิ่มผลงาน ว.PA' : 'เพิ่มผลงาน KPI'}</span>
                    </button>
                  </div>

                  {/* PA Works List */}
                  {selectedTeacherForDetail.paPortfolio && selectedTeacherForDetail.paPortfolio.length > 0 ? (
                    <div className="space-y-3">
                      <PagedList items={selectedTeacherForDetail.paPortfolio} pageSize={2} renderItem={(item) => (
                        <div
                          key={item.id}
                          className="p-4 rounded-2xl bg-[var(--color-card-subtle)] border border-[var(--color-border)] shadow-sm space-y-2 hover:border-emerald-600 transition"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-700 text-[10px] font-bold">
                                  {item.paAspect}
                                </span>
                                <span className="text-[var(--color-text-muted)] font-mono text-[11px]">
                                  ปีการศึกษา {item.academicYear}
                                </span>
                              </div>
                              <h5 className="font-bold text-[var(--color-text-title)] mt-1 text-sm">
                                {item.title}
                              </h5>
                            </div>

                            <StatusBadge status="complete" size="xs" label="รับรองแล้ว" title="รับรองผลงานแล้ว" />
                          </div>

                          <p className="text-[var(--color-text-body)] text-xs">
                            {item.description}
                          </p>

                          <div className="flex items-center justify-between pt-2 border-t border-[var(--color-border)] text-[11px] text-[var(--color-text-muted)]">
                            <span>หมวด: {item.category === 'pa_agreement' ? 'ข้อตกลง PA' : item.category === 'classroom_research' ? 'วิจัยในชั้นเรียน' : item.category === 'lesson_plan' ? 'แผนการสอน Active Learning' : item.category === 'teaching_media' ? 'สื่อนวัตกรรมดิจิทัล' : 'ผลงานรางวัล'}</span>
                            <span className="font-mono">วันที่ส่ง: {item.dateSubmitted}</span>
                          </div>
                        </div>
                      )} />
                    </div>
                  ) : (
                    <EmptyState
                      icon={FileText}
                      title={isSchoolOrg ? 'ยังไม่มีการบันทึกผลงาน PA สำหรับอาจารย์ท่านนี้' : `ยังไม่มีการบันทึกผลงาน KPI สำหรับ${orgLeaderShort}ท่านนี้`}
                      description={isSchoolOrg ? 'กดปุ่ม "เพิ่มผลงาน ว.PA" เพื่อบันทึกงานวิจัย สื่อนวัตกรรม หรือแผนการสอน' : 'กดปุ่ม "เพิ่มผลงาน KPI" เพื่อบันทึกโครงการ รางวัล หรือผลลัพธ์งานสำคัญ'}
                      action={{
                        label: isSchoolOrg ? 'เพิ่มผลงาน ว.PA' : 'เพิ่มผลงาน KPI',
                        onClick: () => setShowAddPaModal(true),
                        icon: Plus,
                      }}
                    />
                  )}
                </div>
              )}

              {/* TAB 3: TEACHING ANALYTICS & AI INSIGHTS */}
              {detailTab === 'teaching_analytics' && (
                <div className="space-y-6 text-xs">
                  {/* Analysis Banner */}
                  <div className="p-4 rounded-2xl bg-[var(--color-primary)] border border-indigo-500/40 text-white space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <BrainCircuit className="w-5 h-5 text-indigo-300" />
                        <h4 className="font-semibold text-sm text-indigo-200">
                          {isSchoolOrg ? 'การวิเคราะห์ศักยภาพและการจัดการเรียนรู้เชิงลึก (Teaching Analytics)' : 'การวิเคราะห์ศักยภาพและสมรรถนะเชิงลึก (Competency Analytics)'}
                        </h4>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-800 text-emerald-100 border border-emerald-500/50 text-[10px] font-bold">
                        Alignment Score: 96%
                      </span>
                    </div>
                    <p className="text-slate-200">
                      {isSchoolOrg
                        ? `ระบบประมวลผลความสอดคล้องของวิชาเอก (${selectedTeacherForDetail.major}) และวิชาโท (${selectedTeacherForDetail.minor || 'ทั่วไป'}) ร่วมกับทักษะพิเศษ เพื่อวิเคราะห์ประสิทธิภาพการสอนตามหลักสูตร`
                        : `ระบบประมวลผลความสอดคล้องของความเชี่ยวชาญ (${selectedTeacherForDetail.major || 'ทั่วไป'}) ร่วมกับทักษะเฉพาะทาง เพื่อวิเคราะห์ความเหมาะสมกับตำแหน่งงาน`}
                    </p>
                  </div>

                  {/* 3 Analytics Cards */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* 1. Alignment */}
                    <div className="p-4 rounded-2xl bg-[var(--color-card-subtle)] border border-[var(--color-border)] shadow-sm space-y-2">
                      <div className="flex items-center gap-2 text-[var(--color-primary-text)] font-bold">
                        <Target className="w-4 h-4" />
                        <h5>{isSchoolOrg ? 'ความตรงของสายวิชาที่สอน' : 'ความตรงของสายงานที่รับผิดชอบ'}</h5>
                      </div>
                      <p className="text-[var(--color-text-body)]">
                        {isSchoolOrg
                          ? <>วิชาที่รับผิดชอบสอนตรงตาม <strong className="text-[var(--color-text-title)]">วิชาเอก 100%</strong> ช่วยให้นักเรียนได้รับเนื้อหาที่ลึกซึ้งและถูกต้องตามหลักสูตร</>
                          : <>หน้าที่ความรับผิดชอบตรงตาม <strong className="text-[var(--color-text-title)]">สายงานหลัก</strong> ช่วยยกระดับประสิทธิภาพและคุณภาพผลลัพธ์ของ{orgTerms.orgUnit}</>}
                      </p>
                    </div>

                    {/* 2. Skills Synergy */}
                    <div className="p-4 rounded-2xl bg-[var(--color-card-subtle)] border border-[var(--color-border)] shadow-sm space-y-2">
                      <div className="flex items-center gap-2 text-amber-700 dark:text-amber-300 font-bold">
                        <Sparkles className="w-4 h-4" />
                        <h5>การประยุกต์ทักษะพิเศษ</h5>
                      </div>
                      <p className="text-[var(--color-text-body)]">
                        นำความสามารถด้าน <strong className="text-[var(--color-text-title)]">{selectedTeacherForDetail.otherSkills?.slice(0, 2).join(', ') || 'Active Learning'}</strong> มาบูรณาการในวิชาหลัก ส่งผลให้ผู้เรียนมีส่วนร่วมสูง
                      </p>
                    </div>

                    {/* 3. Next Rank Readiness */}
                    <div className="p-4 rounded-2xl bg-[var(--color-card-subtle)] border border-[var(--color-border)] shadow-sm space-y-2">
                      <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 font-bold">
                        <TrendingUp className="w-4 h-4" />
                        <h5>ความพร้อมเลื่อนวิทยฐานะ</h5>
                      </div>
                      <p className="text-[var(--color-text-body)]">
                        มีเอกสารผลงานและคะแนน PA สะสมพร้อมสำหรับการขอรับการประเมินในระดับถัดไป คิดเป็น <strong className="text-[var(--color-text-title)]">92%</strong>
                      </p>
                    </div>
                  </div>

                  {/* ID Plan Guidance */}
                  <div className="p-4 rounded-2xl bg-[var(--color-card-subtle)] border border-[var(--color-border)] space-y-2">
                    <h5 className="font-bold text-[var(--color-text-title)] flex items-center gap-2">
                      <BarChart3 className="w-4 h-4 text-[var(--color-primary-text)]" />
                      <span>แผนพัฒนาตนเองรายบุคคล (Individual Development Plan: ID Plan)</span>
                    </h5>
                    <p className="text-[var(--color-text-body)]">
                      {selectedTeacherForDetail.selfDevelopmentPlan || 'ยังไม่ได้ระบุแผนพัฒนาตนเอง'}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-3.5 bg-[var(--color-card-subtle)] border-t border-[var(--color-border)] flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  setPhotoTarget('detail');
                  setShowPhotoModal(true);
                }}
                className="px-3.5 py-2 rounded-xl bg-[var(--color-card)] hover:bg-[var(--color-primary-light)] border border-[var(--color-border)] text-[var(--color-text-title)] text-xs font-bold flex items-center gap-1.5 cursor-pointer transition"
              >
                <Camera className="w-4 h-4 text-[var(--color-primary-text)]" />
                <span>{isSchoolOrg ? 'ถ่ายรูป/เปลี่ยนรูปโปรไฟล์ครู' : 'ถ่ายรูป/เปลี่ยนรูปโปรไฟล์'}</span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedTeacherForDetail(null)}
                className="px-5 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white text-xs font-bold transition cursor-pointer"
              >
                ปิดหน้าต่าง
              </button>
            </div>
          </>
        )}
      </BaseModal>

      {/* ======================================================== */}
      {/* 2. ADD / EDIT TEACHER MODAL (With Major, Minor, Skills, Photo) */}
      {/* ======================================================== */}
      <BaseModal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        title={editingTeacher ? 'แก้ไขข้อมูลบุคลากร' : 'เพิ่มบุคลากร'}
        subtitle="เริ่มจากข้อมูลพื้นฐาน ส่วนข้อมูลการสอนและวิชาชีพเป็นข้อมูลเพิ่มเติม"
        icon={<UserCheck className="w-4 h-4 text-[var(--color-primary-text)]" />}
        maxWidthClass="max-w-2xl"
        heightClass="max-h-[92vh]"
        zIndexClass="z-50"
        surfaceClassName="rounded-3xl"
        bodyClassName="flex-1 min-h-0 overflow-y-auto p-5 sm:p-6"
      >
        <form onSubmit={handleSaveTeacher} className="space-y-4 text-xs">
              {formError && (
                <p role="alert" className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                  {formError}
                </p>
              )}
              {/* Interactive Tabs for smooth editing */}
              <div className="flex items-center gap-2 border-b border-[var(--color-border)] pb-3">
                <button
                  type="button"
                  onClick={() => setTeacherFormStep(1)}
                  className={`flex-1 py-2 px-3 rounded-xl font-bold text-xs transition cursor-pointer flex items-center justify-center gap-1.5 ${
                    teacherFormStep === 1
                      ? 'bg-[var(--color-primary)] text-white shadow-sm'
                      : 'bg-[var(--color-card-subtle)] text-[var(--color-text-body)] hover:bg-[var(--color-primary-light)] border border-[var(--color-border)]'
                  }`}
                >
                  <UserCheck className="w-3.5 h-3.5" />
                  <span>1. ข้อมูลพื้นฐาน</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTeacherFormStep(2)}
                  className={`flex-1 py-2 px-3 rounded-xl font-bold text-xs transition cursor-pointer flex items-center justify-center gap-1.5 ${
                    teacherFormStep === 2
                      ? 'bg-[var(--color-primary)] text-white shadow-sm'
                      : 'bg-[var(--color-card-subtle)] text-[var(--color-text-body)] hover:bg-[var(--color-primary-light)] border border-[var(--color-border)]'
                  }`}
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>{isSchoolOrg ? '2. งานสอนและวิชาชีพ' : '2. ตำแหน่ง ความเชี่ยวชาญ & KPI'}</span>
                </button>
              </div>
              <div className="rounded-lg bg-[var(--color-card-subtle)] px-3 py-2 text-[11px] text-[var(--color-text-muted)]">
                ขั้นตอน {teacherFormStep} จาก 2
                {teacherFormStep === 1
                  ? ' · กรอกชื่อและข้อมูลติดต่อเพื่อเริ่มทะเบียนบุคลากร'
                  : ' · ข้อมูลส่วนนี้กรอกเท่าที่มี ไม่จำเป็นต้องกรอกทุกช่อง'}
              </div>

              {teacherFormStep === 1 && (
                <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-[var(--color-text-title)] font-bold">{isSchoolOrg ? 'รหัสครู/บุคลากร *' : 'รหัสพนักงาน/บุคลากร *'}</label>
                    <span className="text-[10px] text-[var(--color-text-muted)]">แก้ไขได้</span>
                  </div>
                  <input
                    type="text"
                    required
                    value={formData.teacherIdNumber || ''}
                    onChange={(e) => setFormData({ ...formData, teacherIdNumber: e.target.value })}
                    placeholder="เช่น TCH-2024-0012"
                    className="w-full px-3 py-2 text-xs rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)] text-[var(--color-text-title)]"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label htmlFor="teacher-position-select" className="block text-[var(--color-text-title)] font-bold">
                      ตำแหน่งบุคลากร
                    </label>
                    {canManage && (
                      <button
                        type="button"
                        onClick={() => setShowPositionConfigModal(true)}
                        className="text-[10px] text-[var(--color-primary-text)] hover:underline font-semibold cursor-pointer"
                      >
                        {lang === 'th' ? 'จัดการตัวเลือก' : 'Configure'}
                      </button>
                    )}
                  </div>
                  <select
                    id="teacher-position-select"
                    value={
                      customPositionMode
                        ? '__custom__'
                        : configuredPositionOptions.includes(formData.positionTitle || '')
                          ? formData.positionTitle || ''
                          : formData.positionTitle
                            ? '__custom__'
                            : ''
                    }
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val === '__custom__') {
                        setCustomPositionMode(true);
                        setFormData({ ...formData, positionTitle: '' });
                      } else {
                        setCustomPositionMode(false);
                        setFormData({ ...formData, positionTitle: val });
                      }
                    }}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)] text-[var(--color-text-title)] font-semibold"
                  >
                    <option value="">{lang === 'th' ? '-- เลือกตำแหน่งบุคลากร --' : '-- Select Staff Position --'}</option>
                    {configuredPositionOptions.map((position) => (
                      <option key={position} value={position}>
                        {position}
                      </option>
                    ))}
                    <option value="__custom__">{lang === 'th' ? '+ ระบุตำแหน่งอื่นเพิ่มเติม...' : '+ Add custom position...'}</option>
                  </select>
                  {customPositionMode && (
                    <input
                      type="text"
                      value={formData.positionTitle || ''}
                      onChange={(e) => setFormData({ ...formData, positionTitle: e.target.value })}
                      placeholder="พิมพ์ชื่อตำแหน่ง เช่น บรรณารักษ์, แม่บ้าน"
                      className="mt-1.5 w-full px-3 py-1.5 text-xs rounded-lg bg-[var(--color-card)] border border-[var(--color-primary)] text-[var(--color-text-title)]"
                    />
                  )}
                </div>
                <div>
                  <label className="block text-[var(--color-text-title)] font-bold mb-1">เพศ</label>
                  <select
                    value={formData.gender || 'other'}
                    onChange={(e) => setFormData({ ...formData, gender: e.target.value as Teacher['gender'] })}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)] text-[var(--color-text-title)]"
                  >
                    <option value="male">ชาย</option>
                    <option value="female">หญิง</option>
                    <option value="other">ไม่ระบุ/อื่นๆ</option>
                  </select>
                </div>
              </div>
              {/* Photo Upload / Capture preview */}
              <div className="flex items-center gap-4 p-3.5 bg-[var(--color-card-subtle)] rounded-2xl border border-[var(--color-border)]">
                <img
                  src={formData.avatarUrl || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200'}
                  alt="Teacher Avatar"
                  className="w-14 h-14 rounded-2xl object-cover border-2 border-[var(--color-primary)] shadow-sm"
                />
                <div className="flex-1 space-y-1">
                  <span className="font-bold text-[var(--color-text-title)] block">{isSchoolOrg ? 'รูปถ่ายอาจารย์ผู้สอน' : `รูปถ่าย${orgLeaderShort}`}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setPhotoTarget('form');
                      setShowPhotoModal(true);
                    }}
                    className="px-3 py-1.5 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-sm"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>ถ่ายรูปจากกล้อง / อัปโหลดไฟล์</span>
                  </button>
                </div>
              </div>

              {/* Name Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-[var(--color-text-title)] font-bold">
                      ชื่อ-สกุล (ภาษาไทย) *
                    </label>
                    <span className="text-[10px] text-rose-700 font-semibold">จำเป็น</span>
                  </div>
                  <input
                    type="text"
                    required
                    value={formData.fullNameTh || ''}
                    onChange={(e) => setFormData({ ...formData, fullNameTh: e.target.value })}
                    placeholder={isSchoolOrg ? 'เช่น ดร.ประเสริฐ ถาวร' : 'เช่น คุณสมชาย ใจดี'}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)] text-[var(--color-text-title)] font-medium"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-[var(--color-text-title)] font-bold">
                      Full Name (English)
                    </label>
                    <span className="text-[10px] text-[var(--color-text-muted)]">แก้ไขได้</span>
                  </div>
                  <input
                    type="text"
                    value={formData.fullNameEn || ''}
                    onChange={(e) => setFormData({ ...formData, fullNameEn: e.target.value })}
                    placeholder="e.g. Somchai Jaidee"
                    className="w-full px-3 py-2 text-xs rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)] text-[var(--color-text-title)]"
                  />
                </div>
              </div>

              {/* Contact Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-[var(--color-text-title)] font-bold">อีเมลติดต่อ</label>
                    <span className="text-[10px] text-[var(--color-text-muted)]">แก้ไขได้</span>
                  </div>
                  <input
                    type="email"
                    value={formData.email || ''}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder={isSchoolOrg ? 'teacher@school.ac.th' : 'name@organization.th'}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)] text-[var(--color-text-title)]"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-[var(--color-text-title)] font-bold">เบอร์โทรศัพท์</label>
                    <span className="text-[10px] text-[var(--color-text-muted)]">แก้ไขได้</span>
                  </div>
                  <input
                    type="tel"
                    value={formData.phone || ''}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="08X-XXX-XXXX"
                    className="w-full px-3 py-2 text-xs rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)] text-[var(--color-text-title)]"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-[var(--color-text-title)] font-bold">{isSchoolOrg ? 'ประสบการณ์สอน (ปี)' : 'ประสบการณ์ / อายุงาน (ปี)'}</label>
                    <span className="text-[10px] text-emerald-800 dark:text-emerald-400 font-semibold">แก้ไขได้อิสระ</span>
                  </div>
                  <input
                    type="number"
                    min="0"
                    max="60"
                    step="0.5"
                    value={formData.teachingExperienceYears ?? ''}
                    onChange={(e) => setFormData({
                      ...formData,
                      teachingExperienceYears: e.target.value === '' ? undefined : Number(e.target.value),
                    })}
                    placeholder="ระบุจำนวนปี เช่น 5 หรือ 0 (แก้ไขได้)"
                    className="w-full px-3 py-2 text-xs rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)] text-[var(--color-text-title)] font-semibold"
                  />
                  <span className="text-[10px] text-[var(--color-text-muted)] block mt-0.5">
                    * ไม่บังคับใส่ค่าทิ้งไว้ ระบุหรือแก้ไขได้ตามจริง
                  </span>
                </div>
              </div>
                </div>
              )}

              {teacherFormStep === 2 && (
                <div className="space-y-4">
              <div className="border-b border-[var(--color-border)] pb-2">
                <h4 className="text-sm font-bold text-[var(--color-text-title)]">{isSchoolOrg ? 'ข้อมูลการสอนและวิชาชีพ' : 'ข้อมูลสายงานและความเชี่ยวชาญ'}</h4>
                <p className="mt-0.5 text-[10px] text-[var(--color-text-muted)]">กรอกเฉพาะข้อมูลที่เกี่ยวข้องกับบุคลากรคนนี้</p>
              </div>
              {/* Major & Minor Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-[var(--color-text-title)] font-bold">{isSchoolOrg ? 'วิชาเอก (Major)' : 'สายงาน / ความเชี่ยวชาญหลัก'}</label>
                    <span className="text-[10px] text-[var(--color-text-muted)]">แก้ไขได้</span>
                  </div>
                  <input
                    type="text"
                    value={formData.major || ''}
                    onChange={(e) => setFormData({ ...formData, major: e.target.value })}
                    placeholder={isSchoolOrg ? 'เช่น วิทยาการคำนวณ, คณิตศาสตร์, ภาษาอังกฤษ' : 'เช่น วิศวกรรมซอฟต์แวร์, การเงิน, บริหารทรัพยากรบุคคล'}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)] text-[var(--color-text-title)] font-semibold"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-[var(--color-text-title)] font-bold">{isSchoolOrg ? 'วิชาโท (Minor)' : 'ทักษะเสริม / สายงานรอง'}</label>
                    <span className="text-[10px] text-[var(--color-text-muted)]">แก้ไขได้</span>
                  </div>
                  <input
                    type="text"
                    value={formData.minor || ''}
                    onChange={(e) => setFormData({ ...formData, minor: e.target.value })}
                    placeholder={isSchoolOrg ? 'เช่น ปัญญาประดิษฐ์ประยุกต์ / ภาษาไทย' : 'เช่น วิเคราะห์ข้อมูล / ประสานงานโครงการ'}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)] text-[var(--color-text-title)]"
                  />
                </div>
              </div>

              {/* Academic Standing & Department */}
              <div className="border-b border-[var(--color-border)] pb-2">
                <h4 className="text-xs font-bold text-[var(--color-text-title)]">{isSchoolOrg ? 'วิทยฐานะและหน่วยงาน' : `ระดับตำแหน่งและ${orgTerms.group}`}</h4>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[var(--color-text-title)] font-bold mb-1">
                    {isSchoolOrg ? 'วิทยฐานะ (มาตรฐาน ว.PA)' : 'ระดับ / ขั้นตำแหน่ง'}
                  </label>
                  <input
                    list="teacher-academic-standings"
                    value={formData.academicStanding || ''}
                    onChange={(e) => setFormData({ ...formData, academicStanding: e.target.value })}
                    placeholder={isSchoolOrg ? 'เลือกหรือพิมพ์วิทยฐานะ' : 'เลือกหรือพิมพ์ระดับตำแหน่ง'}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)] text-[var(--color-text-title)] font-semibold"
                  />
                  <datalist id="teacher-academic-standings">
                    {academicStandings.map((std) => (
                      <option key={std} value={std}>
                      </option>
                    ))}
                  </datalist>
                </div>
                <div>
                  <label className="block text-[var(--color-text-title)] font-bold mb-1">{isSchoolOrg ? 'กลุ่มสาระ / ฝ่ายงาน' : orgTerms.group}</label>
                  <input
                    list="teacher-departments"
                    value={formData.department || ''}
                    onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                    placeholder={isSchoolOrg ? 'เลือกหรือพิมพ์กลุ่มสาระ / ฝ่ายงาน' : `เลือกหรือพิมพ์${orgTerms.group}`}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)] text-[var(--color-text-title)]"
                  />
                  <datalist id="teacher-departments">
                    {departments.map((dept) => (
                      <option key={dept} value={dept} />
                    ))}
                  </datalist>
                </div>
              </div>

              <div>
                <label className="block text-[var(--color-text-title)] font-bold mb-1">
                  ผู้บังคับบัญชา / หัวหน้างาน
                </label>
                <select
                  value={formData.reportsToTeacherId || ''}
                  onChange={(e) => setFormData({ ...formData, reportsToTeacherId: e.target.value || undefined })}
                  className="w-full px-3 py-2 text-xs rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)] text-[var(--color-text-title)]"
                >
                  <option value="">ไม่ระบุ / จุดเริ่มต้นของผัง</option>
                  {teachers
                    .filter((teacher) => (
                      teacher.id !== editingTeacher?.id
                      && !unavailableManagerIds.has(teacher.id)
                    ))
                    .sort((a, b) => a.fullNameTh.localeCompare(b.fullNameTh, 'th'))
                    .map((teacher) => (
                      <option key={teacher.id} value={teacher.id}>
                        {[teacher.positionTitle, teacher.fullNameTh].filter(Boolean).join(' · ')}
                      </option>
                    ))}
                </select>
                <p className="mt-1 text-[10px] text-[var(--color-text-muted)]">
                  เลือกจากบุคลากรใน{orgTerms.orgUnit}เดียวกัน ระบบจะป้องกันการกำหนดหัวหน้าให้เป็นผู้ใต้บังคับบัญชาของตนเอง
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[var(--color-text-title)] font-bold mb-1">วุฒิการศึกษาสูงสุด</label>
                  <input
                    type="text"
                    value={formData.academicDegree || ''}
                    onChange={(e) => setFormData({ ...formData, academicDegree: e.target.value })}
                    placeholder="กรอกวุฒิการศึกษา"
                    className="w-full px-3 py-2 text-xs rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)] text-[var(--color-text-title)]"
                  />
                </div>
                <div>
                  <label className="block text-[var(--color-text-title)] font-bold mb-1">เลขที่ใบอนุญาตประกอบวิชาชีพ</label>
                  <input
                    type="text"
                    value={formData.teacherLicenseNo || ''}
                    onChange={(e) => setFormData({ ...formData, teacherLicenseNo: e.target.value })}
                    placeholder="กรอกเลขที่ใบอนุญาต"
                    className="w-full px-3 py-2 text-xs rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)] text-[var(--color-text-title)]"
                  />
                </div>
                <div>
                  <label className="block text-[var(--color-text-title)] font-bold mb-1">วันหมดอายุใบประกอบวิชาชีพ</label>
                  <input
                    type="date"
                    value={formData.teacherLicenseExpiry || ''}
                    onChange={(e) => setFormData({ ...formData, teacherLicenseExpiry: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)] text-[var(--color-text-title)]"
                  />
                </div>
                <div>
                  <label className="block text-[var(--color-text-title)] font-bold mb-1">ประเภทการจ้างบุคลากร</label>
                  <select
                    value={formData.employmentType || 'civil_servant'}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        employmentType: e.target.value as NonNullable<Teacher['employmentType']>,
                      })
                    }
                    className="w-full px-3 py-2 text-xs rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)] text-[var(--color-text-title)]"
                  >
                    {isSchoolOrg ? (
                      <>
                        <option value="civil_servant">ข้าราชการครู</option>
                        <option value="government_employee">พนักงานราชการ</option>
                        <option value="school_employee">ลูกจ้างโรงเรียน</option>
                        <option value="contract">ครูอัตราจ้าง</option>
                      </>
                    ) : resolvedOrgType === 'government' ? (
                      <>
                        <option value="civil_servant">ข้าราชการ / พนักงานท้องถิ่น</option>
                        <option value="government_employee">พนักงานราชการ</option>
                        <option value="school_employee">ลูกจ้างประจำ</option>
                        <option value="contract">พนักงานจ้างตามภารกิจ / จ้างเหมา</option>
                      </>
                    ) : (
                      <>
                        <option value="civil_servant">พนักงานประจำ (Full-time)</option>
                        <option value="government_employee">พนักงานสัญญาจ้าง (Fixed-term)</option>
                        <option value="school_employee">พนักงานพาร์ทไทม์ / กะงาน</option>
                        <option value="contract">ที่ปรึกษา / ฟรีแลนซ์</option>
                      </>
                    )}
                  </select>
                </div>
              </div>

              {/* Other Skills (Requirement 2) */}
              <div className="border-b border-[var(--color-border)] pb-2">
                <h4 className="text-xs font-bold text-[var(--color-text-title)]">{isSchoolOrg ? 'งานสอนและความเชี่ยวชาญ' : 'หน้าที่หลักและความเชี่ยวชาญ'}</h4>
              </div>
              <div>
                <label className="block text-[var(--color-text-title)] font-bold mb-1">
                  ความสามารถพิเศษอื่นๆ (เช่น Python, หุ่นยนต์, ดนตรี, ภาษาอังกฤษ, AI)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newSkillInput}
                    onChange={(e) => setNewSkillInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        if (newSkillInput.trim()) {
                          setFormData({
                            ...formData,
                            otherSkills: [...(formData.otherSkills || []), newSkillInput.trim()],
                          });
                          setNewSkillInput('');
                        }
                      }
                    }}
                    placeholder="พิมพ์ความสามารถแล้วกด Enter หรือ เพิ่ม..."
                    className="flex-1 px-3 py-2 text-xs rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)] text-[var(--color-text-title)]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (newSkillInput.trim()) {
                        setFormData({
                          ...formData,
                          otherSkills: [...(formData.otherSkills || []), newSkillInput.trim()],
                        });
                        setNewSkillInput('');
                      }
                    }}
                    className="px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold cursor-pointer"
                  >
                    เพิ่ม
                  </button>
                </div>
                <div className="flex flex-wrap gap-1 mt-1.5">
                  <PagedList items={formData.otherSkills || []} pageSize={4} renderItem={(skill, idx) => (
                    <span key={idx} className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-amber-100 dark:bg-amber-950 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-700 text-[11px] font-semibold">
                      ⭐ {skill}
                      <button
                        type="button"
                        onClick={() => {
                          setFormData({
                            ...formData,
                            otherSkills: (formData.otherSkills || []).filter((_, i) => i !== idx),
                          });
                        }}
                        className="hover:text-rose-700 dark:hover:text-rose-300 font-bold ml-0.5 cursor-pointer"
                      >
                        ×
                      </button>
                    </span>
                  )} />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[var(--color-text-title)] font-bold mb-1">{isSchoolOrg ? 'ห้องที่ปรึกษา/ห้องประจำชั้น' : `${orgTerms.groupSub} / ทีมที่ดูแล`}</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      list="teacher-homeroom-room-suggestions"
                      value={homeroomInput}
                      onChange={(e) => setHomeroomInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key !== 'Enter') return;
                        e.preventDefault();
                        const normalized = normalizeTeacherHomeroomLabel(homeroomInput);
                        if (!normalized) return;
                        const existing = formData.homeroomClasses || [];
                        if (!existing.some((cls) => isSameTimetableRoom(cls, normalized))) {
                          setFormData({ ...formData, homeroomClasses: [...existing, normalized] });
                        }
                        setHomeroomInput('');
                      }}
                      placeholder={isSchoolOrg ? 'เช่น ป.1/1, ม.4/1 แล้วกดเพิ่ม' : `ระบุ${orgTerms.groupSub}แล้วกดเพิ่ม`}
                      className="min-w-0 flex-1 px-3 py-2 text-xs rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)] text-[var(--color-text-title)]"
                    />
                    <datalist id="teacher-homeroom-room-suggestions">
                      {homeroomClassOptions.map((room) => (
                        <option key={room} value={room} />
                      ))}
                    </datalist>
                    <button
                      type="button"
                      onClick={() => {
                        const normalized = normalizeTeacherHomeroomLabel(homeroomInput);
                        if (!normalized) return;
                        const existing = formData.homeroomClasses || [];
                        if (!existing.some((cls) => isSameTimetableRoom(cls, normalized))) {
                          setFormData({ ...formData, homeroomClasses: [...existing, normalized] });
                        }
                        setHomeroomInput('');
                      }}
                      className="px-3 py-2 rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)] font-semibold cursor-pointer"
                    >
                      เพิ่ม
                    </button>
                  </div>
                  {isSchoolOrg && (
                    <p className="mt-1 text-[10px] text-[var(--color-text-muted)]">
                      ระบุเฉพาะห้องเรียนที่เป็นครูประจำชั้น/ที่ปรึกษา (เช่น ป.1/1, ม.4/1)
                    </p>
                  )}
                  <div className="mt-1 flex flex-wrap gap-1">
                    {(formData.homeroomClasses || []).map((room, idx) => (
                      <span key={`${room}-${idx}`} className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-1 text-emerald-900 dark:text-emerald-200 font-semibold">
                        {room}
                        <button type="button" aria-label={`ลบ ${room}`} onClick={() => setFormData({
                          ...formData,
                          homeroomClasses: (formData.homeroomClasses || []).filter((_, i) => i !== idx),
                        })} className="font-bold text-rose-700 dark:text-rose-300 cursor-pointer">×</button>
                      </span>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-[var(--color-text-title)] font-bold mb-1">{isSchoolOrg ? 'ระดับชั้นที่สอน' : `${orgTerms.group} / สายงานที่รับผิดชอบ`}</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      list="teacher-grade-level-suggestions"
                      value={gradeInput}
                      onChange={(e) => setGradeInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key !== 'Enter') return;
                        e.preventDefault();
                        const trimmed = gradeInput.trim();
                        if (!trimmed) return;
                        const normalized = isSchoolOrg ? (normalizeThaiGradeLevel(trimmed) || trimmed) : trimmed;
                        const existing = formData.teachingGrades || [];
                        if (
                          !existing.some(
                            (g) =>
                              isSameThaiGradeLevel(g, normalized) ||
                              g.toLocaleLowerCase() === normalized.toLocaleLowerCase()
                          )
                        ) {
                          setFormData({ ...formData, teachingGrades: [...existing, normalized] });
                        }
                        setGradeInput('');
                      }}
                      placeholder={isSchoolOrg ? 'เช่น ม.4 หรือ ประถมศึกษาปีที่ 1' : `พิมพ์${orgTerms.group}แล้วกดเพิ่ม`}
                      className="min-w-0 flex-1 px-3 py-2 text-xs rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)] text-[var(--color-text-title)]"
                    />
                    {isSchoolOrg && (
                      <datalist id="teacher-grade-level-suggestions">
                        {teachingGradeSuggestions.map((grade) => (
                          <option key={grade} value={grade} />
                        ))}
                      </datalist>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        const trimmed = gradeInput.trim();
                        if (!trimmed) return;
                        const normalized = isSchoolOrg ? (normalizeThaiGradeLevel(trimmed) || trimmed) : trimmed;
                        const existing = formData.teachingGrades || [];
                        if (
                          !existing.some(
                            (g) =>
                              isSameThaiGradeLevel(g, normalized) ||
                              g.toLocaleLowerCase() === normalized.toLocaleLowerCase()
                          )
                        ) {
                          setFormData({ ...formData, teachingGrades: [...existing, normalized] });
                        }
                        setGradeInput('');
                      }}
                      className="px-3 py-2 rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)] font-semibold cursor-pointer"
                    >
                      เพิ่ม
                    </button>
                  </div>
                  {isSchoolOrg && (
                    <p className="mt-1 text-[10px] text-[var(--color-text-muted)]">
                      ระบุระดับชั้นที่เข้าสอน (คนละส่วนกับห้องประจำชั้นและกลุ่มสาระ)
                    </p>
                  )}
                  <div className="mt-1 flex flex-wrap gap-1">
                    {(formData.teachingGrades || []).map((grade, idx) => (
                      <span key={`${grade}-${idx}`} className="inline-flex items-center gap-1 rounded-lg border border-[var(--color-border)] px-2 py-1">
                        {grade}
                        <button type="button" aria-label={`ลบ ${grade}`} onClick={() => setFormData({
                          ...formData,
                          teachingGrades: (formData.teachingGrades || []).filter((_, i) => i !== idx),
                        })} className="font-bold text-rose-700 cursor-pointer">×</button>
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-[var(--color-text-title)] font-bold mb-1">วุฒิบัตร/ใบรับรอง</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={certificationInput}
                    onChange={(e) => setCertificationInput(e.target.value)}
                    placeholder="พิมพ์ชื่อวุฒิบัตรแล้วกดเพิ่ม"
                    className="min-w-0 flex-1 px-3 py-2 text-xs rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)] text-[var(--color-text-title)]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const value = certificationInput.trim();
                      if (!value) return;
                      setFormData({ ...formData, certifications: [...(formData.certifications || []), value] });
                      setCertificationInput('');
                    }}
                    className="px-3 py-2 rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)] font-semibold cursor-pointer"
                  >
                    เพิ่ม
                  </button>
                </div>
                <div className="mt-1 flex flex-wrap gap-1">
                  {(formData.certifications || []).map((certification, idx) => (
                    <span key={`${certification}-${idx}`} className="inline-flex items-center gap-1 rounded-lg border border-[var(--color-border)] px-2 py-1">
                      {certification}
                      <button type="button" aria-label={`ลบ ${certification}`} onClick={() => setFormData({
                        ...formData,
                        certifications: (formData.certifications || []).filter((_, i) => i !== idx),
                      })} className="font-bold text-rose-700 cursor-pointer">×</button>
                    </span>
                  ))}
                </div>
              </div>

              <div className="border-b border-[var(--color-border)] pb-2">
                <h4 className="text-xs font-bold text-[var(--color-text-title)]">การพัฒนาวิชาชีพ</h4>
              </div>
              <div>
                <label className="block text-[var(--color-text-title)] font-bold mb-1">{isSchoolOrg ? 'คะแนน PA (0–100)' : 'คะแนนประเมิน KPI (0–100)'}</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.1"
                  value={formData.paScore ?? ''}
                  onChange={(e) => setFormData({ ...formData, paScore: e.target.value === '' ? undefined : Number(e.target.value) })}
                  className="w-full px-3 py-2 text-xs rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)] text-[var(--color-text-title)]"
                />
              </div>
              <label className="flex items-center gap-2 text-xs text-[var(--color-text-body)]">
                <input
                  type="checkbox"
                  checked={Boolean(formData.isSchoolAdmin)}
                  onChange={(e) => setFormData({ ...formData, isSchoolAdmin: e.target.checked })}
                />
                {`กำหนดให้เป็นผู้ดูแล${orgTerms.orgUnit}`}
              </label>
              <div>
                <label className="block text-[var(--color-text-title)] font-bold mb-1">แผนพัฒนาตนเอง (ID Plan)</label>
                <textarea
                  rows={3}
                  value={formData.selfDevelopmentPlan || ''}
                  onChange={(e) => setFormData({ ...formData, selfDevelopmentPlan: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)] text-[var(--color-text-title)]"
                />
              </div>

              {/* Teaching Subjects */}
              <div>
                <label className="block text-[var(--color-text-title)] font-bold mb-1">{isSchoolOrg ? 'รายวิชาที่สอน' : `${orgTerms.course} / หน้าที่ที่รับผิดชอบ`}</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={subjectInput}
                    onChange={(e) => setSubjectInput(e.target.value)}
                    placeholder={isSchoolOrg ? 'เช่น ว30101 วิทยาการคำนวณ' : 'เช่น โครงการพัฒนาทักษะดิจิทัล / งานเอกสาร'}
                    className="flex-1 px-3 py-2 text-xs rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)] text-[var(--color-text-title)]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (subjectInput.trim()) {
                        setFormData({
                          ...formData,
                          teachingSubjects: [...(formData.teachingSubjects || []), subjectInput.trim()],
                        });
                        setSubjectInput('');
                      }
                    }}
                    className="px-3 py-2 rounded-xl bg-[var(--color-card-subtle)] hover:bg-[var(--color-primary-light)] border border-[var(--color-border)] text-[var(--color-text-title)] text-xs font-semibold cursor-pointer"
                  >
                    เพิ่ม
                  </button>
                </div>
                <div className="flex flex-wrap gap-1 mt-1.5">
                  <PagedList items={formData.teachingSubjects || []} pageSize={4} renderItem={(sub, idx) => (
                    <span key={idx} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[var(--color-primary-light)] text-[var(--color-primary-text)] border border-[var(--color-border)] text-[11px] font-medium">
                      {sub}
                      <button
                        type="button"
                        onClick={() => {
                          setFormData({
                            ...formData,
                            teachingSubjects: (formData.teachingSubjects || []).filter((_, i) => i !== idx),
                          });
                        }}
                        className="hover:text-rose-700 dark:hover:text-rose-300 ml-1 cursor-pointer"
                      >
                        ×
                      </button>
                    </span>
                  )} />
                </div>
              </div>

              <div className="pt-4 border-t border-[var(--color-border)] flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setTeacherFormStep(1)}
                  className="px-4 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] text-[var(--color-text-body)] hover:bg-[var(--color-card-subtle)] font-semibold cursor-pointer"
                >
                  ← ย้อนกลับ
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="px-4 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] text-[var(--color-text-body)] hover:bg-[var(--color-card-subtle)] font-semibold cursor-pointer"
                  >
                    ยกเลิก
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white font-bold shadow-md cursor-pointer"
                  >
                    {editingTeacher ? 'บันทึกการแก้ไข' : 'บันทึกข้อมูล'}
                  </button>
                </div>
              </div>
                </div>
              )}
              {teacherFormStep === 1 && (
                <div className="pt-4 border-t border-[var(--color-border)] flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="px-4 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] text-[var(--color-text-body)] hover:bg-[var(--color-card-subtle)] font-semibold cursor-pointer"
                  >
                    ยกเลิก
                  </button>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setTeacherFormStep(2)}
                      className="px-4 py-2 rounded-xl bg-[var(--color-card-subtle)] hover:bg-[var(--color-primary-light)] text-[var(--color-primary-text)] border border-[var(--color-border)] font-bold cursor-pointer transition"
                    >
                      {isSchoolOrg ? 'ถัดไป: ข้อมูลการสอน & ว.PA →' : 'ถัดไป: สายงาน & KPI →'}
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white font-bold shadow-md cursor-pointer"
                    >
                      {editingTeacher ? 'บันทึกการแก้ไข' : 'บันทึกตอนนี้'}
                    </button>
                  </div>
                </div>
              )}
        </form>
      </BaseModal>

      {/* ======================================================== */}
      {/* 3. ADD PA PORTFOLIO ITEM MODAL */}
      {/* ======================================================== */}
      <BaseModal
        isOpen={Boolean(showAddPaModal && selectedTeacherForDetail)}
        onClose={() => setShowAddPaModal(false)}
        title="เพิ่มชิ้นงานข้อตกลงพัฒนางาน (ว.PA)"
        icon={<FileCheck2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />}
        maxWidthClass="max-w-lg"
        zIndexClass="z-[60]"
        surfaceClassName="rounded-3xl"
        bodyClassName="flex-1 min-h-0 overflow-y-auto p-5 sm:p-6"
      >
        <form onSubmit={handleAddPaItem} className="space-y-3 text-xs">
              <div>
                <label className="block text-[var(--color-text-title)] font-bold mb-1">
                  ชื่อผลงาน / นวัตกรรมการสอน *
                </label>
                <input
                  type="text"
                  required
                  value={paTitle}
                  onChange={(e) => setPaTitle(e.target.value)}
                  placeholder="เช่น การพัฒนาชุดกิจกรรม Active Learning เพื่อยกระดับผลสัมฤทธิ์..."
                  className="w-full px-3 py-2 rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)] text-[var(--color-text-title)]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[var(--color-text-title)] font-bold mb-1">หมวดผลงาน</label>
                  <select
                    value={paCategory}
                    onChange={(e) => setPaCategory(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)] text-[var(--color-text-title)]"
                  >
                    <option value="pa_agreement">ข้อตกลง PA ประจำปี</option>
                    <option value="classroom_research">งานวิจัยในชั้นเรียน</option>
                    <option value="lesson_plan">แผนการจัดการเรียนรู้</option>
                    <option value="teaching_media">สื่อนวัตกรรมการสอนดิจิทัล</option>
                    <option value="award_honor">รางวัลเกียรติยศ</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[var(--color-text-title)] font-bold mb-1">ปีการศึกษา</label>
                  <input
                    type="text"
                    value={paYear}
                    onChange={(e) => setPaYear(e.target.value)}
                    placeholder={academicYear}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)] text-[var(--color-text-title)] font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[var(--color-text-title)] font-bold mb-1">ด้านตามเกณฑ์ ก.ค.ศ.</label>
                <select
                  value={paAspect}
                  onChange={(e) => setPaAspect(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)] text-[var(--color-text-title)] font-semibold"
                >
                  <option value="ด้านที่ 1 การจัดการเรียนรู้">ด้านที่ 1 การจัดการเรียนรู้</option>
                  <option value="ด้านที่ 2 การส่งเสริมสนับสนุน">ด้านที่ 2 การส่งเสริมสนับสนุน</option>
                  <option value="ด้านที่ 3 การพัฒนาตนเองและวิชาชีพ">ด้านที่ 3 การพัฒนาตนเองและวิชาชีพ</option>
                </select>
              </div>

              <div>
                <label className="block text-[var(--color-text-title)] font-bold mb-1">คำอธิบายรายละเอียดผลลัพธ์</label>
                <textarea
                  rows={2}
                  value={paDescription}
                  onChange={(e) => setPaDescription(e.target.value)}
                  placeholder="อธิบายกระบวนการพัฒนาและผลการเรียนรู้ของผู้เรียน..."
                  className="w-full px-3 py-2 rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)] text-[var(--color-text-title)]"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddPaModal(false)}
                  className="px-4 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] text-[var(--color-text-body)] hover:bg-[var(--color-card-subtle)] font-semibold cursor-pointer"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-bold cursor-pointer"
                >
                  บันทึกผลงาน PA
                </button>
              </div>
        </form>
      </BaseModal>

      {/* Reusable Image Capture & Upload Modal */}
      <ImageCaptureUploadModal
        isOpen={showPhotoModal}
        currentImageUrl={photoTarget === 'form' ? formData.avatarUrl : selectedTeacherForDetail?.avatarUrl}
        title="ถ่ายรูปสดหรืออัปโหลดรูปภาพครูผู้สอน"
        onSelectImage={handlePhotoSelected}
        onClose={() => setShowPhotoModal(false)}
      />

      {/* Dedicated Staff Position Configuration Modal (when opened from inside profile modal) */}
      <BaseModal
        isOpen={canManage && showPositionConfigModal}
        onClose={() => setShowPositionConfigModal(false)}
        hideHeader
        maxWidthClass="max-w-2xl"
        zIndexClass="z-[60]"
        surfaceClassName="bg-transparent border-0 shadow-none"
        bodyClassName="p-0"
      >
        <StaffPositionConfigPanel
          positions={configuredPositionOptions}
          teachers={teachers}
          lang={lang}
          onSavePositions={(next) => onUpdateStaffPositionOptions?.(next)}
          onRenamePositionAcrossTeachers={handleRenamePositionAcrossTeachers}
          onClose={() => setShowPositionConfigModal(false)}
        />
      </BaseModal>

      {/* Admin Departments & Standings Manager Modal */}
      <BaseModal
        isOpen={showStaffMetaModal}
        onClose={() => setShowStaffMetaModal(false)}
        title={isSchoolOrg ? 'จัดการกลุ่มสาระ ฝ่ายงาน และวิทยฐานะ (Admin กำหนดเองได้)' : `จัดการ${orgTerms.group} และระดับตำแหน่ง (Admin กำหนดเองได้)`}
        subtitle={`เพิ่มหรือลบรายชื่อ${isSchoolOrg ? 'กลุ่มสาระ / ฝ่ายงาน' : orgTerms.group} และระดับตำแหน่งที่ใช้ใน${orgTerms.orgUnit} (สำหรับตำแหน่งบุคลากร จัดการได้ที่ปุ่ม "ตั้งค่าตำแหน่งบุคลากร")`}
        icon={<Building2 className="w-4 h-4 text-[var(--color-primary-text)]" />}
        maxWidthClass="max-w-2xl"
        heightClass="max-h-[90vh]"
        zIndexClass="z-50"
        bodyClassName="flex-1 min-h-0 overflow-y-auto p-5 space-y-5 text-xs"
      >

            {/* Departments */}
            <div className="space-y-2">
              <div className="font-bold text-[var(--color-text-title)]">1. {isSchoolOrg ? 'กลุ่มสาระ / ฝ่ายงาน' : orgTerms.group} ({departments.length})</div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newDepartmentInput}
                  onChange={(e) => setNewDepartmentInput(e.target.value)}
                  placeholder={isSchoolOrg ? 'เพิ่มกลุ่มสาระ / ฝ่ายงานใหม่' : `เพิ่ม${orgTerms.group}ใหม่`}
                  className="flex-1 px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-[var(--color-text-title)]"
                />
                <button
                  type="button"
                  onClick={() => {
                    const val = newDepartmentInput.trim();
                    if (!val) return;
                    updatePresets({ departments: [...departments, val] });
                    setNewDepartmentInput('');
                  }}
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white font-bold cursor-pointer"
                >
                  + เพิ่ม{isSchoolOrg ? 'กลุ่มสาระ / ฝ่ายงาน' : orgTerms.group}
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {departments.map((dept) => (
                  <span key={dept} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--color-card-subtle)] border border-[var(--color-border)] text-[var(--color-text-title)]">
                    <span>{dept}</span>
                    {departments.length > 1 && (
                      <button
                        type="button"
                        onClick={() => updatePresets({ departments: departments.filter((d) => d !== dept) })}
                        className="text-rose-600 hover:text-rose-700 font-bold cursor-pointer inline-flex items-center"
                        aria-label={`ลบ ${dept}`}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </span>
                ))}
              </div>
            </div>

            {/* Academic Standings */}
            <div className="space-y-2 border-t border-[var(--color-border)] pt-3">
              <div className="font-bold text-[var(--color-text-title)]">2. {isSchoolOrg ? 'วิทยฐานะ / ประเภทการจ้าง' : 'ระดับตำแหน่ง / ประเภทการจ้าง'} ({academicStandings.length})</div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newStandingInput}
                  onChange={(e) => setNewStandingInput(e.target.value)}
                  placeholder={isSchoolOrg ? 'เพิ่มวิทยฐานะหรือประเภทการจ้างใหม่' : 'เพิ่มระดับตำแหน่งหรือประเภทสัญญาจ้างใหม่'}
                  className="flex-1 px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-[var(--color-text-title)]"
                />
                <button
                  type="button"
                  onClick={() => {
                    const val = newStandingInput.trim();
                    if (!val) return;
                    updatePresets({ academicStandings: [...academicStandings, val] });
                    setNewStandingInput('');
                  }}
                  className="px-3.5 py-2 rounded-xl bg-indigo-600 text-white font-bold cursor-pointer"
                >
                  {isSchoolOrg ? '+ เพิ่มวิทยฐานะ' : '+ เพิ่มระดับตำแหน่ง'}
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {academicStandings.map((st) => (
                  <span key={st} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--color-card-subtle)] border border-[var(--color-border)] text-[var(--color-text-title)]">
                    <span>{st}</span>
                    {academicStandings.length > 1 && (
                      <button
                        type="button"
                        onClick={() => updatePresets({ academicStandings: academicStandings.filter((x) => x !== st) })}
                        className="text-rose-600 hover:text-rose-700 font-bold cursor-pointer inline-flex items-center"
                        aria-label={`ลบ ${st}`}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </span>
                ))}
              </div>
            </div>
      </BaseModal>

      <BaseModal
        isOpen={Boolean(inviteModalTeacher)}
        onClose={() => setInviteModalTeacher(null)}
        title={`เชิญ${orgLeaderShort} / บุคลากรเข้าสู่ระบบ`}
        icon={<Mail className="w-4 h-4 text-[var(--color-primary-text)]" />}
        maxWidthClass="max-w-lg"
        heightClass="max-h-[90vh]"
        zIndexClass="z-50"
        bodyClassName="flex-1 min-h-0 overflow-y-auto p-5"
      >
        {inviteModalTeacher && (
          <form onSubmit={(e) => void handleSubmitTeacherInvite(e)} className="space-y-4">
              <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] p-3 text-xs space-y-1">
                <p className="font-bold text-[var(--color-text-title)]">{inviteModalTeacher.fullNameTh}</p>
                <p className="text-[11px] text-[var(--color-text-muted)]">
                  รหัส: {inviteModalTeacher.teacherIdNumber} · {inviteModalTeacher.positionTitle || inviteModalTeacher.department || orgLeaderShort}
                </p>
              </div>

              {inviteFeedback && inviteFeedback.type === 'error' && (
                <div role="alert" className="rounded-xl border border-rose-300 dark:border-rose-700 bg-rose-50 dark:bg-rose-950 px-3 py-2 text-xs text-rose-800 dark:text-rose-200">
                  {inviteFeedback.message}
                </div>
              )}

              {inviteResult && inviteResult.deliveryMethod === 'invite_link_rpc' ? (
                <div className="space-y-3">
                  <div className={`rounded-xl border p-3 text-xs space-y-1 ${inviteResult.emailDeliveryError ? 'border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/60 text-amber-950 dark:text-amber-100' : 'border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-200'}`}>
                    <p className="font-bold flex items-center gap-1.5">
                      {inviteResult.emailDeliveryError ? <AlertTriangle className="w-4 h-4 shrink-0" /> : <CheckCircle2 className="w-4 h-4 shrink-0" />}
                      <span>{inviteResult.emailDeliveryError ? 'สร้างลิงก์คำเชิญแล้ว แต่อีเมลอัตโนมัติยังส่งไม่สำเร็จ' : 'ส่งอีเมลคำเชิญเรียบร้อยแล้ว'}</span>
                    </p>
                    <p className="text-[11px] leading-relaxed">
                      {inviteResult.emailDeliveryError ? `${inviteResult.emailDeliveryError} คุณสามารถกดส่งอีเมลจากระบบอีกครั้ง หรือคัดลอกลิงก์ส่งทาง LINE ได้ทันที` : <>อีเมลถูกส่งไปยัง <span className="font-semibold">{inviteResult.email}</span> แล้ว และสามารถคัดลอกลิงก์ส่งทาง LINE เพิ่มเติมได้</>}
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <span className="text-[11px] font-bold text-[var(--color-text-title)] flex items-center gap-1">
                      <Link2 className="w-3.5 h-3.5 text-[var(--color-primary-text)]" />
                      <span>ลิงก์คำเชิญสำหรับตั้งรหัสผ่าน (ใช้ได้ 7 วัน)</span>
                    </span>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        readOnly
                        value={inviteResult.inviteUrl}
                        onFocus={(e) => e.currentTarget.select()}
                        className="flex-1 min-w-0 rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 text-[11px] font-mono text-[var(--color-text-title)] outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => void handleCopyInviteText(inviteResult.inviteUrl, 'link')}
                        className="shrink-0 px-3 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                      >
                        {copiedInviteField === 'link' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedInviteField === 'link' ? 'คัดลอกแล้ว' : 'คัดลอกลิงก์'}</span>
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        const inviteMessage = `เรียน${isSchoolOrg ? 'คุณครู' : ''} ${inviteModalTeacher.fullNameTh}\nขอเชิญเข้าใช้งานระบบ${orgBrand.brandNameTh} (${orgBrand.brandName})\nอีเมลบัญชี: ${inviteResult.email}\nกรุณาเปิดลิงก์ด้านล่างเพื่อตั้งรหัสผ่านและเข้าสู่ระบบ:\n${inviteResult.inviteUrl}`;
                        void handleCopyInviteText(inviteMessage, 'message');
                      }}
                      className="px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] hover:bg-[var(--color-primary-light)] text-xs font-semibold text-[var(--color-text-title)] flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      {copiedInviteField === 'message' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <MessageSquare className="w-3.5 h-3.5" />}
                      <span>{copiedInviteField === 'message' ? 'คัดลอกข้อความแล้ว' : 'คัดลอกข้อความส่ง LINE/แชต'}</span>
                    </button>

                    <button
                      type="button"
                      disabled={resendingSystemEmail}
                      onClick={() => {
                        void (async () => {
                          setResendingSystemEmail(true);
                          setInviteFeedback(null);
                          try {
                            await sendStaffInvitationSystemEmail(inviteResult.invitationId);
                            setInviteFeedback({
                              type: 'success',
                              message: `ส่งอีเมลคำเชิญเข้าสู่ระบบไปยัง ${inviteResult.email} เรียบร้อยแล้ว`,
                            });
                            setInviteResult(null);
                            setInviteModalTeacher(null);
                          } catch (err) {
                            const errMsg = err instanceof Error ? err.message : 'ส่งอีเมลคำเชิญจากระบบไม่สำเร็จ';
                            setInviteResult((prev) => (prev ? { ...prev, emailDeliveryError: errMsg } : prev));
                          } finally {
                            setResendingSystemEmail(false);
                          }
                        })();
                      }}
                      className="px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] hover:bg-[var(--color-primary-light)] disabled:opacity-60 text-xs font-semibold text-[var(--color-text-title)] flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      {resendingSystemEmail ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Mail className="w-3.5 h-3.5" />}
                      <span>{resendingSystemEmail ? 'กำลังส่งอีเมลจากระบบ...' : 'ส่งอีเมลจากระบบอีกครั้ง'}</span>
                    </button>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-3 border-t border-[var(--color-border)]">
                    <button
                      type="button"
                      onClick={() => setInviteModalTeacher(null)}
                      className="px-4 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white text-xs font-bold cursor-pointer"
                    >
                      เสร็จสิ้น
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {inviteNeedsBackendSql && (
                    <div className="rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/60 p-3.5 space-y-2.5 text-xs text-amber-950 dark:text-amber-100">
                      <div className="flex items-start gap-2">
                        <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                        <div className="space-y-1 min-w-0">
                          <p className="font-bold">ต้องติดตั้งฟังก์ชันสร้างคำเชิญใน Supabase ก่อน (ทำครั้งเดียว)</p>
                          <p className="text-[11px] leading-relaxed text-amber-900 dark:text-amber-200">
                            {inviteNeedsBackendSql.message} — กดปุ่มด้านล่างเพื่อคัดลอก SQL แล้วนำไปวางรันใน Supabase Dashboard → SQL Editor จากนั้นกดลองส่งคำเชิญอีกครั้ง
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void (staffInviteRpcSql ? Promise.resolve(staffInviteRpcSql) : loadStaffInviteRpcSql()).then((sql) => { setStaffInviteRpcSql(sql); return handleCopyInviteText(sql, 'sql'); })}
                          className="px-3 py-1.5 rounded-lg bg-amber-700 hover:bg-amber-800 text-white text-[11px] font-bold flex items-center gap-1.5 cursor-pointer"
                        >
                          {copiedInviteField === 'sql' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                          <span>{copiedInviteField === 'sql' ? 'คัดลอก SQL แล้ว' : '1. คัดลอก SQL ติดตั้งระบบคำเชิญ'}</span>
                        </button>
                        <button
                          type="button"
                          disabled={inviteSubmitting}
                          onClick={() => void submitTeacherInvite()}
                          className="px-3 py-1.5 rounded-lg border border-amber-400 dark:border-amber-600 bg-white/80 dark:bg-slate-900/60 hover:bg-white text-[11px] font-bold text-amber-900 dark:text-amber-100 flex items-center gap-1 cursor-pointer disabled:opacity-50"
                        >
                          <RefreshCw className={`w-3 h-3 ${inviteSubmitting ? 'animate-spin' : ''}`} />
                          <span>ลองส่งคำเชิญอีกครั้ง</span>
                        </button>
                      </div>
                      <details className="text-[11px]">
                        <summary className="cursor-pointer font-semibold text-amber-800 dark:text-amber-300">
                          ดูโค้ด SQL ที่ใช้ติดตั้ง (20261124_staff_invite_link_rpc.sql)
                        </summary>
                        <pre className="mt-2 max-h-40 overflow-auto rounded-lg bg-slate-900 p-2.5 text-[10px] font-mono text-slate-100 whitespace-pre-wrap">
                          {staffInviteRpcSql || 'กำลังโหลด SQL...'}
                        </pre>
                      </details>
                    </div>
                  )}

                  <label className="block text-xs font-bold text-[var(--color-text-title)] space-y-1">
                    <span>อีเมลของ{orgLeaderShort}สำหรับรับลิงก์ตั้งรหัสผ่าน</span>
                    <input
                      type="email"
                      required
                      value={inviteEmailInput}
                      onChange={(e) => setInviteEmailInput(e.target.value)}
                      placeholder={isSchoolOrg ? 'teacher@school.ac.th' : 'staff@organization.th'}
                      className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2.5 text-xs text-[var(--color-text-title)] outline-none focus:border-[var(--color-primary)]"
                    />
                  </label>

                  <p className="text-[11px] text-[var(--color-text-muted)] leading-relaxed">
                    ระบบจะส่งอีเมลเชิญพร้อมลิงก์ตั้งรหัสผ่านไปยังอีเมลนี้โดยอัตโนมัติ หากส่งไม่สำเร็จจะแจ้งสถานะและให้คัดลอกลิงก์ส่งเองได้ โดยกำหนดสิทธิ์เป็น <strong className="text-[var(--color-text-title)]">{orgLeaderShort}</strong> ของ{orgTerms.orgUnit}นี้
                  </p>

                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--color-border)]">
                    <button
                      type="button"
                      onClick={() => setInviteModalTeacher(null)}
                      className="px-3.5 py-2 rounded-xl border border-[var(--color-border)] text-xs font-semibold text-[var(--color-text-body)] hover:bg-[var(--color-card-subtle)] cursor-pointer"
                    >
                      ยกเลิก
                    </button>
                    <button
                      type="submit"
                      disabled={inviteSubmitting}
                      className="px-4 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{inviteSubmitting ? 'กำลังส่งคำเชิญ...' : 'ส่งคำเชิญเข้าสู่ระบบ'}</span>
                    </button>
                  </div>
                </>
              )}
            </form>
        )}
      </BaseModal>
      </>
      )}

      <ConfirmActionModal
        isOpen={Boolean(pendingConfirm)}
        title={pendingConfirm?.title || ''}
        description={pendingConfirm?.description || ''}
        confirmLabel={pendingConfirm?.confirmLabel || 'ยืนยัน'}
        tone={pendingConfirm?.tone || 'danger'}
        onCancel={() => setPendingConfirm(null)}
        onConfirm={() => {
          pendingConfirm?.action();
          setPendingConfirm(null);
        }}
      />
    </div>
  );
};
