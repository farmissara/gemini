import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  GraduationCap,
  Package,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  UserPlus,
  Wrench,
} from 'lucide-react';
import type {
  AdmissionApplicant,
  AppLanguage,
  LibraryBook,
  LibraryLoan,
  OrganizationType,
  SchoolAsset,
  Student,
  Teacher,
  UserRole,
} from '../types';
import {
  buildStudentFromAdmission,
  deleteSchoolAsset,
  loadAdmissions,
  loadLibraryData,
  loadSchoolAssets,
  saveAdmissionApplicant,
  saveLibraryBook,
  saveLibraryLoan,
  saveSchoolAsset,
} from '../lib/schoolHrAndOpsStore';
import { getModuleTone } from '../lib/moduleTheme';
import { PageHeader } from '../components/common/PageShell';
import { FutureNavIcon } from '../components/common/FutureIcon';
import { BaseModal } from '../components/common/BaseModal';
import { StatusBadge } from '../components/common/StatusBadge';
import { emitAppToast } from '../components/common/ToastProvider';
import { getOrgTerms, normalizeOrganizationType } from '../lib/orgTerminology';

interface SchoolOperationsViewProps {
  schoolId: string;
  academicYear: string;
  students: Student[];
  teachers: Teacher[];
  currentRole: UserRole;
  lang: AppLanguage;
  organizationType?: OrganizationType;
  onAddStudent?: (student: Student) => boolean | void;
}

type OpsSubTab = 'library' | 'assets' | 'admissions';

const ASSET_CATEGORY_LABELS: Record<SchoolAsset['category'], string> = {
  computer: 'ครุภัณฑ์คอมพิวเตอร์ / IT',
  office: 'ครุภัณฑ์สำนักงาน / โต๊ะ-เก้าอี้',
  building: 'อาคารสถานที่ / สาธารณูปโภค',
  education: 'สื่อการสอน / ห้องปฏิบัติการ',
  other: 'พัสดุอื่นๆ',
};

const ASSET_CONDITION_META: Record<
  SchoolAsset['condition'],
  { label: string; status: 'success' | 'warning' | 'danger' | 'neutral' }
> = {
  normal: { label: 'ใช้งานได้ปกติ', status: 'success' },
  repairing: { label: 'ส่งซ่อมบำรุง', status: 'warning' },
  damaged: { label: 'ชำรุดรอจำหน่าย', status: 'danger' },
  disposed: { label: 'จำหน่ายแล้ว', status: 'neutral' },
};

const ADMISSION_STATUS_META: Record<
  AdmissionApplicant['status'],
  { label: string; status: 'info' | 'warning' | 'success' | 'danger' | 'complete' | 'neutral' }
> = {
  applied: { label: 'ยื่นใบสมัครแล้ว', status: 'info' },
  exam_scheduled: { label: 'นัดสอบ / สัมภาษณ์แล้ว', status: 'warning' },
  passed: { label: 'ผ่านการคัดเลือก', status: 'success' },
  waitlist: { label: 'ขึ้นบัญชีสำรอง', status: 'neutral' },
  rejected: { label: 'ไม่ผ่านเกณฑ์', status: 'danger' },
  enrolled: { label: 'มอบตัวเข้าทะเบียนแล้ว', status: 'complete' },
};

export const SchoolOperationsView: React.FC<SchoolOperationsViewProps> = ({
  schoolId,
  academicYear,
  students,
  teachers,
  currentRole,
  lang,
  organizationType = 'school',
  onAddStudent,
}) => {
  const canManage = currentRole === 'super_admin' || currentRole === 'admin';
  const resolvedOrgType = normalizeOrganizationType(organizationType);
  const orgTerms = getOrgTerms(resolvedOrgType, lang);
  const isSchoolOrg = resolvedOrgType === 'school';
  const [subTab, setSubTab] = useState<OpsSubTab>('library');
  const [searchTerm, setSearchTerm] = useState('');

  // Library state
  const [books, setBooks] = useState<LibraryBook[]>([]);
  const [loans, setLoans] = useState<LibraryLoan[]>([]);
  const [librarySection, setLibrarySection] = useState<'books' | 'loans'>('books');
  const [showBookModal, setShowBookModal] = useState(false);
  const [bookTitle, setBookTitle] = useState('');
  const [bookAuthor, setBookAuthor] = useState('');
  const [bookIsbn, setBookIsbn] = useState('');
  const [bookCategory, setBookCategory] = useState('วิชาการ');
  const [bookShelf, setBookShelf] = useState('A-01');
  const [bookCopies, setBookCopies] = useState(3);

  const [borrowBook, setBorrowBook] = useState<LibraryBook | null>(null);
  const [borrowerType, setBorrowerType] = useState<'student' | 'teacher'>('student');
  const [borrowerId, setBorrowerId] = useState('');
  const [borrowDueDate, setBorrowDueDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return d.toISOString().slice(0, 10);
  });

  // Assets state
  const [assets, setAssets] = useState<SchoolAsset[]>([]);
  const [assetConditionFilter, setAssetConditionFilter] = useState<'all' | SchoolAsset['condition']>('all');
  const [showAssetModal, setShowAssetModal] = useState(false);
  const [editingAsset, setEditingAsset] = useState<SchoolAsset | null>(null);
  const [assetCode, setAssetCode] = useState('');
  const [assetName, setAssetName] = useState('');
  const [assetCategory, setAssetCategory] = useState<SchoolAsset['category']>('computer');
  const [assetLocation, setAssetLocation] = useState('');
  const [assetCustodian, setAssetCustodian] = useState('');
  const [assetAcquiredDate, setAssetAcquiredDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [assetUnitValue, setAssetUnitValue] = useState(15000);
  const [assetQuantity, setAssetQuantity] = useState(1);
  const [assetCondition, setAssetCondition] = useState<SchoolAsset['condition']>('normal');

  // Admissions state
  const [applicants, setApplicants] = useState<AdmissionApplicant[]>([]);
  const [admissionStatusFilter, setAdmissionStatusFilter] = useState<'all' | AdmissionApplicant['status']>('all');
  const [showAdmissionModal, setShowAdmissionModal] = useState(false);
  const [editingApplicant, setEditingApplicant] = useState<AdmissionApplicant | null>(null);
  const [appPrefix, setAppPrefix] = useState(isSchoolOrg ? 'เด็กชาย' : 'คุณ');
  const [appFirstName, setAppFirstName] = useState('');
  const [appLastName, setAppLastName] = useState('');
  const [appNationalId, setAppNationalId] = useState('');
  const [appDob, setAppDob] = useState('2014-05-01');
  const [appGender, setAppGender] = useState<AdmissionApplicant['gender']>('male');
  const [appGrade, setAppGrade] = useState(isSchoolOrg ? 'ป.1' : '');
  const [appTrack, setAppTrack] = useState(isSchoolOrg ? 'ห้องเรียนปกติ' : '');
  const [appPrevSchool, setAppPrevSchool] = useState('');
  const [appGuardianName, setAppGuardianName] = useState('');
  const [appGuardianPhone, setAppGuardianPhone] = useState('');
  const [appExamScore, setAppExamScore] = useState('');
  const [appDocsComplete, setAppDocsComplete] = useState(true);
  const [appStatus, setAppStatus] = useState<AdmissionApplicant['status']>('applied');

  const [enrollingApplicant, setEnrollingApplicant] = useState<AdmissionApplicant | null>(null);
  const [enrollStudentCode, setEnrollStudentCode] = useState('');
  const [enrollRoom, setEnrollRoom] = useState(isSchoolOrg ? 'ห้อง 1' : '');

  useEffect(() => {
    let active = true;
    void loadLibraryData(schoolId).then((res) => {
      if (!active) return;
      setBooks(res.books);
      setLoans(res.loans);
    });
    void loadSchoolAssets(schoolId).then((rows) => {
      if (active) setAssets(rows);
    });
    void loadAdmissions(schoolId).then((rows) => {
      if (active) setApplicants(rows);
    });
    return () => {
      active = false;
    };
  }, [schoolId]);

  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);

  const filteredBooks = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return books;
    return books.filter(
      (b) =>
        b.title.toLowerCase().includes(q) ||
        b.author.toLowerCase().includes(q) ||
        b.isbn.toLowerCase().includes(q) ||
        b.shelfCode.toLowerCase().includes(q),
    );
  }, [books, searchTerm]);

  const filteredLoans = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return loans;
    return loans.filter(
      (l) =>
        l.bookTitle.toLowerCase().includes(q) ||
        l.borrowerName.toLowerCase().includes(q),
    );
  }, [loans, searchTerm]);

  const activeBorrowedCount = useMemo(
    () => loans.filter((l) => l.status !== 'returned').length,
    [loans],
  );
  const overdueLoansCount = useMemo(
    () => loans.filter((l) => l.status !== 'returned' && l.dueAt < todayIso).length,
    [loans, todayIso],
  );

  const filteredAssets = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return assets.filter((a) => {
      if (assetConditionFilter !== 'all' && a.condition !== assetConditionFilter) return false;
      if (!q) return true;
      return (
        a.name.toLowerCase().includes(q) ||
        a.assetCode.toLowerCase().includes(q) ||
        a.location.toLowerCase().includes(q) ||
        a.custodianName.toLowerCase().includes(q)
      );
    });
  }, [assets, assetConditionFilter, searchTerm]);

  const assetTotals = useMemo(() => {
    let totalUnits = 0;
    let totalValuation = 0;
    let repairingCount = 0;
    for (const a of assets) {
      totalUnits += a.quantity;
      totalValuation += a.unitValue * a.quantity;
      if (a.condition === 'repairing' || a.condition === 'damaged') repairingCount += 1;
    }
    return { totalUnits, totalValuation, repairingCount };
  }, [assets]);

  const filteredApplicants = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return applicants.filter((a) => {
      if (admissionStatusFilter !== 'all' && a.status !== admissionStatusFilter) return false;
      if (!q) return true;
      const fullName = `${a.prefixTh}${a.firstNameTh} ${a.lastNameTh}`.toLowerCase();
      return (
        fullName.includes(q) ||
        a.applicationNo.toLowerCase().includes(q) ||
        a.applyingGradeLevel.toLowerCase().includes(q) ||
        a.guardianName.toLowerCase().includes(q)
      );
    });
  }, [applicants, admissionStatusFilter, searchTerm]);

  const handleSaveBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookTitle.trim()) {
      emitAppToast({ tone: 'error', message: 'กรุณาระบุชื่อหนังสือ' });
      return;
    }
    const copies = Math.max(1, Number(bookCopies) || 1);
    const nextBook: LibraryBook = {
      id: `book-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      schoolId,
      isbn: bookIsbn.trim() || `ISBN-${Date.now().toString().slice(-6)}`,
      title: bookTitle.trim(),
      author: bookAuthor.trim() || '-',
      category: bookCategory.trim() || 'ทั่วไป',
      shelfCode: bookShelf.trim() || 'A-01',
      totalCopies: copies,
      availableCopies: copies,
      updatedAt: new Date().toISOString(),
    };
    const next = await saveLibraryBook(nextBook);
    setBooks(next);
    setShowBookModal(false);
    setBookTitle('');
    setBookAuthor('');
    setBookIsbn('');
    emitAppToast({ tone: 'success', message: `เพิ่มหนังสือ "${nextBook.title}" เข้าห้องสมุดแล้ว` });
  };

  const openBorrowModal = (book: LibraryBook) => {
    setBorrowBook(book);
    setBorrowerType('student');
    setBorrowerId(students[0]?.id || teachers[0]?.id || '');
  };

  const handleBorrowSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!borrowBook) return;
    if (borrowBook.availableCopies <= 0) {
      emitAppToast({ tone: 'error', message: 'หนังสือเล่มนี้ถูกยืมครบทุกเล่มแล้ว' });
      return;
    }
    const personName =
      borrowerType === 'student'
        ? (() => {
            const st = students.find((s) => s.id === borrowerId) || students[0];
            return st ? `${st.firstNameTh} ${st.lastNameTh}` : orgTerms.member;
          })()
        : (() => {
            const tc = teachers.find((t) => t.id === borrowerId) || teachers[0];
            return tc ? tc.fullNameTh || tc.fullNameEn : orgTerms.leader;
          })();

    const loan: LibraryLoan = {
      id: `loan-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      schoolId,
      bookId: borrowBook.id,
      bookTitle: borrowBook.title,
      borrowerType,
      borrowerId: borrowerId || 'unknown',
      borrowerName: personName,
      borrowedAt: todayIso,
      dueAt: borrowDueDate,
      status: 'borrowed',
    };

    const nextLoans = await saveLibraryLoan(loan);
    const nextBooks = await saveLibraryBook({
      ...borrowBook,
      availableCopies: Math.max(0, borrowBook.availableCopies - 1),
      updatedAt: new Date().toISOString(),
    });
    setLoans(nextLoans);
    setBooks(nextBooks);
    setBorrowBook(null);
    emitAppToast({ tone: 'success', message: `บันทึกการยืมหนังสือ "${loan.bookTitle}" ให้ ${personName} แล้ว` });
  };

  const handleReturnLoan = async (loan: LibraryLoan) => {
    const updatedLoan: LibraryLoan = {
      ...loan,
      returnedAt: todayIso,
      status: 'returned',
    };
    const nextLoans = await saveLibraryLoan(updatedLoan);
    setLoans(nextLoans);

    const book = books.find((b) => b.id === loan.bookId);
    if (book) {
      const nextBooks = await saveLibraryBook({
        ...book,
        availableCopies: Math.min(book.totalCopies, book.availableCopies + 1),
        updatedAt: new Date().toISOString(),
      });
      setBooks(nextBooks);
    }
    emitAppToast({ tone: 'success', message: `รับคืนหนังสือ "${loan.bookTitle}" เรียบร้อยแล้ว` });
  };

  const openNewAssetModal = () => {
    setEditingAsset(null);
    setAssetCode(`AST-${new Date().getFullYear()}-${String(assets.length + 1).padStart(3, '0')}`);
    setAssetName('');
    setAssetCategory('computer');
    setAssetLocation('');
    setAssetCustodian(teachers[0]?.fullNameTh || '');
    setAssetAcquiredDate(todayIso);
    setAssetUnitValue(15000);
    setAssetQuantity(1);
    setAssetCondition('normal');
    setShowAssetModal(true);
  };

  const openEditAssetModal = (asset: SchoolAsset) => {
    setEditingAsset(asset);
    setAssetCode(asset.assetCode);
    setAssetName(asset.name);
    setAssetCategory(asset.category);
    setAssetLocation(asset.location);
    setAssetCustodian(asset.custodianName);
    setAssetAcquiredDate(asset.acquiredDate);
    setAssetUnitValue(asset.unitValue);
    setAssetQuantity(asset.quantity);
    setAssetCondition(asset.condition);
    setShowAssetModal(true);
  };

  const handleSaveAsset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assetName.trim()) {
      emitAppToast({ tone: 'error', message: 'กรุณาระบุชื่อพัสดุ/ครุภัณฑ์' });
      return;
    }
    const payload: SchoolAsset = {
      id: editingAsset?.id || `asset-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      schoolId,
      assetCode: assetCode.trim() || `AST-${Date.now().toString().slice(-5)}`,
      name: assetName.trim(),
      category: assetCategory,
      location: assetLocation.trim() || 'คลังพัสดุกลาง',
      custodianName: assetCustodian.trim() || '-',
      acquiredDate: assetAcquiredDate,
      unitValue: Math.max(0, Number(assetUnitValue) || 0),
      quantity: Math.max(1, Number(assetQuantity) || 1),
      condition: assetCondition,
      updatedAt: new Date().toISOString(),
    };
    const next = await saveSchoolAsset(payload);
    setAssets(next);
    setShowAssetModal(false);
    emitAppToast({ tone: 'success', message: `บันทึกข้อมูลครุภัณฑ์ "${payload.name}" แล้ว` });
  };

  const handleDeleteAsset = async (assetId: string) => {
    const next = await deleteSchoolAsset(schoolId, assetId);
    setAssets(next);
    emitAppToast({ tone: 'info', message: 'ลบรายการครุภัณฑ์แล้ว' });
  };

  const openNewApplicantModal = () => {
    setEditingApplicant(null);
    setAppPrefix(isSchoolOrg ? 'เด็กชาย' : 'คุณ');
    setAppFirstName('');
    setAppLastName('');
    setAppNationalId('');
    setAppDob('2014-05-01');
    setAppGender('male');
    setAppGrade(isSchoolOrg ? 'ป.1' : '');
    setAppTrack(isSchoolOrg ? 'ห้องเรียนปกติ' : '');
    setAppPrevSchool('');
    setAppGuardianName('');
    setAppGuardianPhone('');
    setAppExamScore('');
    setAppDocsComplete(true);
    setAppStatus('applied');
    setShowAdmissionModal(true);
  };

  const openEditApplicantModal = (app: AdmissionApplicant) => {
    setEditingApplicant(app);
    setAppPrefix(app.prefixTh);
    setAppFirstName(app.firstNameTh);
    setAppLastName(app.lastNameTh);
    setAppNationalId(app.nationalId || '');
    setAppDob(app.dateOfBirth || '2014-05-01');
    setAppGender(app.gender);
    setAppGrade(app.applyingGradeLevel);
    setAppTrack(app.programTrack || 'ห้องเรียนปกติ');
    setAppPrevSchool(app.previousSchool || '');
    setAppGuardianName(app.guardianName);
    setAppGuardianPhone(app.guardianPhone);
    setAppExamScore(app.examScore == null ? '' : String(app.examScore));
    setAppDocsComplete(app.documentsComplete);
    setAppStatus(app.status);
    setShowAdmissionModal(true);
  };

  const handleSaveApplicant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!appFirstName.trim() || !appLastName.trim()) {
      emitAppToast({ tone: 'error', message: 'กรุณากรอกชื่อและนามสกุลผู้สมัคร' });
      return;
    }
    const now = new Date().toISOString();
    const scoreNum = appExamScore.trim() === '' ? undefined : Number(appExamScore);
    const payload: AdmissionApplicant = {
      id: editingApplicant?.id || `adm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      schoolId,
      applicationNo:
        editingApplicant?.applicationNo ||
        `ADM-${academicYear}-${String(applicants.length + 1).padStart(4, '0')}`,
      academicYear,
      prefixTh: appPrefix,
      firstNameTh: appFirstName.trim(),
      lastNameTh: appLastName.trim(),
      nationalId: appNationalId.trim() || undefined,
      dateOfBirth: appDob,
      gender: appGender,
      applyingGradeLevel: appGrade,
      programTrack: appTrack.trim() || undefined,
      previousSchool: appPrevSchool.trim() || undefined,
      guardianName: appGuardianName.trim() || '-',
      guardianPhone: appGuardianPhone.trim() || '-',
      examScore: Number.isFinite(scoreNum) ? scoreNum : undefined,
      documentsComplete: appDocsComplete,
      status: appStatus,
      enrolledStudentId: editingApplicant?.enrolledStudentId,
      createdAt: editingApplicant?.createdAt || now,
      updatedAt: now,
    };
    const next = await saveAdmissionApplicant(payload);
    setApplicants(next);
    setShowAdmissionModal(false);
    emitAppToast({ tone: 'success', message: `บันทึกใบสมัคร ${payload.applicationNo} เรียบร้อยแล้ว` });
  };

  const openEnrollApplicantModal = (app: AdmissionApplicant) => {
    setEnrollingApplicant(app);
    setEnrollStudentCode(`${academicYear.slice(-2)}${String(students.length + 1).padStart(4, '0')}`);
    setEnrollRoom(isSchoolOrg ? 'ห้อง 1' : orgTerms.groupSub);
  };

  const handleConfirmEnrollApplicant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!enrollingApplicant || !onAddStudent) return;
    if (!enrollStudentCode.trim()) {
      emitAppToast({ tone: 'error', message: `กรุณากรอก${orgTerms.memberIdLabel}ใหม่` });
      return;
    }
    const newStudent = buildStudentFromAdmission(
      enrollingApplicant,
      enrollStudentCode.trim(),
      enrollRoom.trim() || (isSchoolOrg ? 'ห้อง 1' : orgTerms.groupSub),
    );
    const added = onAddStudent(newStudent);
    if (added === false) return;

    const updatedApplicant: AdmissionApplicant = {
      ...enrollingApplicant,
      status: 'enrolled',
      enrolledStudentId: newStudent.id,
      updatedAt: new Date().toISOString(),
    };
    const next = await saveAdmissionApplicant(updatedApplicant);
    setApplicants(next);
    setEnrollingApplicant(null);
    emitAppToast({
      tone: 'success',
      message: `โอน ${newStudent.firstNameTh} ${newStudent.lastNameTh} เข้าทะเบียน${orgTerms.member}แล้ว`,
    });
  };

  return (
    <div className={`${getModuleTone('school_operations')} h-full flex flex-col min-h-0 overflow-hidden space-y-4`}>
      <PageHeader
        compact
        icon={<FutureNavIcon tab="school_operations" size={20} active />}
        kicker={`07 · ${isSchoolOrg ? (lang === 'th' ? 'งานสนับสนุนโรงเรียน' : 'School Support Operations') : (lang === 'th' ? `งานปฏิบัติการ${orgTerms.orgUnit}` : 'Organization Operations')}`}
        title={isSchoolOrg ? (lang === 'th' ? 'ห้องสมุด พัสดุ-ครุภัณฑ์ & รับสมัครนักเรียนใหม่' : 'Library, Assets & Admissions') : orgTerms.operationsTitle}
        description={
          isSchoolOrg
            ? (lang === 'th'
                ? 'บริหารคลังหนังสือและการยืม-คืน ทะเบียนครุภัณฑ์โรงเรียน และระบบรับสมัครนักเรียนใหม่พร้อมโอนเข้าทะเบียน'
                : 'Manage school library circulation, asset inventory, and student admissions enrollment.')
            : (lang === 'th'
                ? `บริหารคลังเอกสาร-สื่อ พัสดุครุภัณฑ์${orgTerms.orgUnit} และระบบรับสมัคร${orgTerms.member}ใหม่พร้อมโอนเข้าทะเบียน`
                : `Manage resource circulation, asset inventory, and ${orgTerms.member.toLowerCase()} onboarding.`)
        }
        actions={
          <div className="seg-tab-group" role="group" aria-label={`หมวดงานปฏิบัติการ${orgTerms.orgUnit}`}>
            <button
              type="button"
              data-active={subTab === 'library'}
              aria-pressed={subTab === 'library'}
              onClick={() => setSubTab('library')}
              className="seg-tab-btn"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>{isSchoolOrg ? `ห้องสมุด (${books.length})` : `คลังเอกสาร/สื่อ (${books.length})`}</span>
            </button>
            <button
              type="button"
              data-active={subTab === 'assets'}
              aria-pressed={subTab === 'assets'}
              onClick={() => setSubTab('assets')}
              className="seg-tab-btn"
            >
              <Package className="w-3.5 h-3.5" />
              <span>พัสดุ / ครุภัณฑ์ ({assets.length})</span>
            </button>
            <button
              type="button"
              data-active={subTab === 'admissions'}
              aria-pressed={subTab === 'admissions'}
              onClick={() => setSubTab('admissions')}
              className="seg-tab-btn"
            >
              <GraduationCap className="w-3.5 h-3.5" />
              <span>{isSchoolOrg ? `รับสมัครนักเรียน (${applicants.length})` : `${orgTerms.admissionsTitle} (${applicants.length})`}</span>
            </button>
          </div>
        }
      />

      {/* Shared search toolbar */}
      <div className="app-filter-bar justify-between shrink-0">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search className="w-4 h-4 text-[var(--color-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={
              subTab === 'library'
                ? 'ค้นหาชื่อหนังสือ/เอกสาร ผู้แต่ง รหัส หรือชั้นวาง...'
                : subTab === 'assets'
                  ? 'ค้นหารหัสครุภัณฑ์ ชื่อพัสดุ ห้องเก็บ หรือผู้รับผิดชอบ...'
                  : `ค้นหาเลขที่ใบสมัคร ชื่อผู้สมัคร หรือ${orgTerms.guardian}...`
            }
            className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-xs text-[var(--color-text-title)]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {subTab === 'library' && (
            <>
              <div className="seg-tab-group">
                <button
                  type="button"
                  data-active={librarySection === 'books'}
                  onClick={() => setLibrarySection('books')}
                  className="seg-tab-btn"
                >
                  {isSchoolOrg ? `คลังหนังสือ (${books.length})` : `คลังเอกสาร/สื่อ (${books.length})`}
                </button>
                <button
                  type="button"
                  data-active={librarySection === 'loans'}
                  onClick={() => setLibrarySection('loans')}
                  className="seg-tab-btn"
                >
                  รายการยืม-คืน ({activeBorrowedCount})
                </button>
              </div>
              {canManage && (
                <button
                  type="button"
                  onClick={() => setShowBookModal(true)}
                  className="btn-action-primary px-3 py-1.5 text-xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{isSchoolOrg ? 'เพิ่มหนังสือเข้าห้องสมุด' : 'เพิ่มเอกสาร/สื่อเข้าคลัง'}</span>
                </button>
              )}
            </>
          )}

          {subTab === 'assets' && (
            <>
              <select
                value={assetConditionFilter}
                onChange={(e) => setAssetConditionFilter(e.target.value as 'all' | SchoolAsset['condition'])}
                className="rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-2.5 py-1.5 text-xs text-[var(--color-text-title)]"
              >
                <option value="all">ทุกสภาพ ({assets.length})</option>
                <option value="normal">ใช้งานได้ปกติ</option>
                <option value="repairing">ส่งซ่อมบำรุง</option>
                <option value="damaged">ชำรุดรอจำหน่าย</option>
                <option value="disposed">จำหน่ายแล้ว</option>
              </select>
              {canManage && (
                <button
                  type="button"
                  onClick={openNewAssetModal}
                  className="btn-action-primary px-3 py-1.5 text-xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>ขึ้นทะเบียนครุภัณฑ์</span>
                </button>
              )}
            </>
          )}

          {subTab === 'admissions' && (
            <>
              <select
                value={admissionStatusFilter}
                onChange={(e) => setAdmissionStatusFilter(e.target.value as 'all' | AdmissionApplicant['status'])}
                className="rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-2.5 py-1.5 text-xs text-[var(--color-text-title)]"
              >
                <option value="all">ทุกสถานะ ({applicants.length})</option>
                <option value="applied">ยื่นใบสมัครแล้ว</option>
                <option value="exam_scheduled">นัดสอบ / สัมภาษณ์แล้ว</option>
                <option value="passed">ผ่านการคัดเลือก</option>
                <option value="waitlist">ขึ้นบัญชีสำรอง</option>
                <option value="rejected">ไม่ผ่านเกณฑ์</option>
                <option value="enrolled">มอบตัวเข้าทะเบียนแล้ว</option>
              </select>
              {canManage && (
                <button
                  type="button"
                  onClick={openNewApplicantModal}
                  className="btn-action-primary px-3 py-1.5 text-xs"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>รับใบสมัครใหม่</span>
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 min-h-0 overflow-y-auto pr-1 space-y-4">
        {subTab === 'library' && (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="saas-card p-3.5">
                <div className="text-xs text-[var(--color-text-muted)]">หนังสือทั้งหมด</div>
                <div className="text-2xl font-extrabold text-[var(--color-text-title)] mt-1">
                  {books.reduce((sum, b) => sum + b.totalCopies, 0)} เล่ม
                </div>
              </div>
              <div className="saas-card p-3.5">
                <div className="text-xs text-[var(--color-text-muted)]">พร้อมให้ยืม</div>
                <div className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">
                  {books.reduce((sum, b) => sum + b.availableCopies, 0)} เล่ม
                </div>
              </div>
              <div className="saas-card p-3.5">
                <div className="text-xs text-[var(--color-text-muted)]">กำลังถูกยืม</div>
                <div className="text-2xl font-extrabold text-sky-600 dark:text-sky-400 mt-1">
                  {activeBorrowedCount} รายการ
                </div>
              </div>
              <div className="saas-card p-3.5">
                <div className="text-xs text-[var(--color-text-muted)]">เกินกำหนดส่งคืน</div>
                <div className="text-2xl font-extrabold text-rose-600 dark:text-rose-400 mt-1">
                  {overdueLoansCount} รายการ
                </div>
              </div>
            </div>

            {librarySection === 'books' ? (
              <div className="saas-card overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="table-comfortable w-full text-xs text-left">
                    <thead className="bg-[var(--color-card-subtle)] text-[11px] font-bold text-[var(--color-text-muted)]">
                      <tr>
                        <th className="px-4 py-3">ISBN / ชั้นวาง</th>
                        <th className="px-3 py-3">ชื่อหนังสือ &amp; ผู้แต่ง</th>
                        <th className="px-3 py-3">หมวดหมู่</th>
                        <th className="px-3 py-3">คงเหลือ / ทั้งหมด</th>
                        <th className="px-3 py-3 text-right">ดำเนินการ</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--color-border)]">
                      {filteredBooks.map((book) => (
                        <tr key={book.id} className="hover:bg-[var(--color-card-subtle)]">
                          <td className="px-4 py-3 font-mono text-[11px] text-[var(--color-text-muted)]">
                            <div>{book.isbn}</div>
                            <div className="text-[10px]">ชั้น {book.shelfCode}</div>
                          </td>
                          <td className="px-3 py-3">
                            <div className="font-bold text-[var(--color-text-title)]">{book.title}</div>
                            <div className="text-[11px] text-[var(--color-text-muted)]">{book.author}</div>
                          </td>
                          <td className="px-3 py-3">{book.category}</td>
                          <td className="px-3 py-3">
                            <StatusBadge
                              status={book.availableCopies > 0 ? 'success' : 'danger'}
                              label={`ว่าง ${book.availableCopies} / ${book.totalCopies}`}
                            />
                          </td>
                          <td className="px-3 py-3 text-right">
                            <button
                              type="button"
                              disabled={book.availableCopies <= 0}
                              onClick={() => openBorrowModal(book)}
                              className="btn-action-primary px-3 py-1.5 text-[11px] disabled:opacity-40"
                            >
                              <BookOpen className="w-3.5 h-3.5" />
                              <span>ยืมหนังสือ</span>
                            </button>
                          </td>
                        </tr>
                      ))}
                      {filteredBooks.length === 0 && (
                        <tr>
                          <td colSpan={5} className="px-4 py-10 text-center text-[var(--color-text-muted)]">
                            ยังไม่มีรายการหนังสือในห้องสมุด — กด &ldquo;เพิ่มหนังสือเข้าห้องสมุด&rdquo; เพื่อเริ่มต้น
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <div className="saas-card overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="table-comfortable w-full text-xs text-left">
                    <thead className="bg-[var(--color-card-subtle)] text-[11px] font-bold text-[var(--color-text-muted)]">
                      <tr>
                        <th className="px-4 py-3">หนังสือ</th>
                        <th className="px-3 py-3">ผู้ยืม</th>
                        <th className="px-3 py-3">วันที่ยืม / กำหนดคืน</th>
                        <th className="px-3 py-3">สถานะ</th>
                        <th className="px-3 py-3 text-right">ดำเนินการ</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--color-border)]">
                      {filteredLoans.map((loan) => {
                        const isOverdue = loan.status !== 'returned' && loan.dueAt < todayIso;
                        return (
                          <tr key={loan.id} className="hover:bg-[var(--color-card-subtle)]">
                            <td className="px-4 py-3 font-bold text-[var(--color-text-title)]">{loan.bookTitle}</td>
                            <td className="px-3 py-3">
                              {loan.borrowerName}{' '}
                              <span className="text-[10px] text-[var(--color-text-muted)]">
                                ({loan.borrowerType === 'student' ? orgTerms.member : orgTerms.leader})
                              </span>
                            </td>
                            <td className="px-3 py-3 font-mono text-[11px]">
                              {loan.borrowedAt} → {loan.dueAt}
                            </td>
                            <td className="px-3 py-3">
                              <StatusBadge
                                status={
                                  loan.status === 'returned'
                                    ? 'complete'
                                    : isOverdue
                                      ? 'danger'
                                      : 'info'
                                }
                                label={
                                  loan.status === 'returned'
                                    ? `คืนแล้ว (${loan.returnedAt || '-'})`
                                    : isOverdue
                                      ? 'เกินกำหนดคืน'
                                      : 'กำลังยืม'
                                }
                              />
                            </td>
                            <td className="px-3 py-3 text-right">
                              {loan.status !== 'returned' && (
                                <button
                                  type="button"
                                  onClick={() => void handleReturnLoan(loan)}
                                  className="btn-tool-neutral px-3 py-1 text-[11px]"
                                >
                                  <RotateCcw className="w-3.5 h-3.5" />
                                  <span>คืนหนังสือ</span>
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                      {filteredLoans.length === 0 && (
                        <tr>
                          <td colSpan={5} className="px-4 py-10 text-center text-[var(--color-text-muted)]">
                            ยังไม่มีประวัติการยืม-คืนหนังสือ
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}

        {subTab === 'assets' && (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
              <div className="saas-card p-3.5">
                <div className="text-xs text-[var(--color-text-muted)]">จำนวนครุภัณฑ์รวม</div>
                <div className="text-2xl font-extrabold text-[var(--color-text-title)] mt-1">
                  {assetTotals.totalUnits.toLocaleString()} ชิ้น
                </div>
              </div>
              <div className="saas-card p-3.5">
                <div className="text-xs text-[var(--color-text-muted)]">มูลค่าทรัพย์สินรวม</div>
                <div className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">
                  ฿{assetTotals.totalValuation.toLocaleString()}
                </div>
              </div>
              <div className="saas-card p-3.5 col-span-2 lg:col-span-1">
                <div className="text-xs text-[var(--color-text-muted)]">แจ้งซ่อม / ชำรุด</div>
                <div className="text-2xl font-extrabold text-amber-600 dark:text-amber-400 mt-1">
                  {assetTotals.repairingCount} รายการ
                </div>
              </div>
            </div>

            <div className="saas-card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="table-comfortable w-full text-xs text-left">
                  <thead className="bg-[var(--color-card-subtle)] text-[11px] font-bold text-[var(--color-text-muted)]">
                    <tr>
                      <th className="px-4 py-3">รหัสพัสดุ</th>
                      <th className="px-3 py-3">ชื่อครุภัณฑ์ &amp; หมวดหมู่</th>
                      <th className="px-3 py-3">สถานที่เก็บ / ผู้รับผิดชอบ</th>
                      <th className="px-3 py-3">จำนวน &amp; มูลค่ารวม</th>
                      <th className="px-3 py-3">สภาพการใช้งาน</th>
                      {canManage && <th className="px-3 py-3 text-right">จัดการ</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-border)]">
                    {filteredAssets.map((asset) => {
                      const cond = ASSET_CONDITION_META[asset.condition];
                      return (
                        <tr key={asset.id} className="hover:bg-[var(--color-card-subtle)]">
                          <td className="px-4 py-3 font-mono font-semibold text-[var(--color-text-title)]">
                            {asset.assetCode}
                          </td>
                          <td className="px-3 py-3">
                            <div className="font-bold text-[var(--color-text-title)]">{asset.name}</div>
                            <div className="text-[11px] text-[var(--color-text-muted)]">
                              {ASSET_CATEGORY_LABELS[asset.category]}
                            </div>
                          </td>
                          <td className="px-3 py-3">
                            <div className="font-semibold text-[var(--color-text-body)]">{asset.location}</div>
                            <div className="text-[11px] text-[var(--color-text-muted)]">ผู้ดูแล: {asset.custodianName}</div>
                          </td>
                          <td className="px-3 py-3 font-semibold">
                            <div>{asset.quantity} หน่วย</div>
                            <div className="text-[11px] text-[var(--color-text-muted)]">
                              ฿{(asset.unitValue * asset.quantity).toLocaleString()}
                            </div>
                          </td>
                          <td className="px-3 py-3">
                            <StatusBadge status={cond.status} label={cond.label} />
                          </td>
                          {canManage && (
                            <td className="px-3 py-3 text-right space-x-1.5 whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => openEditAssetModal(asset)}
                                className="btn-tool-neutral px-2.5 py-1 text-[11px]"
                              >
                                <Wrench className="w-3 h-3" />
                                <span>แก้ไข</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleDeleteAsset(asset.id)}
                                className="inline-flex items-center gap-1 rounded-lg border border-rose-200 dark:border-rose-800 px-2 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </td>
                          )}
                        </tr>
                      );
                    })}
                    {filteredAssets.length === 0 && (
                      <tr>
                        <td colSpan={canManage ? 6 : 5} className="px-4 py-10 text-center text-[var(--color-text-muted)]">
                          ยังไม่มีข้อมูลพัสดุ/ครุภัณฑ์ — กดปุ่ม &ldquo;ขึ้นทะเบียนครุภัณฑ์&rdquo; เพื่อเริ่มต้นบันทึก
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {subTab === 'admissions' && (
          <div className="saas-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="table-comfortable w-full text-xs text-left">
                <thead className="bg-[var(--color-card-subtle)] text-[11px] font-bold text-[var(--color-text-muted)]">
                    <tr>
                      <th className="px-4 py-3">เลขใบสมัคร</th>
                      <th className="px-3 py-3">{isSchoolOrg ? 'ผู้สมัคร & ระดับชั้นที่สมัคร' : `ผู้สมัคร & ${orgTerms.group}ที่สมัคร`}</th>
                      <th className="px-3 py-3">{isSchoolOrg ? 'ผู้ปกครองติดต่อ' : `${orgTerms.guardian}ติดต่อ`}</th>
                      <th className="px-3 py-3">คะแนนประเมิน &amp; เอกสาร</th>
                      <th className="px-3 py-3">สถานะ</th>
                      {canManage && <th className="px-3 py-3 text-right">ดำเนินการ</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-border)]">
                    {filteredApplicants.map((app) => {
                      const meta = ADMISSION_STATUS_META[app.status];
                      return (
                        <tr key={app.id} className="hover:bg-[var(--color-card-subtle)]">
                          <td className="px-4 py-3 font-mono font-semibold text-[var(--color-text-title)]">
                            <div>{app.applicationNo}</div>
                            <div className="text-[10px] text-[var(--color-text-muted)]">ปี {app.academicYear}</div>
                          </td>
                          <td className="px-3 py-3">
                            <div className="font-bold text-[var(--color-text-title)]">
                              {app.prefixTh}{app.firstNameTh} {app.lastNameTh}
                            </div>
                            <div className="text-[11px] text-[var(--color-text-muted)]">
                              {isSchoolOrg ? `สมัครชั้น ${app.applyingGradeLevel}` : `สมัคร ${app.applyingGradeLevel}`} {app.programTrack ? `• ${app.programTrack}` : ''}
                            </div>
                          </td>
                        <td className="px-3 py-3">
                          <div className="font-semibold text-[var(--color-text-body)]">{app.guardianName}</div>
                          <div className="text-[11px] font-mono text-[var(--color-text-muted)]">{app.guardianPhone}</div>
                        </td>
                        <td className="px-3 py-3">
                          <div className="font-semibold">
                            คะแนน: {app.examScore != null ? `${app.examScore} คะแนน` : '-'}
                          </div>
                          <div className="text-[11px] text-[var(--color-text-muted)]">
                            เอกสาร: {app.documentsComplete ? 'ครบถ้วน' : 'รอนำส่งเพิ่ม'}
                          </div>
                        </td>
                        <td className="px-3 py-3">
                          <StatusBadge status={meta.status} label={meta.label} />
                        </td>
                        {canManage && (
                          <td className="px-3 py-3 text-right space-x-1.5 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => openEditApplicantModal(app)}
                              className="btn-tool-neutral px-2.5 py-1 text-[11px]"
                            >
                              <ClipboardCheck className="w-3 h-3" />
                              <span>อัปเดตผล</span>
                            </button>
                            {app.status !== 'enrolled' && onAddStudent && (
                              <button
                                type="button"
                                onClick={() => openEnrollApplicantModal(app)}
                                className="btn-action-primary px-2.5 py-1 text-[11px]"
                              >
                                <UserPlus className="w-3 h-3" />
                                <span>โอนเข้าทะเบียน</span>
                              </button>
                            )}
                          </td>
                        )}
                      </tr>
                    );
                  })}
                  {filteredApplicants.length === 0 && (
                    <tr>
                      <td colSpan={canManage ? 6 : 5} className="px-4 py-10 text-center text-[var(--color-text-muted)]">
                        {isSchoolOrg ? 'ยังไม่มีรายชื่อผู้สมัครเรียน — กดปุ่ม “รับใบสมัครใหม่” เพื่อบันทึกผู้สมัคร' : `ยังไม่มีรายชื่อผู้สมัคร${orgTerms.member} — กดปุ่ม “รับใบสมัครใหม่” เพื่อบันทึกข้อมูล`}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Add Book Modal */}
      <BaseModal
        isOpen={showBookModal}
        onClose={() => setShowBookModal(false)}
        title={isSchoolOrg ? 'เพิ่มหนังสือเข้าห้องสมุดโรงเรียน' : `เพิ่มเอกสาร/สื่อเข้าคลัง${orgTerms.orgUnit}`}
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={(e) => void handleSaveBook(e)} className="p-5 space-y-3 text-xs">
          <label className="block font-semibold text-[var(--color-text-body)]">
            ชื่อหนังสือ
            <input
              type="text"
              required
              value={bookTitle}
              onChange={(e) => setBookTitle(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 text-sm text-[var(--color-text-title)]"
            />
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block font-semibold text-[var(--color-text-body)]">
              ผู้แต่ง / สำนักพิมพ์
              <input
                type="text"
                value={bookAuthor}
                onChange={(e) => setBookAuthor(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 text-sm text-[var(--color-text-title)]"
              />
            </label>
            <label className="block font-semibold text-[var(--color-text-body)]">
              รหัส ISBN / บาร์โค้ด
              <input
                type="text"
                value={bookIsbn}
                onChange={(e) => setBookIsbn(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 text-sm text-[var(--color-text-title)]"
              />
            </label>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <label className="block font-semibold text-[var(--color-text-body)]">
              หมวดหมู่
              <input
                type="text"
                value={bookCategory}
                onChange={(e) => setBookCategory(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 text-sm text-[var(--color-text-title)]"
              />
            </label>
            <label className="block font-semibold text-[var(--color-text-body)]">
              ชั้นวาง
              <input
                type="text"
                value={bookShelf}
                onChange={(e) => setBookShelf(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 text-sm text-[var(--color-text-title)]"
              />
            </label>
            <label className="block font-semibold text-[var(--color-text-body)]">
              จำนวน (เล่ม)
              <input
                type="number"
                min={1}
                value={bookCopies}
                onChange={(e) => setBookCopies(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 text-sm text-[var(--color-text-title)]"
              />
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setShowBookModal(false)} className="btn-tool-neutral px-4 py-2 text-xs">
              ยกเลิก
            </button>
            <button type="submit" className="btn-action-primary px-4 py-2 text-xs">
              บันทึกหนังสือ
            </button>
          </div>
        </form>
      </BaseModal>

      {/* Borrow Book Modal */}
      <BaseModal
        isOpen={Boolean(borrowBook)}
        onClose={() => setBorrowBook(null)}
        title={`ยืมหนังสือ: ${borrowBook?.title || ''}`}
        maxWidthClass="max-w-md"
      >
        <form onSubmit={(e) => void handleBorrowSubmit(e)} className="p-5 space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <label className="block font-semibold text-[var(--color-text-body)]">
              ประเภทผู้ยืม
              <select
                value={borrowerType}
                onChange={(e) => {
                  const nextType = e.target.value as 'student' | 'teacher';
                  setBorrowerType(nextType);
                  setBorrowerId(nextType === 'student' ? students[0]?.id || '' : teachers[0]?.id || '');
                }}
                className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 text-sm text-[var(--color-text-title)]"
              >
                <option value="student">{orgTerms.member}</option>
                <option value="teacher">{orgTerms.leaderPlural}</option>
              </select>
            </label>
            <label className="block font-semibold text-[var(--color-text-body)]">
              กำหนดวันส่งคืน
              <input
                type="date"
                value={borrowDueDate}
                onChange={(e) => setBorrowDueDate(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 text-sm text-[var(--color-text-title)]"
              />
            </label>
          </div>
          <label className="block font-semibold text-[var(--color-text-body)]">
            เลือกผู้ยืม
            <select
              value={borrowerId}
              onChange={(e) => setBorrowerId(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 text-sm text-[var(--color-text-title)]"
            >
              {borrowerType === 'student'
                ? students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.studentIdNumber} - {s.firstNameTh} {s.lastNameTh} ({s.gradeLevel}/{s.room})
                    </option>
                  ))
                : teachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.teacherIdNumber} - {t.fullNameTh}
                    </option>
                  ))}
            </select>
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setBorrowBook(null)} className="btn-tool-neutral px-4 py-2 text-xs">
              ยกเลิก
            </button>
            <button type="submit" className="btn-action-primary px-4 py-2 text-xs">
              ยืนยันการยืม
            </button>
          </div>
        </form>
      </BaseModal>

      {/* Asset Modal */}
      <BaseModal
        isOpen={showAssetModal}
        onClose={() => setShowAssetModal(false)}
        title={editingAsset ? 'แก้ไขข้อมูลครุภัณฑ์' : 'ขึ้นทะเบียนพัสดุ / ครุภัณฑ์ใหม่'}
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={(e) => void handleSaveAsset(e)} className="p-5 space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block font-semibold text-[var(--color-text-body)]">
              รหัสครุภัณฑ์
              <input
                type="text"
                required
                value={assetCode}
                onChange={(e) => setAssetCode(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 text-sm text-[var(--color-text-title)]"
              />
            </label>
            <label className="block font-semibold text-[var(--color-text-body)]">
              หมวดหมู่
              <select
                value={assetCategory}
                onChange={(e) => setAssetCategory(e.target.value as SchoolAsset['category'])}
                className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 text-sm text-[var(--color-text-title)]"
              >
                {Object.entries(ASSET_CATEGORY_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className="block font-semibold text-[var(--color-text-body)]">
            ชื่อพัสดุ / ครุภัณฑ์
            <input
              type="text"
              required
              value={assetName}
              onChange={(e) => setAssetName(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 text-sm text-[var(--color-text-title)]"
            />
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block font-semibold text-[var(--color-text-body)]">
              ห้อง / สถานที่จัดเก็บ
              <input
                type="text"
                value={assetLocation}
                onChange={(e) => setAssetLocation(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 text-sm text-[var(--color-text-title)]"
              />
            </label>
            <label className="block font-semibold text-[var(--color-text-body)]">
              ผู้รับผิดชอบดูแล
              <input
                type="text"
                value={assetCustodian}
                onChange={(e) => setAssetCustodian(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 text-sm text-[var(--color-text-title)]"
              />
            </label>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <label className="block font-semibold text-[var(--color-text-body)]">
              จำนวน
              <input
                type="number"
                min={1}
                value={assetQuantity}
                onChange={(e) => setAssetQuantity(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 text-sm text-[var(--color-text-title)]"
              />
            </label>
            <label className="block font-semibold text-[var(--color-text-body)]">
              ราคาต่อหน่วย (฿)
              <input
                type="number"
                min={0}
                value={assetUnitValue}
                onChange={(e) => setAssetUnitValue(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 text-sm text-[var(--color-text-title)]"
              />
            </label>
            <label className="block font-semibold text-[var(--color-text-body)]">
              วันที่ตรวจรับ
              <input
                type="date"
                value={assetAcquiredDate}
                onChange={(e) => setAssetAcquiredDate(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 text-sm text-[var(--color-text-title)]"
              />
            </label>
            <label className="block font-semibold text-[var(--color-text-body)]">
              สภาพปัจจุบัน
              <select
                value={assetCondition}
                onChange={(e) => setAssetCondition(e.target.value as SchoolAsset['condition'])}
                className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 text-sm text-[var(--color-text-title)]"
              >
                <option value="normal">ใช้งานได้ปกติ</option>
                <option value="repairing">ส่งซ่อมบำรุง</option>
                <option value="damaged">ชำรุด</option>
                <option value="disposed">จำหน่ายแล้ว</option>
              </select>
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setShowAssetModal(false)} className="btn-tool-neutral px-4 py-2 text-xs">
              ยกเลิก
            </button>
            <button type="submit" className="btn-action-primary px-4 py-2 text-xs">
              บันทึกครุภัณฑ์
            </button>
          </div>
        </form>
      </BaseModal>

      {/* Admission Modal */}
      <BaseModal
        isOpen={showAdmissionModal}
        onClose={() => setShowAdmissionModal(false)}
        title={editingApplicant ? `แก้ไขใบสมัคร: ${editingApplicant.applicationNo}` : (isSchoolOrg ? 'บันทึกใบสมัครนักเรียนใหม่' : `บันทึกใบสมัคร${orgTerms.member}ใหม่`)}
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={(e) => void handleSaveApplicant(e)} className="p-5 space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="block font-semibold text-[var(--color-text-body)]">
              คำนำหน้า
              <select
                value={appPrefix}
                onChange={(e) => setAppPrefix(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 text-sm text-[var(--color-text-title)]"
              >
                <option value="เด็กชาย">เด็กชาย</option>
                <option value="เด็กหญิง">เด็กหญิง</option>
                <option value="นาย">นาย</option>
                <option value="นางสาว">นางสาว</option>
              </select>
            </label>
            <label className="block font-semibold text-[var(--color-text-body)]">
              ชื่อ (ภาษาไทย)
              <input
                type="text"
                required
                value={appFirstName}
                onChange={(e) => setAppFirstName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 text-sm text-[var(--color-text-title)]"
              />
            </label>
            <label className="block font-semibold text-[var(--color-text-body)]">
              นามสกุล (ภาษาไทย)
              <input
                type="text"
                required
                value={appLastName}
                onChange={(e) => setAppLastName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 text-sm text-[var(--color-text-title)]"
              />
            </label>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="block font-semibold text-[var(--color-text-body)]">
              เลขบัตรประชาชน 13 หลัก
              <input
                type="text"
                maxLength={13}
                value={appNationalId}
                onChange={(e) => setAppNationalId(e.target.value.replace(/\D/g, '').slice(0, 13))}
                className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 text-sm text-[var(--color-text-title)]"
              />
            </label>
            <label className="block font-semibold text-[var(--color-text-body)]">
              วันเกิด
              <input
                type="date"
                value={appDob}
                onChange={(e) => setAppDob(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 text-sm text-[var(--color-text-title)]"
              />
            </label>
            <label className="block font-semibold text-[var(--color-text-body)]">
              เพศ
              <select
                value={appGender}
                onChange={(e) => setAppGender(e.target.value as AdmissionApplicant['gender'])}
                className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 text-sm text-[var(--color-text-title)]"
              >
                <option value="male">ชาย</option>
                <option value="female">หญิง</option>
                <option value="other">อื่นๆ</option>
              </select>
            </label>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="block font-semibold text-[var(--color-text-body)]">
              {isSchoolOrg ? 'ระดับชั้นที่สมัคร' : `${orgTerms.group} / ตำแหน่งที่สมัคร`}
              <input
                type="text"
                value={appGrade}
                onChange={(e) => setAppGrade(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 text-sm text-[var(--color-text-title)]"
              />
            </label>
            <label className="block font-semibold text-[var(--color-text-body)]">
              {isSchoolOrg ? 'แผนการเรียน / ห้องโครงการ' : `กลุ่มงาน / ${orgTerms.groupSub}`}
              <input
                type="text"
                value={appTrack}
                onChange={(e) => setAppTrack(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 text-sm text-[var(--color-text-title)]"
              />
            </label>
            <label className="block font-semibold text-[var(--color-text-body)]">
              {isSchoolOrg ? 'โรงเรียนเดิม' : `${orgTerms.orgUnit} / สถานที่เดิม`}
              <input
                type="text"
                value={appPrevSchool}
                onChange={(e) => setAppPrevSchool(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 text-sm text-[var(--color-text-title)]"
              />
            </label>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block font-semibold text-[var(--color-text-body)]">
              ชื่อ{orgTerms.guardian}
              <input
                type="text"
                value={appGuardianName}
                onChange={(e) => setAppGuardianName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 text-sm text-[var(--color-text-title)]"
              />
            </label>
            <label className="block font-semibold text-[var(--color-text-body)]">
              เบอร์โทรศัพท์{orgTerms.guardian}
              <input
                type="text"
                value={appGuardianPhone}
                onChange={(e) => setAppGuardianPhone(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 text-sm text-[var(--color-text-title)]"
              />
            </label>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
            <label className="block font-semibold text-[var(--color-text-body)]">
              คะแนนประเมินคัดเลือก
              <input
                type="number"
                step="0.5"
                value={appExamScore}
                onChange={(e) => setAppExamScore(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 text-sm text-[var(--color-text-title)]"
              />
            </label>
            <label className="block font-semibold text-[var(--color-text-body)]">
              สถานะการสมัคร
              <select
                value={appStatus}
                onChange={(e) => setAppStatus(e.target.value as AdmissionApplicant['status'])}
                className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 text-sm text-[var(--color-text-title)]"
              >
                <option value="applied">ยื่นใบสมัครแล้ว</option>
                <option value="exam_scheduled">นัดสอบ / สัมภาษณ์แล้ว</option>
                <option value="passed">ผ่านการคัดเลือก</option>
                <option value="waitlist">ขึ้นบัญชีสำรอง</option>
                <option value="rejected">ไม่ผ่านเกณฑ์</option>
                <option value="enrolled">มอบตัวเข้าทะเบียนแล้ว</option>
              </select>
            </label>
            <label className="inline-flex items-center gap-2 py-2 font-semibold text-[var(--color-text-body)] cursor-pointer">
              <input
                type="checkbox"
                checked={appDocsComplete}
                onChange={(e) => setAppDocsComplete(e.target.checked)}
              />
              <span>เอกสารหลักฐานครบถ้วน</span>
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setShowAdmissionModal(false)} className="btn-tool-neutral px-4 py-2 text-xs">
              ยกเลิก
            </button>
            <button type="submit" className="btn-action-primary px-4 py-2 text-xs">
              บันทึกใบสมัคร
            </button>
          </div>
        </form>
      </BaseModal>

      {/* Convert Applicant to Student Modal */}
      <BaseModal
        isOpen={Boolean(enrollingApplicant)}
        onClose={() => setEnrollingApplicant(null)}
        title={`โอนผู้สมัครเข้าทะเบียน${orgTerms.member}`}
        subtitle={
          enrollingApplicant
            ? `${enrollingApplicant.prefixTh}${enrollingApplicant.firstNameTh} ${enrollingApplicant.lastNameTh} • ${enrollingApplicant.applyingGradeLevel}`
            : undefined
        }
        maxWidthClass="max-w-md"
      >
        <form onSubmit={(e) => void handleConfirmEnrollApplicant(e)} className="p-5 space-y-3 text-xs">
          <label className="block font-semibold text-[var(--color-text-body)]">
            {orgTerms.memberIdLabel}ใหม่
            <input
              type="text"
              required
              value={enrollStudentCode}
              onChange={(e) => setEnrollStudentCode(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 text-sm text-[var(--color-text-title)]"
            />
          </label>
          <label className="block font-semibold text-[var(--color-text-body)]">
            {isSchoolOrg ? 'จัดเข้าห้องเรียน' : `จัดเข้า${orgTerms.groupSub}`}
            <input
              type="text"
              required
              value={enrollRoom}
              onChange={(e) => setEnrollRoom(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 text-sm text-[var(--color-text-title)]"
            />
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setEnrollingApplicant(null)} className="btn-tool-neutral px-4 py-2 text-xs">
              ยกเลิก
            </button>
            <button type="submit" className="btn-action-primary px-4 py-2 text-xs">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>ยืนยันสร้างทะเบียน{orgTerms.member}</span>
            </button>
          </div>
        </form>
      </BaseModal>
    </div>
  );
};
