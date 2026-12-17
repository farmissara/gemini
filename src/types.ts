export type UserRole = 'super_admin' | 'admin' | 'teacher' | 'student' | 'parent';

export type AppProgramMode = 'school_erp' | 'lms_classroom' | 'parent_portal';

export type AppLanguage = 'th' | 'en';

export type AppTheme = 'dark' | 'light';

export type GradingSystem = 'thai' | 'international';

export type ThemePalette = 
  | 'light_sky' 
  | 'light_warm' 
  | 'light_mint' 
  | 'light_pure'
  | 'light_lavender'
  | 'light'
  | 'sapphire' 
  | 'emerald' 
  | 'amethyst';

export type StudentStatus = 
  | 'active' 
  | 'transferred_in'
  | 'transferred_out'
  | 'transferred'
  | 'graduated' 
  | 'suspended' 
  | 'resigned' 
  | 'dropped';

export type OrganizationType = 'school' | 'training_center' | 'company' | 'government';

export interface School {
  id: string;
  code: string; // e.g. "SCH-BKK01"
  nameTh: string;
  nameEn: string;
  slug: string;
  type: 'public' | 'private' | 'international' | 'demonstration';
  organizationType?: OrganizationType;
  province: string;
  address: string;
  phone: string;
  email: string;
  logoUrl?: string;
  primaryColor: string;
  studentsCount: number;
  teachersCount: number;
  academicYear: string;
  currentSemester: string;
  semesterOptions?: string[];
  teachingLoadMinPeriods?: number;
  teachingLoadMaxPeriods?: number;
  gradingSystem?: GradingSystem;
  staffPositionOptions?: string[];
  roomOptions?: string[];
  gradeLevelInternationalMappings?: Record<string, string>;
  showPrimaryCourseCredits?: boolean;
  createdAt: string;
  status: 'active' | 'pending' | 'suspended';
  subscriptionPlan?: 'Starter' | 'Professional' | 'Enterprise';
  appliedPromoCode?: string;
  latitude?: number;
  longitude?: number;
  geofenceRadiusMeters?: number;

  // Student Login Preferences & School Portal Link (Requirement 1)
  studentLoginIdentifierType?: 'student_id_only' | 'email_only' | 'both';
  customLoginSlug?: string;
  studentDefaultPasswordType?: 'student_id' | 'birthdate' | 'custom' | 'pin';
  studentDefaultPasswordNote?: string;
  customSchoolLoginUrl?: string;
  studentIdMinLength?: number;
  studentIdMaxLength?: number;
  studentIdDigitsOnly?: boolean;
  studentIdExample?: string;
  studentShortIdPasswordPrefix?: string;
  schoolTier?: SchoolTier;
  aiStudentEnabled?: boolean;
}

export interface RolePermissionConfig {
  role: UserRole;
  roleNameTh: string;
  roleNameEn: string;
  descriptionTh: string;
  permissions: {
    manageStudents: boolean;
    manageCourses: boolean;
    editGrades: boolean;
    recordAttendance: boolean;
    manageTimetable: boolean;
    manageSdq: boolean;
    viewInfirmary: boolean;
    approveTranscripts: boolean;
  };
}

export interface PromotionCampaign {
  id: string;
  code: string;
  titleTh: string;
  titleEn: string;
  discountType: 'percentage' | 'fixed_amount' | 'free_trial_months';
  discountValue: number;
  applicableSchoolType: 'all' | 'public' | 'private' | 'demonstration' | 'international';
  validFrom: string;
  validUntil: string;
  maxRedemptions: number;
  currentRedemptions: number;
  status: 'active' | 'scheduled' | 'expired';
  descriptionTh: string;
}

export interface SchoolSubscriptionPlan {
  id: string;
  schoolId: string;
  schoolName: string;
  planName: 'Starter' | 'Professional' | 'Enterprise';
  maxStudents: number;
  monthlyFee: number;
  appliedPromoCode?: string;
  finalPrice: number;
  billingCycle: 'monthly' | 'yearly';
  status: 'active' | 'trial' | 'suspended';
  expiryDate: string;
}

export interface GuardianInfo {
  id: string;
  name: string;
  relation: string; // 'บิดา' | 'มารดา' | 'ผู้ปกครอง' | 'ปู่/ย่า/ตา/ยาย' | 'ญาติผู้ใหญ่'
  phone?: string;
  email?: string;
  occupation?: string;
  isPrimary?: boolean;
}

export interface AuthUser {
  id: string;
  email: string;
  fullNameTh: string;
  fullNameEn: string;
  role: UserRole;
  schoolId: string;
  avatarUrl: string;
  phone?: string;
  studentRecordId?: string;
  teacherRecordId?: string;
  mustChangePassword?: boolean;

  // General & Personal Information
  nickname?: string;
  nationalId?: string;
  gender?: 'male' | 'female' | 'other';
  dateOfBirth?: string;
  bloodType?: 'A' | 'B' | 'AB' | 'O';
  allergies?: string[];
  chronicDiseases?: string[];
  emergencyContact?: string;
  emergencyPhone?: string;
  address?: string;
  bio?: string;

  // Student Profile Fields (TCAS Portfolio & Academic Track)
  studentIdNumber?: string;
  gradeLevel?: string;
  room?: string;
  academicTrack?: string; // e.g. "วิทยาศาสตร์-คณิตศาสตร์", "ศิลป์-คำนวณ", "ศิลป์-ภาษา"
  advisorName?: string;
  gpax?: number;
  targetUniversity?: string; // e.g. "จุฬาลงกรณ์มหาวิทยาลัย"
  targetFaculty?: string; // e.g. "คณะวิศวกรรมศาสตร์ สาขาวิศวกรรมคอมพิวเตอร์"
  dreamCareer?: string; // e.g. "Software Engineer & AI Researcher"
  skills?: string[]; // e.g. ["Python", "Robotics", "English Debate"]
  languages?: string[]; // e.g. ["ไทย (Native)", "อังกฤษ (IELTS 7.0)"]
  interests?: string[];

  // Teacher Profile Fields (Academic Standing, Qualification & PA Evaluation)
  teacherIdNumber?: string;
  academicDegree?: string; // e.g. "ปริญญาโท ศึกษาศาสตรมหาบัณฑิต (M.Ed.)"
  major?: string; // e.g. "การสอนคณิตศาสตร์และวิทยาการคำนวณ"
  academicStanding?: string; // e.g. "ครูชำนาญการพิเศษ (คศ.3)"
  department?: string; // e.g. "กลุ่มสาระการเรียนรู้วิทยาศาสตร์และเทคโนโลยี"
  teachingSubjects?: string[]; // e.g. ["คณิตศาสตร์ ม.4", "วิทยาการคำนวณ ม.6"]
  homeroomClass?: string; // e.g. "ห้อง 401 (วิทย์-คณิต)"
  homeroomClasses?: string[]; // สอนได้มากกว่า 1 ห้องเรียน
  teachingGrades?: string[]; // สอนได้มากกว่า 1 ระดับชั้น
  teacherLicenseNo?: string; // e.g. "คส. 6210900012345"
  expertise?: string[]; // e.g. ["Active Learning", "STEM Education"]
  researchWorks?: string[];
  isSchoolAdmin?: boolean; // ครูมีสิทธิ์เป็น admin ได้!

  // Parent Profile Fields
  occupation?: string;
  workplace?: string;
  childrenStudentIds?: string[]; // ผู้ปกครอง 1 คน มีนักเรียนได้มากกว่า 1 คน

  // School Admin Profile Fields
  adminPositionTitle?: string; // e.g. "ผู้อำนวยการสถานศึกษา", "รองผู้อำนวยการกลุ่มบริหารวิชาการ"
  adminDepartment?: string; // e.g. "ฝ่ายบริหารวิชาการและทะเบียน"
  directOfficePhone?: string;
  officeRoom?: string;
}

export interface TeacherPortfolioWork {
  id: string;
  title: string;
  category: 'pa_agreement' | 'classroom_research' | 'lesson_plan' | 'teaching_media' | 'award_honor' | 'social_contribution';
  academicYear: string;
  paAspect: 'ด้านที่ 1 การจัดการเรียนรู้' | 'ด้านที่ 2 การส่งเสริมสนับสนุน' | 'ด้านที่ 3 การพัฒนาตนเองและวิชาชีพ';
  description: string;
  fileUrl?: string;
  evidenceType: 'pdf' | 'link' | 'image' | 'document';
  verifiedStatus: 'draft' | 'submitted' | 'approved';
  dateSubmitted: string;
  targetStanding?: string;
}

export interface Teacher {
  id: string;
  schoolId?: string;
  teacherIdNumber: string;
  fullNameTh: string;
  fullNameEn: string;
  positionTitle?: string;
  reportsToTeacherId?: string;
  gender: 'male' | 'female' | 'other';
  email: string;
  phone: string;
  avatarUrl: string;
  academicDegree: string;
  major: string;
  minor?: string; // วิชาโท
  academicStanding: string;
  department: string;
  teacherLicenseNo: string;
  teachingSubjects: string[];
  homeroomClasses: string[]; // ครูสอนได้มากกว่า 1 ห้อง
  teachingGrades: string[]; // ครูสอนได้มากกว่า 1 ระดับชั้น
  isSchoolAdmin?: boolean; // ครูมีสิทธิ์เป็น admin ได้
  otherSkills?: string[]; // ความสามารถพิเศษอื่นๆ
  certifications?: string[]; // วุฒิบัตร/ใบรับรอง
  teachingExperienceYears?: number; // อายุราชการ/ประสบการณ์สอน (ปี)
  paPortfolio?: TeacherPortfolioWork[]; // แฟ้มผลงานเพิ่มวิทยฐานะ ว.PA
  paScore?: number; // คะแนนประเมิน PA
  selfDevelopmentPlan?: string; // แผนพัฒนาตนเอง (ID Plan)
  nfcCardUid?: string; // รหัสบัตรประจำตัว NFC / RFID
  // Extended HR, License Expiry, Employment Type & Annual Leave Quotas
  teacherLicenseExpiry?: string; // YYYY-MM-DD วันหมดอายุใบประกอบวิชาชีพ
  employmentType?: 'civil_servant' | 'government_employee' | 'school_employee' | 'contract';
  startWorkingDate?: string; // YYYY-MM-DD
  annualLeaveQuotas?: {
    sickDays: number;
    personalDays: number;
    vacationDays?: number;
    otherDays: number;
  };
}

export interface Student {
  id: string;
  schoolId?: string;
  studentIdNumber: string; // e.g. STU-2026-0842
  nationalId?: string;
  firstNameEn: string;
  lastNameEn: string;
  firstNameTh: string;
  lastNameTh: string;
  gender: 'male' | 'female' | 'other';
  dateOfBirth: string;
  gradeLevel: string; // e.g. "Grade 10" or "มัธยมศึกษาปีที่ 4 (M.4)"
  room: string; // e.g. "Room 401"
  enrolledRooms?: string[]; // เด็กสามารถเรียนมากกว่า 1 ห้อง / ชมรม / แผนพิเศษ
  status: StudentStatus;
  avatarUrl: string;
  gpa: number;
  guardianName: string;
  guardianRelation: string;
  guardianPhone: string;
  guardianEmail: string;
  guardians?: GuardianInfo[]; // เด็ก 1 คนมีผู้ปกครองได้มากกว่า 1 คน
  enrolledDate: string;
  bloodType?: 'A' | 'B' | 'AB' | 'O';
  allergies?: string[];
  chronicDiseases?: string[];
  emergencyContact?: string;
  emergencyPhone?: string;
  behaviorScore?: number;
  phone?: string;
  address?: string;
  academicTrack?: string;
  skills?: string[];
  dreamCareer?: string;
  targetUniversity?: string;
  targetFaculty?: string;
  interests?: string[];
  languages?: string[];
  nfcCardUid?: string; // รหัสบัตรนักเรียน NFC / RFID
  // Extended Thai MOE Registration & Official Document Fields
  prefixTh?: string;
  nationality?: string;
  religion?: string;
  birthPlace?: string;
  fatherName?: string;
  fatherPhone?: string;
  motherName?: string;
  motherPhone?: string;
  pp1DocNo?: string;
  pp3SetNo?: string;
  pp3BookNo?: string;
  pp3ApprovalStatus?: 'pending' | 'verified' | 'approved' | 'not_eligible';
  graduationDate?: string;
  pp7DocNo?: string;
  advisorName?: string;
  registrarName?: string;
  principalName?: string;
  academicHeadName?: string;
}

export type AttendanceStatus = 'present' | 'late' | 'absent' | 'sick' | 'leave';
export type AttendanceCheckType = 'check_in' | 'check_out';
export type AttendanceUserType = 'student' | 'teacher';

export interface AttendanceRecord {
  id: string;
  schoolId?: string;
  studentId: string;
  teacherId?: string;
  userType?: AttendanceUserType;
  userName?: string;
  userRole?: string;
  userAvatar?: string;
  userDepartmentOrRoom?: string;
  recordType?: AttendanceCheckType; // 'check_in' | 'check_out'
  date: string; // YYYY-MM-DD
  time: string; // HH:mm:ss
  checkOutTime?: string;
  status: AttendanceStatus;
  checkinMethod: 'qr_scanner' | 'rfid' | 'nfc' | 'manual' | 'mobile_geofence' | 'teacher_proxy' | 'selfie_geofence';
  photoUrl?: string; // Captured selfie image from phone
  photoStoragePath?: string;
  location?: {
    lat: number;
    lng: number;
    accuracy?: number;
    distanceMeters: number;
    inGeofence: boolean;
    geofenceZoneName?: string;
  };
  remarks?: string;
  recordedBy?: string;
  recordedByRole?: string;
  confirmedByHomeroom?: boolean;
  confirmedByTeacherName?: string;
  correctionRequestId?: string;
}

export type AttendanceCorrectionScope =
  | 'gate_checkin'
  | 'gate_checkout'
  | 'period_checkin'
  | 'period_checkout';

export type AttendanceCorrectionIssueType =
  | 'forgot_checkin'
  | 'forgot_checkout'
  | 'late_arrival'
  | 'time_mismatch';

export type AttendanceCorrectionStage =
  | 'pending_homeroom'
  | 'pending_admin'
  | 'approved'
  | 'rejected';

export interface AttendanceCorrectionRequest {
  id: string;
  schoolId: string;
  requesterId: string;
  requesterName: string;
  requesterRole: 'student' | 'teacher';
  requesterCode?: string;
  departmentOrRoom?: string;
  targetScope: AttendanceCorrectionScope;
  issueType: AttendanceCorrectionIssueType;
  date: string;
  originalTime?: string;
  requestedTime: string;
  requestedStatus: 'present' | 'late';
  courseId?: string;
  courseCode?: string;
  periodNumber?: number;
  reason: string;
  stage: AttendanceCorrectionStage;
  homeroomTeacherId?: string;
  homeroomTeacherName?: string;
  homeroomVerifiedBy?: string;
  homeroomVerifiedAt?: string;
  homeroomRemarks?: string;
  adminApprovedBy?: string;
  adminApprovedAt?: string;
  adminRemarks?: string;
  rejectedBy?: string;
  rejectedAt?: string;
  rejectReason?: string;
  createdAt: string;
}

export type LeaveType = 'sick' | 'personal' | 'official' | 'vacation';
export type LeaveStatus = 'pending' | 'approved' | 'rejected';

export interface LeaveSubjectApproval {
  teacherId?: string;
  teacherName: string;
  courseId?: string;
  courseCode?: string;
  courseTitle?: string;
  status: LeaveStatus;
  approvedAt?: string;
  remarks?: string;
}

export interface LeaveRequest {
  id: string;
  schoolId?: string;
  userId: string;
  userName: string;
  userRole: 'student' | 'teacher';
  gradeLevelOrDepartment?: string;
  leaveScope?: 'full_day' | 'period_hourly'; // ลาเต็มวัน หรือ ลาเฉพาะคาบสอน/รายชั่วโมง
  periodNumber?: number; // คาบเรียนที่ขอลา (1-8)
  courseId?: string; // รหัสรายวิชาที่ขอลา
  courseCode?: string;
  courseTitle?: string;
  substituteTeacherId?: string; // ครูสอนแทน
  substituteTeacherName?: string;
  ccEmailsOrRoles?: string[] | string; // CC คนที่เกี่ยวข้อง เช่น หัวหน้ากลุ่มสาระ, รอง ผอ. ฝ่ายวิชาการ
  leaveType: LeaveType;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  reason: string;
  attachmentUrl?: string; // photo of medical certificate or document / official mission order
  status: LeaveStatus;
  approvedBy?: string;
  approvalRemarks?: string;
  // Dual approval routing: homeroom teacher + subject teachers
  homeroomTeacherName?: string;
  homeroomApprovalStatus?: LeaveStatus;
  homeroomApprovedBy?: string;
  homeroomApprovedAt?: string;
  homeroomRemarks?: string;
  subjectTeacherNames?: string[];
  subjectApprovals?: LeaveSubjectApproval[];
  createdAt: string;
  updatedAt?: string;
}

export interface ClassroomGpsConfig {
  roomKey: string;
  roomLabel: string;
  courseId?: string;
  lat: number;
  lng: number;
  radiusMeters: number;
  updatedBy?: string;
  updatedAt: string;
}

export interface CampusGateGeofence {
  id: string;
  schoolId?: string;
  nameTh: string;
  nameEn: string;
  lat: number;
  lng: number;
  radiusMeters: number;
  isPrimary: boolean;
  type: 'main_gate' | 'north_gate' | 'canteen' | 'bus_dropoff' | 'staff_parking';
  isActive?: boolean;
  latitude?: number;
  longitude?: number;
}

export interface LessonMaterial {
  name: string;
  type: 'pdf' | 'doc' | 'video' | 'link';
  url: string;
}

export interface Lesson {
  id: string;
  schoolId?: string;
  courseId: string;
  chapterNumber: number;
  titleTh: string;
  titleEn: string;
  durationMinutes: number;
  videoUrl?: string;
  content: string;
  materials: LessonMaterial[];
  completedByStudentIds: string[];
}

export interface Assignment {
  id: string;
  schoolId?: string;
  courseId: string;
  titleTh: string;
  titleEn: string;
  dueDate: string;
  points: number;
  submittedStudentIds: string[];
  status: 'active' | 'closed';
  courseCode?: string;
  description?: string;
  maxScore?: number;
}

export type CourseType = 'core' | 'elective' | 'activities';

export interface Course {
  id: string;
  schoolId?: string;
  code: string; // e.g. "CS301", "MA201"
  titleEn: string;
  titleTh: string;
  courseType?: CourseType;
  learningArea?: LearningStrandId;
  /** Legacy classification retained for existing reports and imports. */
  category: 'core' | 'elective' | 'stem' | 'language' | 'arts' | 'social' | 'pe' | 'career' | 'activities' | string;
  credits: number;
  weeklyHours?: number;
  totalHours?: number;
  minAttendanceHours?: number;
  teacherName: string;
  teacherEmail: string;
  department: string;
  schedule: string; // e.g. "Mon, Wed 09:00 - 10:30"
  room: string;
  academicYear: string;
  semester: string;
  enrolledStudentIds: string[];
  description: string;
  coverImage?: string;
}

export interface GradeRecord {
  id: string;
  schoolId?: string;
  studentId: string;
  courseId: string;
  academicYear: string;
  semester: string;
  midtermScore: number; // / 30
  finalScore: number; // / 40
  assignmentScore: number; // / 20
  quizScore: number; // / 10
  totalScore: number; // / 100
  letterGrade: string;
  gradePoint: number; // 4.0, 3.5, etc.
}

export interface LearningIndicator {
  id: string;
  schoolId: string;
  courseId: string;
  setId: string;
  code: string;
  title: string;
  description?: string;
  nature?: 'formative' | 'summative';
  passingPercent?: number;
  weight?: number;
  maxScore: number;
  sortOrder: number;
  academicYear: string;
  semester: string;
}

export interface LearningIndicatorSet {
  id: string;
  schoolId: string;
  courseId: string;
  title: string;
  standardCode?: string;
  subjectArea?: string;
  gradeLevel?: string;
  unitTitle?: string;
  isTemplate?: boolean;
  source?: 'manual' | 'moe' | 'school';
  academicYear: string;
  semester: string;
  indicators: LearningIndicator[];
  createdAt: string;
  updatedAt: string;
}

export interface LearningIndicatorScore {
  id: string;
  schoolId: string;
  setId: string;
  indicatorId: string;
  studentId: string;
  score: number;
  result: 'pass' | 'not_pass';
  evidence?: string;
  assessedBy?: string;
  assessedAt: string;
  updatedAt: string;
}

export interface MoeStandardCatalogItem {
  id: string;
  curriculumVersion: string;
  subjectArea: string;
  gradeLevel: string;
  standardCode: string;
  standardTitle: string;
  unitTitle?: string;
  indicatorCode: string;
  indicatorTitle: string;
  maxScore: number;
  sourceName: string;
  sourceUrl?: string;
  sourceDocument?: string;
  sourcePage?: number;
  active: boolean;
}

export interface Announcement {
  id: string;
  schoolId?: string;
  title: string;
  content: string;
  category: 'general' | 'academic' | 'urgent' | 'event';
  targetAudience: 'all' | 'students' | 'parents' | 'teachers';
  publishedAt: string;
  author: string;
  authorRole: string;
  pinned: boolean;
  resendEmailSent: boolean;
}

export interface SystemConfig {
  schoolNameEn: string;
  schoolNameTh: string;
  academicYear: string;
  currentSemester: string;
  semesterOptions: string[];
  gradingSystem: GradingSystem;
  staffPositionOptions: string[];
  schoolStartTime?: string;
  lateCutoffTime?: string;
  absenceCutoffTime?: string;
  checkoutStartTime?: string;
  resendApiKeyConfigured: boolean;
  resendFromEmail: string;
  masterEmail?: string;
  replyToEmail?: string;
  supabaseConnected: boolean;
  thaiPdfFontEnabled: boolean;
  latitude?: number;
  longitude?: number;
  geofenceRadiusMeters?: number;
}

export type LearningStrandId =
  | 'thai'
  | 'math'
  | 'science_tech'
  | 'social'
  | 'health_pe'
  | 'arts'
  | 'career_tech'
  | 'foreign_lang';

export type QuizQuestionResponse =
  | { type: 'choice' }
  | { type: 'number'; answer: number; unit?: string }
  | { type: 'ordering'; items: string[]; correctOrder: number[] }
  | { type: 'true_false_group'; statements: { text: string; isTrue: boolean }[] };

export interface QuizQuestion {
  id: string;
  schoolId?: string;
  packId?: string;
  strand?: LearningStrandId;
  subject: string; // e.g. "วิทยาศาสตร์", "คณิตศาสตร์", "ภาษาอังกฤษ"
  gradeLevel: string; // e.g. "ม.3", "ม.6"
  questionTh: string;
  questionEn: string;
  options: string[];
  correctIndex: number;
  explanationTh: string;
  category: 'standard_exam' | 'onet' | 'general' | 'review' | 'exam';
  points: number;
  response?: QuizQuestionResponse;
  imageUrl?: string;
  imageAltTh?: string;
}

export interface PlayerScore {
  userId: string;
  schoolId?: string;
  studentId?: string;
  name: string;
  role: 'student' | 'teacher';
  avatarUrl: string;
  exp: number;
  gems: number;
  rankTitle: string;
  battleWins: number;
  streak: number;
  dailyStreak?: number;
  lastPlayedDate?: string;
  equippedFrameId?: string;
  equippedTitle?: string;
  unlockedItemIds?: string[];
  attendanceDays?: number;
  attendanceStreak?: number;
  libraryVisits?: number;
  academicGpa?: number;
}

export type MilestoneCategory = 'attendance' | 'library' | 'academic';

export type MilestoneTier = 'bronze' | 'silver' | 'gold' | 'diamond';

export interface MilestoneAchievementDef {
  id: string;
  category: MilestoneCategory;
  tier: MilestoneTier;
  titleTh: string;
  titleEn: string;
  descriptionTh: string;
  descriptionEn: string;
  metricLabelTh: string;
  metricLabelEn: string;
  unitTh: string;
  unitEn: string;
  thresholdValue: number;
  expThreshold?: number;
  winsThreshold?: number;
  rewardExp: number;
  rewardGems: number;
  iconKey:
    | 'clock_check'
    | 'flame_streak'
    | 'shield_perfect'
    | 'book_open'
    | 'library_stack'
    | 'crown_library'
    | 'star_academic'
    | 'award_honor'
    | 'trophy_grandmaster';
}

export interface EvaluatedMilestone {
  def: MilestoneAchievementDef;
  currentValue: number;
  currentExp: number;
  currentWins: number;
  progressPct: number;
  unlocked: boolean;
}

export interface RewardItem {
  id: string;
  schoolId?: string;
  titleTh: string;
  titleEn: string;
  costGems: number;
  category: 'perk' | 'item' | 'badge' | 'skin' | 'boost' | 'frame' | 'title';
  stock: number;
  iconName: string;
  descriptionTh: string;
  skinId?: string;
  frameId?: string;
  titleLabel?: string;
  requiresApproval?: boolean;
  boostMultiplier?: number;
}

export interface RewardRedemptionRequest {
  id: string;
  schoolId: string;
  userId: string;
  studentName: string;
  gradeRoom?: string;
  itemId: string;
  itemTitleTh: string;
  costGems: number;
  category: RewardItem['category'];
  status: 'pending' | 'approved' | 'rejected';
  requestedAt: string;
  reviewedBy?: string;
  reviewedAt?: string;
  teacherNote?: string;
}

export interface CharacterSkin {
  id: string;
  nameTh: string;
  nameEn: string;
  colorJacket: number;
  colorPants: number;
  colorHat: number;
  colorBackpack: number;
  speedMultiplier: number;
  previewColor: string;
}

export interface RoomClassmate {
  id: string;
  name: string;
  score: number;
  chestsOpened: number;
  alive: boolean;
  x: number;
  z: number;
  avatarUrl: string;
  status: string;
}

export interface TournamentParticipant {
  id: string;
  name: string;
  role: 'student' | 'teacher';
  avatarUrl: string;
  score: number;
  isReady: boolean;
  chestsOpened?: number;
}

export interface BattleTournamentRoom {
  id: string;
  roomCode: string;
  roomName: string;
  hostTeacherId: string;
  hostTeacherName: string;
  subject: string;
  gradeLevel: string;
  durationMinutes: number;
  status: 'waiting' | 'in_progress' | 'completed';
  participants: TournamentParticipant[];
  createdAt: string;
}


export interface PeriodAttendanceRecord {
  id: string;
  schoolId?: string;
  courseId: string;
  courseCode: string;
  periodNumber: number; // e.g. 1, 2, 3...
  timeSlot: string; // e.g. "08:30 - 09:20"
  date: string;
  studentId: string;
  status: 'present' | 'late' | 'absent' | 'excused';
  recordType?: 'check_in' | 'check_out'; // เช็คอินเข้าคาบ หรือ เช็คเอาท์เลิกคาบ
  actualCheckInTime?: string;
  actualCheckOutTime?: string;
  graceMinutes?: number;
  flexReason?: string;
  verifiedByTeacherId: string;
  verifiedByTeacherName: string;
  checkMethod: 'student_mobile' | 'teacher_proxy' | 'qr_code';
  remarks?: string;
}

export interface PortfolioItem {
  id: string;
  schoolId?: string;
  ownerId: string;
  ownerRole: 'student' | 'teacher';
  ownerName: string;
  title: string;
  category: 'academic' | 'competition' | 'activity' | 'pa_research' | 'teaching_media' | 'certificate';
  year: string;
  description: string;
  imageUrl?: string;
  attachmentName?: string;
  skills: string[];
  certifiedBySchool: boolean;
  scoreBonus?: number;
}

// 1. Timetable / Schedule Management
export type DayOfWeek = 'mon' | 'tue' | 'wed' | 'thu' | 'fri';

export interface SchoolPeriodTime {
  periodNumber: number;
  startTime: string;
  endTime: string;
  isBreak?: boolean;
  labelTh?: string;
  labelEn?: string;
}

export type TimetablePresetColor =
  | 'sky'
  | 'blue'
  | 'indigo'
  | 'purple'
  | 'pink'
  | 'rose'
  | 'orange'
  | 'amber'
  | 'lime'
  | 'emerald'
  | 'teal'
  | 'cyan';

export type TimetableColorTag = TimetablePresetColor | (string & {});

export interface TimetableSlot {
  id: string;
  schoolId?: string;
  academicYear?: string;
  semester?: string;
  dayOfWeek: DayOfWeek;
  periodNumber: number; // 1 to 12+
  startTime: string; // e.g. "08:30"
  endTime: string; // e.g. "09:20"
  courseCode: string; // e.g. "TH301"
  courseTitleTh: string;
  courseTitleEn: string;
  teacherName: string;
  coTeacherName?: string;
  room: string;
  classRoom: string; // e.g. "ห้อง 401 (วิทย์-คณิต)", "ห้อง 402"
  colorTag: TimetableColorTag;
  courseId?: string;
  credits?: number;
  totalSemesterHours?: number;
}

export interface TimetableDayOverride {
  id: string;
  schoolId: string;
  date: string;
  isClosed: boolean;
  substituteForWeekday: DayOfWeek | null;
  effectiveSlotIds: string[];
  reason: string;
  createdBy: string | null;
  approvedAt: string | null;
  updatedAt: string;
}

// 2. Behavior Points & SDQ
export interface BehaviorRecord {
  id: string;
  schoolId?: string;
  studentId: string;
  studentName: string;
  studentRoom: string;
  date: string;
  type: 'merit' | 'demerit';
  points: number; // +10 or -5
  category: string;
  notes: string;
  recordedBy: string;
}

export interface SdqAssessment {
  id: string;
  schoolId?: string;
  studentId: string;
  studentName: string;
  studentRoom: string;
  assessorType: 'teacher' | 'parent' | 'student';
  assessorName: string;
  academicYear: string;
  semester: string;
  emotionalScore: number; // 0-10
  conductScore: number; // 0-10
  hyperactivityScore: number; // 0-10
  peerScore: number; // 0-10
  prosocialScore: number; // 0-10 (Strength)
  totalDifficultiesScore: number; // sum of 4 risk scores (0-40)
  overallStatus: 'normal' | 'risk' | 'problem';
  date: string;
  notes?: string;
}

// 3. School Infirmary & Health
export type InfirmaryCategory = 'fever' | 'stomach' | 'injury' | 'headache' | 'allergy' | 'other';
export type InfirmaryStatus = 'resting' | 'discharged' | 'sent_home' | 'hospital';

export interface InfirmaryVisit {
  id: string;
  schoolId?: string;
  studentId: string;
  studentName: string;
  gradeRoom: string;
  visitDate: string;
  visitTime: string;
  temperature: number; // e.g. 37.8
  symptoms: string;
  category: InfirmaryCategory;
  treatment: string;
  medicationDispensed?: string;
  bedNumber?: string;
  status: InfirmaryStatus;
  recordedByNurse: string;
  parentNotified: boolean;
  notes?: string;
}

export type PickupPassType = 'regular_delegate' | 'early_dismissal' | 'infirmary_pickup';
export type PickupPassStatus = 'active' | 'verified' | 'cancelled' | 'expired';

export interface ParentPickupPass {
  id: string;
  schoolId: string;
  studentId: string;
  studentIdNumber?: string;
  studentName: string;
  gradeRoom: string;
  passCode: string;
  pickupType: PickupPassType;
  delegateName: string;
  delegateRelation: string;
  delegatePhone: string;
  reason?: string;
  pickupDate: string; // YYYY-MM-DD
  validUntil: string; // ISO string
  status: PickupPassStatus;
  createdByUserId: string;
  createdByName: string;
  createdAt: string;
  verifiedAt?: string;
  verifiedByUserId?: string;
  verifiedByName?: string;
  verifiedLocation?: 'gate' | 'infirmary' | 'homeroom';
  verificationNote?: string;
}

export type ExamRemediationType = 'makeup_class' | 'assignment_credit' | 'medical_waiver';
export type ExamRemediationStatus = 'pending' | 'approved' | 'rejected';

export interface ExamRemediationLog {
  id: string;
  schoolId: string;
  studentId: string;
  courseId: string;
  courseCode?: string;
  courseTitleTh?: string;
  remediationType: ExamRemediationType;
  creditedHours: number;
  activityTitle: string;
  notes?: string;
  completedDate: string; // YYYY-MM-DD
  status: ExamRemediationStatus;
  recordedByUserId: string;
  recordedByName: string;
  approvedByName?: string;
  createdAt: string;
}

// 4. Homework & Assignment Submission
export interface HomeworkSubmission {
  id: string;
  schoolId?: string;
  assignmentId: string;
  assignmentTitle: string;
  courseCode: string;
  courseTitleTh: string;
  studentId: string;
  studentName: string;
  studentRoom: string;
  dueDate: string;
  submittedAt?: string;
  status: 'submitted' | 'late' | 'pending' | 'graded';
  fileAttachment?: {
    name: string;
    size: string;
    type: string;
  };
  textSubmission?: string;
  score?: number;
  maxScore: number;
  teacherFeedback?: string;
  gradedAt?: string;
  gradedBy?: string;
}

export type LabSubjectCategory = 'chemistry' | 'math' | 'english' | 'computer' | 'thai' | 'social';

export interface LabChemicalItem {
  id: string;
  nameTh: string;
  nameEn: string;
  formula: string;
  color: string;
  state: 'liquid' | 'solid' | 'gas';
  ph?: number;
  hazard?: string;
  descriptionTh: string;
}

export interface LabSimulationQuest {
  id: string;
  schoolId?: string;
  subject: LabSubjectCategory;
  titleTh: string;
  titleEn: string;
  gradeLevel: string;
  conceptTh: string;
  conceptEn?: string;
  difficulty: 'easy' | 'medium' | 'hard';
  scenarioTh: string;
  scenarioEn?: string;
  targetGoalTh: string;
  goalTh?: string;
  goalEn?: string;
  availableItems: LabChemicalItem[];
  correctItemIds: string[];
  requiredTool?: 'none' | 'burner' | 'stirrer';
  requiresHeating?: boolean;
  requiresStirring?: boolean;
  successTitleTh: string;
  successDescTh: string;
  successDescEn?: string;
  successMessageTh?: string;
  successMessageEn?: string;
  successProductColor: string;
  resultingColor?: string;
  successAnimation: 'bubbling_glow' | 'golden_crystal' | 'rocket_orbit' | 'gourmet_dish' | 'robot_dance' | 'lotus_aura' | 'world_discovery';
  failTitleTh: string;
  failDescTh: string;
  failDescEn?: string;
  failAnimation: 'lab_explosion' | 'rocket_crash' | 'burnt_food' | 'short_circuit' | 'banana_slip' | 'lost_explorer';
  scientificExplanationTh: string;
  expReward: number;
  gemReward: number;
  createdByTeacherName?: string;
}

export interface CompetencyDimension {
  id: string;
  nameTh: string;
  nameEn: string;
  score: number;
  benchmark: number;
  status: 'mastered' | 'proficient' | 'developing' | 'needs_support';
  color: string;
}

export interface StudentWeaknessDiagnostic {
  id: string;
  studentId: string;
  studentName: string;
  subject: string;
  topicTh: string;
  accuracyRate: number;
  rootCauseTh: string;
  recommendedActionTh: string;
  microQuests: {
    questionTh: string;
    options: string[];
    correctIndex: number;
    explanationTh: string;
  }[];
  isResolved: boolean;
}

export interface HallOfFameTrophy {
  id: string;
  trophyType: 'grand_champion' | 'master_chemist' | 'orbital_astronaut' | 'eduarena_mvp';
  titleTh: string;
  titleEn: string;
  recipientStudentId: string;
  recipientName: string;
  studentRoom: string;
  avatarUrl: string;
  achievedDate: string;
  certificateCode: string;
  descriptionTh: string;
  primaryColor: string;
  materialName: string;
  pointsEarned: number;
}

export interface AtRiskStudentForecast {
  studentId: string;
  studentName: string;
  studentRoom: string;
  riskLevel: 'high' | 'moderate' | 'low';
  attendanceRate: number;
  homeworkCompletionRate: number;
  midtermAverageScore: number;
  sdqRiskStatus: 'normal' | 'risk' | 'problem';
  predictedOutcome: 'เสี่ยง มส. (เวลาเรียนไม่พอ)' | 'เสี่ยง ร. (งานค้างส่ง)' | 'เสี่ยงเกรดตกต่ำกว่าเกณฑ์' | 'ปกติ';
  earlyInterventionActions: {
    id: string;
    actionType: 'parent_alert' | 'counselor_meeting' | 'remedial_task';
    titleTh: string;
    status: 'pending' | 'in_progress' | 'completed';
    sentAt?: string;
  }[];
}

// 5. Daily Study Streaks, Season Battle Pass & Classroom Perks
export interface ClassroomPerk {
  id: string;
  titleTh: string;
  titleEn: string;
  costTokens: number;
  category: 'homework_pass' | 'seat_choice' | 'coop_coupon' | 'teacher_hint' | 'music_dj';
  descriptionTh: string;
  stock: number;
  iconName: string;
  redeemedCount: number;
}

export interface SeasonPassTier {
  level: number;
  requiredXp: number;
  freeRewardTh: string;
  premiumRewardTh: string;
  isUnlocked: boolean;
  isClaimed: boolean;
}

export interface DailyMicroQuest {
  id: string;
  date: string;
  subject: string;
  questionTh: string;
  options: string[];
  correctIndex: number;
  explanationTh: string;
  rewardTokens: number;
  rewardXp: number;
}

// 6. Cooperative Boss Raid (Team Peer-Tutoring)
export interface RaidPartyMember {
  id: string;
  name: string;
  avatarUrl: string;
  roleTitle: string; // e.g. "แนวหน้าคำนวณ", "จอมเวทไวยากรณ์", "วิศวกรซ่อมแซม"
  hasAnswered: boolean;
  damageDealt: number;
  isHelping: boolean;
}

export interface RaidParty {
  id: string;
  partyName: string;
  totalDamage: number;
  members: RaidPartyMember[];
  comboMultiplier: number;
}

export interface BossRaidConfig {
  id: string;
  bossNameTh: string;
  bossTitleTh: string;
  bossMaxHp: number;
  bossCurrentHp: number;
  subject: string;
  topicTh: string;
  timeRemainingSeconds: number;
  status: 'waiting' | 'in_battle' | 'defeated' | 'time_out';
  activeQuestion: {
    id: string;
    questionTh: string;
    options: string[];
    correctIndex: number;
    explanationTh: string;
    baseDamage: number;
  };
}

// 7. AI Socratic Voice & Chat Tutor + Teacher Insight
export interface SocraticChatMessage {
  id: string;
  sender: 'student' | 'socratic_tutor';
  textTh: string;
  timestamp: string;
  scaffoldingHint?: string;
  followUpPrompt?: string;
  audioPlaying?: boolean;
}

export interface TeacherStruggleInsight {
  id: string;
  subject: string;
  topicTh: string;
  studentStrugglePercent: number; // e.g. 34%
  questionCount: number;
  commonMisconceptionTh: string;
  suggestedLessonPlanTh: string;
  generatedAt: string;
}

// 8. Real-World Snap & Solve Quests
export interface RealWorldSnapQuest {
  id: string;
  subject: 'biology' | 'math' | 'physics' | 'english' | 'social';
  titleTh: string;
  titleEn: string;
  scenarioTh: string;
  instructionTh: string;
  exampleObjectTh: string;
  rewardXp: number;
  rewardTokens: number;
  status: 'available' | 'submitted' | 'verified';
  submittedPhotoUrl?: string;
  aiVerificationResult?: {
    identifiedObject: string;
    confidencePercent: number;
    feedbackTh: string;
    isPass: boolean;
  };
}

// 9. Admin <-> Super Admin Urgent Coordination Chat & Official Mail Desk
export interface AdminCoordinationAttachment {
  id: string;
  name: string;
  size: number;
  mimeType: string;
  dataUrl: string;
}

export interface AdminCoordinationMessage {
  id: string;
  schoolId: string;
  schoolName: string;
  senderRole: 'admin' | 'super_admin';
  senderName: string;
  senderEmail: string;
  channelType: 'chat' | 'letter';
  priority: 'urgent' | 'high' | 'normal';
  subject: string;
  body: string;
  attachments: AdminCoordinationAttachment[];
  status: 'open' | 'acknowledged' | 'resolved';
  readByAdmin: boolean;
  readBySuperAdmin: boolean;
  createdAt: string;
}

// 10. Imported User Login Credentials Tracking
export interface ImportedUserCredential {
  id: string;
  schoolId: string;
  role: 'student' | 'teacher';
  personCode: string;
  fullName: string;
  email: string;
  username: string;
  initialPassword: string;
  createdAt: string;
}

// 11. Central Exam Bank & School Licensing Marketplace (8 Learning Strands)
export interface CentralExamPack {
  id: string;
  titleTh: string;
  titleEn: string;
  strand: LearningStrandId;
  gradeLevel: string;
  descriptionTh: string;
  pricingType: 'free' | 'paid';
  priceThb: number;
  status: 'draft' | 'published';
  questions: QuizQuestion[];
  questionCount?: number;
  createdBy: string;
  publishedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SchoolExamEntitlement {
  id: string;
  schoolId: string;
  packId: string;
  claimType: 'free' | 'purchased';
  amountPaidThb: number;
  paymentMethod: 'free' | 'promptpay' | 'invoice';
  claimedBy: string;
  claimedAt: string;
  slipUrl?: string; // แนบสลิปหลักฐานการโอน 100% (บังคับสำหรับชุดข้อสอบที่สั่งซื้อ)
  slipAttachedAt?: string;
  auditStatus?: 'pending_audit' | 'verified' | 'revoked'; // โมเดลที่ 2: ปลดล็อกทันที + Super Admin ตรวจสอบสลิปย้อนหลัง
  verifiedAt?: string;
  verifiedBy?: string;
  revokedAt?: string;
  revokedBy?: string;
  revocationReason?: string;
}

// 12. Central Exam Bank Payment & PromptPay Settings (Requirement 2)
export interface CentralExamPaymentSettings {
  promptPayId: string;
  promptPayType: 'phone' | 'national_id' | 'tax_id' | 'e_wallet';
  accountName: string;
  bankName: string;
  accountNumber?: string;
  qrImageUrl: string; // Base64 Data URL or public image URL uploaded by Super Admin
  transferInstructions: string;
  notes?: string;
  enablePromptPay: boolean;
  enableInvoice: boolean;
  lastUpdated: string;
  updatedBy: string;
}

// 13. Multi-Tenant SaaS Feature Flags, Leveled Packages, Audit Logs & Campus Workflows
export type PackageLevelId = 'level_1' | 'level_2' | 'level_3' | 'level_4';
export type SchoolTier = PackageLevelId | 'small' | 'standard' | 'enterprise';

export type PackageFeatureCategoryId =
  | 'academics'
  | 'student_care'
  | 'finance_portal'
  | 'learning_games'
  | 'ai_suite';

export type SchoolFeatureFlagKey =
  | 'students'
  | 'teachers'
  | 'courses'
  | 'timetable'
  | 'gradebook'
  | 'homework'
  | 'announcements'
  | 'student_id_cards'
  | 'attendance'
  | 'mobile_checkin'
  | 'behavior_sdq'
  | 'infirmary'
  | 'portfolio'
  | 'parent_portal'
  | 'lms_classroom'
  | 'central_exam_hub'
  | 'executive_warning'
  | 'subject_labs'
  | 'games_3d'
  | 'boss_raid'
  | 'study_streak'
  | 'school_farm'
  | 'hall_of_fame'
  | 'ai_diagnostic'
  | 'socratic_tutor'
  | 'realworld_quests'
  | 'career_quest'
  | 'school_operations';

export type GameControlId =
  | 'school_farm'
  | 'meteor_blaster'
  | 'concept_match'
  | 'word_builder'
  | 'chrono_sort'
  | 'arena_1v1'
  | 'battle_royale_3d'
  | 'live_room'
  | 'boss_raid'
  | 'subject_labs'
  | 'study_streak'
  | 'hall_of_fame';

export type CustomMenuLabelsMap = Record<string, { th?: string; en?: string }>;

export interface SchoolFeatureFlags extends Record<SchoolFeatureFlagKey, boolean> {
  tier: SchoolTier;
  allowStudentsAi: boolean;
  autoDeleteSelfiesAfterCheckout?: boolean;
  selfieRetentionAfterCheckoutMinutes?: number;
  schoolStartTime?: string;
  lateCutoffTime?: string;
  absenceCutoffTime?: string;
  checkoutStartTime?: string;
  absenceAlertGraceMinutes?: number;
  autoNotifyParentOnAbsent?: boolean;
  autoNotifyMissingCheckinAfterCutoff?: boolean;
  autoNotifyParentsMissingCheckin?: boolean;
  consecutiveAbsenceAlertDays?: number;
  safeCheckoutAlertEnabled?: boolean;
  autoNotifyParentOnCheckout?: boolean;
  checkoutAlertGraceMinutes?: number;
  examEligibilityWarningThresholdPercent?: number;
  autoNotifyExamEligibilityRisk?: boolean;
  parentPickupPassEnabled?: boolean;
  requirePickupPassForEarlyExit?: boolean;
  msRemediationEnabled?: boolean;
  autoNotifyParentOnRemediation?: boolean;
  academicRiskWarningEnabled?: boolean;
  academicRiskMissingAssignmentsThreshold?: number;
  academicRiskMinScorePercent?: number;
  autoNotifyAcademicRisk?: boolean;
  homeroomDigestEnabled?: boolean;
  homeroomDigestTime?: string;
  autoSendHomeroomDigest?: boolean;
  gameControls?: Partial<Record<GameControlId, boolean>>;
  customMenuLabels?: CustomMenuLabelsMap;
}

export interface PackageLevelConfig {
  id: PackageLevelId;
  levelNumber: 1 | 2 | 3 | 4;
  nameTh: string;
  nameEn: string;
  audienceTh: string;
  audienceEn: string;
  descriptionTh: string;
  yearlyPriceThb: number;
  monthlyPriceThb: number;
  maxStudents: number;
  isAvailable: boolean;
  highlightBadgeTh?: string;
  features: Record<SchoolFeatureFlagKey, boolean>;
}

export interface SchoolPackagePurchaseOrder {
  id: string;
  schoolId: string;
  schoolName: string;
  targetLevel: PackageLevelId;
  targetLevelNameTh: string;
  billingCycle: 'monthly' | 'yearly';
  listPriceThb: number;
  promoCode?: string;
  discountThb: number;
  finalAmountThb: number;
  paymentMethod: 'promptpay' | 'invoice';
  slipUrl?: string;
  transferNote?: string;
  requestedByName: string;
  requestedByEmail?: string;
  status: 'pending' | 'approved' | 'rejected';
  reviewNote?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  schoolId: string;
  timestamp: string;
  actorName: string;
  actorRole: UserRole;
  actionType:
    | 'grade_update'
    | 'academic_period_update'
    | 'invoice_slip_submitted'
    | 'invoice_slip_approved'
    | 'invoice_slip_rejected'
    | 'course_delete'
    | 'course_delete_batch'
    | 'student_delete'
    | 'enrollment_cancel'
    | 'feature_flags_update'
    | 'intervention_logged'
    | 'consent_created'
    | 'quiz_grade_sync'
    | 'selfie_photo_cleanup'
    | 'absence_alert_sweep'
    | 'safe_checkout_sweep'
    | 'exam_eligibility_alert'
    | 'pickup_pass_created'
    | 'pickup_pass_verified'
    | 'ms_remediation_logged'
    | 'academic_risk_alert'
    | 'homeroom_digest_sent'
    | 'sensitive_data_view'
    | 'emergency_sos'
    | 'sensitive_data_export'
    | 'pdpa_consent_updated'
    | 'auto_backup_run'
    | 'auto_backup_policy_update'
    | 'system_setting';
  targetLabel: string;
  details: string;
}

export interface RiskInterventionRecord {
  id: string;
  schoolId: string;
  studentId: string;
  studentName: string;
  interventionType: 'home_visit' | 'parent_meeting' | 'remedial_plan' | 'follow_up_14d';
  titleTh: string;
  notes: string;
  ownerName: string;
  followUpDate: string;
  status: 'planned' | 'in_progress' | 'completed';
  createdAt: string;
}

export interface ConsentForm {
  id: string;
  schoolId: string;
  titleTh: string;
  descriptionTh: string;
  eventDate: string;
  dueDate: string;
  targetRoom: string; // 'all' or specific room
  createdBy: string;
  createdAt: string;
}

export interface ConsentResponse {
  id: string;
  schoolId: string;
  formId: string;
  studentId: string;
  studentName: string;
  decision: 'approved' | 'declined';
  parentName: string;
  note?: string;
  respondedAt: string;
}

export interface AdaptivePracticeTopic {
  subject: string;
  subjectName?: string;
  topicTh: string;
  studentName?: string;
  score?: number;
  targetTab?: 'socratic_tutor' | 'ai_diagnostic';
}

// 14. Career Quest AI (เส้นทางสู่อาชีพในฝัน)
export type CareerEducationStage = 'primary' | 'middle' | 'high';

export type CareerSubjectKey =
  | 'math'
  | 'science'
  | 'thai'
  | 'english'
  | 'social'
  | 'computer'
  | 'arts'
  | 'health';

export interface CareerKeySubjectReq {
  subjectKey: CareerSubjectKey;
  labelTh: string;
  labelEn: string;
  targetScore: number; // 0-100
  importance: 'core' | 'supporting';
  reasonTh: string;
}

export interface CareerQuestTask {
  id: string;
  tier: 'daily_weekly' | 'portfolio' | 'roleplay';
  titleTh: string;
  titleEn: string;
  descriptionTh: string;
  targetAppTab?: string;
  expReward: number;
  gemsReward: number;
  skillTag?: string;
  isAiGenerated?: boolean;
}

export type CurriculumMissionType =
  | 'quiz'
  | 'lab'
  | 'homework'
  | 'attendance'
  | 'portfolio'
  | 'cooperative'
  | 'ai_tutor';

export interface CurriculumMission {
  id: string;
  schoolId?: string;
  titleTh: string;
  descriptionTh: string;
  gradeLevel: string;
  subject: string;
  learningStrandId?: LearningStrandId;
  missionType: CurriculumMissionType;
  targetAppTab?: string;
  targetScore: number;
  expReward: number;
  gemsReward: number;
  skillTags: string[];
  isPublished: boolean;
  startsAt?: string;
  endsAt?: string;
}

export interface CurriculumMissionProgress {
  missionId: string;
  userId: string;
  studentId?: string;
  studentName?: string;
  status: 'not_started' | 'in_progress' | 'pending_review' | 'completed';
  score: number;
  attempts: number;
  completedAt?: string;
  submittedAt?: string;
  submissionNote?: string;
  reviewedBy?: string;
  rewardClaimedAt?: string;
  evidenceUrls: string[];
  teacherComment?: string;
}

export interface CareerProfile {
  id: string;
  titleTh: string;
  titleEn: string;
  category: 'medical' | 'tech' | 'education' | 'creative' | 'business' | 'culinary' | 'aviation' | 'science' | 'social';
  taglineTh: string;
  taglineEn: string;
  targetGpax: number;
  unlockableTitleTh: string;
  unlockableTitleEn: string;
  keySubjects: CareerKeySubjectReq[];
  roadmaps: Record<CareerEducationStage, string>;
  roadmapsEn?: Record<CareerEducationStage, string>;
  examFocusHighTh: string;
  quests: CareerQuestTask[];
  isCustomAi?: boolean;
}

export interface CareerVibeQuizQuestion {
  id: string;
  questionTh: string;
  questionEn: string;
  options: {
    id: string;
    labelTh: string;
    labelEn: string;
    traitTag: string;
    recommendedCategories: CareerProfile['category'][];
  }[];
}

export interface CareerVibeQuizAnswer {
  questionId: string;
  questionTh: string;
  selectedOptionId: string;
  selectedLabelTh: string;
  traitTag: string;
}

export interface CareerVibeMatch {
  career: CareerProfile;
  matchPercent: number;
  reasonTh: string;
  reasonEn?: string;
}

export interface CareerRoleplayChoice {
  id: string;
  labelTh: string;
  skillHint?: string;
}

export interface CareerRoleplaySkillScores {
  analytical: number;
  communication: number;
  empathy: number;
  problemSolving: number;
}

export interface CareerRoleplayTurn {
  turnNumber: number;
  sceneTitleTh: string;
  situationTh: string;
  npcDialogueTh: string;
  turnFeedbackTh?: string;
  chosenLabelTh?: string;
  choices: CareerRoleplayChoice[];
  isCompleted: boolean;
  skillScores?: CareerRoleplaySkillScores;
  summaryFeedbackTh?: string;
}

export interface CareerCoachMessage {
  id: string;
  sender: 'student' | 'coach';
  textTh: string;
  actionStepsTh?: string[];
  encouragedTab?: string;
  timestamp: string;
  isAiGenerated?: boolean;
}

export interface StudentCareerQuestState {
  schoolId: string;
  userId: string;
  studentId?: string;
  studentName: string;
  gradeLevel?: string;
  activeCareerId: string | null;
  pinnedCareers: CareerProfile[]; // up to 3 pinned careers for comparison without losing EXP
  vibeQuizAnswers: CareerVibeQuizAnswer[];
  vibeMatches: CareerVibeMatch[];
  completedQuestIds: string[];
  roleplayRunsCount: number;
  latestRoleplaySkills?: CareerRoleplaySkillScores;
  coachMessages: CareerCoachMessage[];
  careerExp: number;
  unlockedTitles: string[];
  equippedCareerTitle?: string;
  shareWithTeachersAndParents: boolean;
  lastReadinessPercent?: number;
  lastReadinessLevel?: string;
  updatedAt: string;
}

// 15. School HR Duty Roster & Support Operations (Library, Assets, Admissions)
export interface TeacherDutyShift {
  id: string;
  schoolId: string;
  date: string; // YYYY-MM-DD
  shiftNameTh: string; // e.g. เวรประตูหน้าเช้า, เวรโรงอาหาร, เวรรักษาการณ์กลางวัน
  locationTh: string;
  roleInShift: 'head' | 'gate' | 'canteen' | 'guard';
  teacherId: string;
  teacherName: string;
  timeRange: string; // e.g. 07:00 - 08:30
  status: 'scheduled' | 'checked_in' | 'swapped';
  notes?: string;
  updatedAt: string;
}

export interface LibraryBook {
  id: string;
  schoolId: string;
  isbn: string;
  title: string;
  author: string;
  category: string;
  shelfCode: string;
  totalCopies: number;
  availableCopies: number;
  updatedAt: string;
}

export interface LibraryLoan {
  id: string;
  schoolId: string;
  bookId: string;
  bookTitle: string;
  borrowerType: 'student' | 'teacher';
  borrowerId: string;
  borrowerName: string;
  borrowedAt: string; // YYYY-MM-DD
  dueAt: string; // YYYY-MM-DD
  returnedAt?: string;
  status: 'borrowed' | 'returned' | 'overdue';
  notes?: string;
}

export interface SchoolAsset {
  id: string;
  schoolId: string;
  assetCode: string;
  name: string;
  category: 'education' | 'computer' | 'office' | 'building' | 'other';
  location: string;
  custodianName: string;
  acquiredDate: string;
  unitValue: number;
  quantity: number;
  condition: 'normal' | 'damaged' | 'repairing' | 'disposed';
  notes?: string;
  updatedAt: string;
}

export interface AdmissionApplicant {
  id: string;
  schoolId: string;
  applicationNo: string;
  academicYear: string;
  prefixTh: string;
  firstNameTh: string;
  lastNameTh: string;
  nationalId?: string;
  dateOfBirth: string;
  gender: 'male' | 'female' | 'other';
  applyingGradeLevel: string;
  programTrack?: string;
  previousSchool?: string;
  guardianName: string;
  guardianPhone: string;
  examScore?: number;
  documentsComplete: boolean;
  status: 'applied' | 'exam_scheduled' | 'passed' | 'waitlist' | 'rejected' | 'enrolled';
  enrolledStudentId?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

// 16. PDPA Consent & Automated Cloud Backup
export type PdpaPurposeKey = 'health_sdq' | 'photo_attendance' | 'official_id_moe' | 'external_ai';
export type PdpaConsentStatus = 'granted' | 'withdrawn' | 'pending';

export interface StudentPdpaConsentRecord {
  id: string;
  schoolId: string;
  studentId: string;
  guardianName: string;
  guardianRelation: string;
  purposes: Record<PdpaPurposeKey, PdpaConsentStatus>;
  consentDate: string;
  note?: string;
  updatedBy: string;
  updatedAt: string;
}

export interface BackupScheduleConfig {
  schoolId: string; // 'all' or specific schoolId
  enabled: boolean;
  frequency: 'daily' | 'weekly';
  dayOfWeek: number; // 0 (Sunday) - 6 (Saturday)
  runHourUtc: number; // 0-23
  retentionCount: number; // e.g. 7, 14, 30
  includeStorage: boolean;
  lastRunAt?: string | null;
  lastRunStatus?: 'success' | 'failed' | 'never';
  lastRunMessage?: string | null;
  updatedBy?: string;
  updatedAt: string;
}

export interface BackupSnapshotRecord {
  id: string;
  schoolId: string;
  scopeType: 'school' | 'system';
  triggerType: 'scheduled' | 'manual';
  createdAt: string;
  createdBy: string;
  sizeBytes: number;
  sha256: string;
  tableCounts: Record<string, number>;
  storageFilesCount: number;
  status: 'ready' | 'failed';
  notes?: string;
}

// 17. Tuition Billing, Official e-Receipt & PromptPay Auto-Verify
export type PromptPayTargetType = 'phone' | 'national_id' | 'tax_id' | 'e_wallet';
export type TuitionInvoiceStatus = 'pending' | 'verifying' | 'paid' | 'overdue' | 'cancelled';
export type TuitionPaymentChannel = 'promptpay_qr' | 'promptpay_gateway' | 'bank_transfer' | 'cash';

export interface TuitionFeeLineItem {
  id: string;
  labelTh: string;
  amount: number;
}

export interface TuitionFeeStructure {
  id: string;
  schoolId: string;
  titleTh: string;
  academicYear: string;
  semester: string;
  gradeLevel: string; // 'all' or specific grade e.g. 'ป.1', 'ม.1'
  lineItems: TuitionFeeLineItem[];
  totalAmount: number;
  promptpayTarget: string;
  promptpayTargetType: PromptPayTargetType;
  promptpayAccountName: string;
  dueDate: string; // YYYY-MM-DD
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TuitionInvoice {
  id: string;
  schoolId: string;
  feeStructureId?: string;
  invoiceNo: string;
  studentId: string;
  studentIdNumber?: string;
  studentName: string;
  gradeRoom: string;
  academicYear: string;
  semester: string;
  titleTh: string;
  lineItems: TuitionFeeLineItem[];
  discountAmount: number;
  totalAmount: number;
  paidAmount: number;
  dueDate: string;
  status: TuitionInvoiceStatus;
  promptpayTarget: string;
  promptpayTargetType: PromptPayTargetType;
  promptpayAccountName: string;
  promptpayPayload: string;
  paymentRef?: string;
  paymentChannel?: TuitionPaymentChannel;
  paidAt?: string;
  receiptNo?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface TuitionReceipt {
  id: string;
  schoolId: string;
  invoiceId: string;
  receiptNo: string; // REC-YYYYMM-XXXX
  studentId: string;
  studentName: string;
  gradeRoom: string;
  payerName: string;
  amountPaid: number;
  paymentChannel: TuitionPaymentChannel;
  transRef: string;
  verificationMethod: 'promptpay_auto' | 'gateway_webhook' | 'admin_manual';
  verificationDigest: string;
  issuedByName: string;
  issuedAt: string;
}

// 18. Teacher-Parent Direct Chat (Office Hours) & Appointments
export type WeekdayCode = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';

export interface TeacherOfficeHoursPolicy {
  id: string;
  schoolId: string;
  teacherId: string;
  teacherName: string;
  allowedDays: WeekdayCode[];
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  allowQueueOutsideHours: boolean;
  autoReplyTh: string;
  vacationMode: boolean;
  updatedAt: string;
}

export interface ParentTeacherThread {
  id: string;
  schoolId: string;
  studentId: string;
  studentName: string;
  gradeRoom: string;
  teacherId: string;
  teacherName: string;
  parentName: string;
  subjectTh: string;
  lastMessagePreview: string;
  lastMessageAt: string;
  unreadForTeacher: number;
  unreadForParent: number;
  createdAt: string;
}

export interface ParentTeacherMessage {
  id: string;
  threadId: string;
  schoolId: string;
  studentId: string;
  senderRole: 'teacher' | 'admin' | 'parent';
  senderName: string;
  body: string;
  deliveryStatus: 'delivered' | 'queued';
  queuedUntilLabel?: string;
  createdAt: string;
}

export type ParentAppointmentStatus = 'requested' | 'confirmed' | 'completed' | 'cancelled';

export interface ParentAppointment {
  id: string;
  schoolId: string;
  studentId: string;
  studentName: string;
  gradeRoom: string;
  teacherId: string;
  teacherName: string;
  parentName: string;
  appointmentDate: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  meetingMode: 'in_person' | 'online_call' | 'phone';
  topic: string;
  notes?: string;
  locationOrLink?: string;
  status: ParentAppointmentStatus;
  createdAt: string;
  updatedAt: string;
}

// 19. Hardware Gate / Kiosk Bridge (RFID / Face Scan Terminals)
export type GateDeviceType = 'rfid' | 'face_scan' | 'qr_kiosk' | 'hybrid';

export interface SchoolGateDevice {
  id: string;
  schoolId: string;
  name: string;
  gateZone: string;
  deviceType: GateDeviceType;
  vendor?: string;
  keyPrefix: string;
  status: 'active' | 'disabled';
  lastHeartbeatAt?: string | null;
  lastIp?: string | null;
  firmwareVersion?: string;
  createdAt: string;
  updatedAt: string;
}

export interface KioskScanEvent {
  id: string;
  schoolId: string;
  deviceId: string;
  externalEventId: string;
  studentId?: string | null;
  studentIdNumber?: string;
  studentName?: string;
  scanIdentifier: string;
  deviceType: GateDeviceType;
  direction: 'check_in' | 'check_out';
  confidence?: number | null;
  attendanceStatus: string;
  attendanceRecordId?: string | null;
  capturedAt: string;
}

// 20. Comprehensive Organization HR, Compensation, Shifts, OT, Welfare, Funds, KPI Merit/Bonus & Payroll
export type HrPersonType = 'teacher' | 'student';
export type WageType = 'monthly' | 'daily';
export type OtRateType = 'workday_1_5x' | 'holiday_work_1x' | 'holiday_daily_2x' | 'holiday_ot_3x';
export type WelfareCategory =
  | 'medical'
  | 'dental'
  | 'glasses'
  | 'travel'
  | 'training'
  | 'child_edu'
  | 'wfh_equipment'
  | 'other';
export type PerformanceGrade = 'S' | 'A' | 'B' | 'C' | 'D';

export interface PositionPayBand {
  id: string;
  schoolId: string;
  positionTitle: string;
  jobLevelCode: string; // e.g. L1, L2, M1, C1
  department?: string;
  minSalary: number;
  maxSalary: number;
  defaultBaseSalary: number;
  positionAllowance: number;
  defaultBonusMonths: number;
  updatedAt: string;
}

export interface WorkShiftTemplate {
  id: string;
  schoolId: string;
  code: string;
  nameTh: string;
  nameEn: string;
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  breakMinutes: number;
  lateGraceMinutes: number;
  shiftAllowancePerDay: number;
  isNightShift: boolean;
  workDays: WeekdayCode[];
  colorTone?: 'blue' | 'emerald' | 'amber' | 'violet' | 'slate';
}

export interface ShiftAssignment {
  id: string;
  schoolId: string;
  personId: string;
  personType: HrPersonType;
  personName: string;
  shiftId: string;
  effectiveDate: string; // YYYY-MM-DD
  endDate?: string;
  notes?: string;
  updatedAt: string;
}

export interface EmployeeCompensationProfile {
  id: string;
  schoolId: string;
  personId: string;
  personType: HrPersonType;
  personCode: string;
  fullName: string;
  department: string;
  positionTitle: string;
  jobLevelCode?: string;
  employmentType: 'civil_servant' | 'government_employee' | 'school_employee' | 'contract';
  startWorkingDate?: string; // YYYY-MM-DD
  wageType: WageType;
  baseSalary: number; // monthly salary (or reference monthly base)
  dailyRate?: number; // used when wageType === 'daily'
  positionAllowance: number;
  livingAllowance: number; // ค่าครองชีพ / ค่าอาหาร
  transportAllowance: number; // ค่าเดินทาง / ค่าน้ำมัน
  attendanceBonusEligible: boolean;
  attendanceBonusAmount: number; // เบี้ยขยันรายเดือน
  bankName: string;
  bankAccountNo: string;
  taxId?: string;
  // Statutory & Voluntary Contributions / Deductions
  ssoEnabled: boolean;
  ssoRatePercent: number; // default 5%
  ssoWageCap: number; // default 15000 (or 17500)
  employerSsoRatePercent: number; // default 5%
  pvdEnabled: boolean; // กองทุนสำรองเลี้ยงชีพ (PVD) หรือ กบข.
  pvdEmployeePercent: number; // e.g. 3% - 15%
  pvdEmployerPercent: number; // e.g. 3% - 15%
  groupInsurancePlan?: string;
  groupInsuranceEmployeeCost: number;
  groupInsuranceEmployerCost: number;
  cooperativeOrLoanDeduction: number; // สหกรณ์ออมทรัพย์ / กยศ. / เงินกู้สวัสดิการ
  otherFixedDeductionLabel?: string;
  otherFixedDeductionAmount: number;
  annualWelfareLimit: number; // วงเงินสวัสดิการค่ารักษา/ทันตกรรม/ฝึกอบรมต่อปี
  annualLeaveQuotas: {
    sickDays: number;
    personalDays: number;
    vacationDays: number;
    otherDays: number;
  };
  updatedAt: string;
}

export interface OvertimeRequest {
  id: string;
  schoolId: string;
  personId: string;
  personType: HrPersonType;
  personName: string;
  department: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  hours: number;
  otRateType: OtRateType;
  multiplier: number; // 1.0 | 1.5 | 2.0 | 3.0
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  computedAmount: number;
  approvedBy?: string;
  approvedAt?: string;
  createdAt: string;
}

export interface WelfareClaim {
  id: string;
  schoolId: string;
  personId: string;
  personType: HrPersonType;
  personName: string;
  department: string;
  category: WelfareCategory;
  title: string;
  claimDate: string; // YYYY-MM-DD
  amount: number;
  receiptRef?: string;
  notes?: string;
  includeInNextPayroll: boolean;
  payrollMonthKey?: string; // YYYY-MM
  status: 'pending' | 'approved' | 'rejected' | 'paid';
  approvedBy?: string;
  approvedAt?: string;
  createdAt: string;
}

export interface EvaluationWeights {
  kpi: number; // default 50
  discipline: number; // default 20
  competency: number; // default 20
  teamwork: number; // default 10
}

export interface GradeMeritBand {
  grade: PerformanceGrade;
  minScore: number;
  labelTh: string;
  labelEn: string;
  raisePercentMin: number;
  raisePercentDefault: number;
  raisePercentMax: number;
  bonusMonthsDefault: number;
}

export interface MeritBonusPolicyConfig {
  schoolId: string;
  cycleLabel: string;
  weights: EvaluationWeights;
  gradeMatrix: GradeMeritBand[];
  totalRaiseBudget: number;
  totalBonusBudget: number;
  updatedAt: string;
}

export interface PerformanceEvaluationRecord {
  id: string;
  schoolId: string;
  cycleLabel: string;
  personId: string;
  personType: HrPersonType;
  personName: string;
  positionTitle: string;
  department: string;
  currentBaseSalary: number;
  kpiScore: number; // 0-100
  disciplineScore: number; // 0-100
  competencyScore: number; // 0-100
  teamworkScore: number; // 0-100
  totalScore: number; // weighted 0-100
  grade: PerformanceGrade;
  recommendedRaisePercent: number;
  approvedRaisePercent: number;
  recommendedBonusMonths: number;
  approvedBonusMonths: number;
  prorationMonths: number; // 1-12
  calculatedNewSalary: number;
  calculatedBonusAmount: number;
  salaryApplied: boolean;
  salaryAppliedAt?: string;
  includeBonusInMonthKey?: string;
  evaluatorName: string;
  remarks?: string;
  updatedAt: string;
}

export interface SalaryAdjustmentLog {
  id: string;
  schoolId: string;
  personId: string;
  personType: HrPersonType;
  personName: string;
  cycleLabel: string;
  effectiveDate: string;
  previousSalary: number;
  newSalary: number;
  raisePercent: number;
  bonusAmount: number;
  grade: PerformanceGrade;
  approvedBy: string;
  createdAt: string;
}

export interface PayrollLineItem {
  personId: string;
  personType: HrPersonType;
  personCode: string;
  fullName: string;
  positionTitle: string;
  department: string;
  employmentType: EmployeeCompensationProfile['employmentType'];
  bankName: string;
  bankAccountNo: string;
  // Attendance & Time Metrics
  workDaysCount: number;
  lateCount: number;
  absentDaysCount: number;
  unpaidLeaveDays: number;
  otHours: number;
  shiftDaysCount: number;
  // Earnings
  baseSalaryPay: number;
  positionAllowance: number;
  livingAndTransportAllowance: number;
  shiftAllowancePay: number;
  overtimePay: number;
  attendanceBonusPay: number;
  welfareReimbursementPay: number;
  bonusPay: number;
  otherEarnings: number;
  grossPay: number;
  // Deductions (Employee)
  ssoEmployee: number;
  pvdEmployee: number;
  withholdingTax: number;
  groupInsuranceEmployee: number;
  lateAndAbsenceDeduction: number;
  loanAndOtherDeductions: number;
  totalDeductions: number;
  // Net & Employer Cost
  netPay: number;
  ssoEmployer: number;
  pvdEmployer: number;
  groupInsuranceEmployer: number;
  totalEmployerCost: number;
  notes?: string;
}

export interface PayrollRunRecord {
  id: string;
  schoolId: string;
  monthKey: string; // YYYY-MM
  status: 'draft' | 'finalized' | 'paid';
  payDate: string; // YYYY-MM-DD
  lines: PayrollLineItem[];
  finalizedBy?: string;
  finalizedAt?: string;
  updatedAt: string;
}

export interface HrWorkspaceState {
  schoolId: string;
  positionBands: PositionPayBand[];
  shiftTemplates: WorkShiftTemplate[];
  shiftAssignments: ShiftAssignment[];
  compensationProfiles: EmployeeCompensationProfile[];
  overtimeRequests: OvertimeRequest[];
  welfareClaims: WelfareClaim[];
  meritPolicy: MeritBonusPolicyConfig;
  evaluations: PerformanceEvaluationRecord[];
  salaryAdjustmentLogs: SalaryAdjustmentLog[];
  payrollRuns: PayrollRunRecord[];
}




