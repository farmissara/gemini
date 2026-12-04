import type { AppLanguage, CustomMenuLabelsMap, OrganizationType, UserRole } from '../types';

export type BrandKey = 'baanpakkru' | 'orgverse';

export interface OrganizationTypeMeta {
  id: OrganizationType;
  labelTh: string;
  labelEn: string;
  shortTh: string;
  shortEn: string;
  descTh: string;
  descEn: string;
  examplesTh: string;
  defaultSchoolType: 'public' | 'private';
  recommendedHighlightsTh: string[];
  badgeClass: string;
}

export const ORGANIZATION_TYPE_META: Record<OrganizationType, OrganizationTypeMeta> = {
  school: {
    id: 'school',
    labelTh: 'โรงเรียน / สถานศึกษา',
    labelEn: 'School / Academy',
    shortTh: 'สถานศึกษา',
    shortEn: 'School',
    descTh: 'ครบชุดงานวิชาการ ปพ.1–ปพ.6, DMC, พอร์ทัลผู้ปกครอง, SDQ, ห้องพยาบาล และกิจกรรมเสริมทักษะ',
    descEn: 'Full K-12 academics, Pp.1-6 transcripts, parent portal, student care, and interactive labs.',
    examplesTh: 'โรงเรียนรัฐ/เอกชน, วิทยาลัย, โรงเรียนสาธิต',
    defaultSchoolType: 'public',
    recommendedHighlightsTh: ['ทะเบียน DMC & ปพ.1–6', 'พอร์ทัลผู้ปกครอง & SDQ', 'เช็คชื่อ QR·GPS & LMS'],
    badgeClass: 'bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-950/50 dark:text-blue-200 dark:border-blue-800',
  },
  company: {
    id: 'company',
    labelTh: 'บริษัทเอกชน / SME / องค์กร',
    labelEn: 'Company / Enterprise / SME',
    shortTh: 'บริษัท/SME',
    shortEn: 'Company',
    descTh: 'ลงเวลา GPS/Kiosk กะงาน OT เงินเดือน ภาษี/ประกันสังคม กองทุน สวัสดิการ ใบลา KPI โบนัส & อบรม HR',
    descEn: 'GPS/Kiosk attendance, shifts, OT, payroll, tax/SSO/provident fund, leave, KPI bonus & HR training.',
    examplesTh: 'บริษัทจำกัด, SME, สำนักงาน, ร้านค้าหลายสาขา',
    defaultSchoolType: 'private',
    recommendedHighlightsTh: ['ลงเวลา GPS·กะงาน & OT', 'เงินเดือน สวัสดิการ & กองทุน', 'ประเมิน KPI ปรับเงินเดือน & โบนัส'],
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-200 dark:border-emerald-800',
  },
  government: {
    id: 'government',
    labelTh: 'หน่วยงานราชการ / ท้องถิ่น / อปท.',
    labelEn: 'Government / Local Agency / NGO',
    shortTh: 'ราชการ/ท้องถิ่น',
    shortEn: 'Government',
    descTh: 'บริหารกำลังคน กอง/ฝ่าย ลงเวลาปฏิบัติราชการ GPS เวร/OT ใบลา ประเมินผลปฏิบัติงาน ครุภัณฑ์ & สารบรรณ',
    descEn: 'Public-sector workforce, bureaus/divisions, GPS timekeeping, duty/OT, e-leave, performance & asset registry.',
    examplesTh: 'เทศบาล, อบต., อบจ., กรม/กอง, มูลนิธิ',
    defaultSchoolType: 'public',
    recommendedHighlightsTh: ['ทะเบียนบุคลากร & กอง/ฝ่าย', 'ลงเวลา GPS · เวร/OT & ใบลา', 'ประเมินผลปฏิบัติงาน & ครุภัณฑ์'],
    badgeClass: 'bg-teal-50 text-teal-800 border-teal-200 dark:bg-teal-950/50 dark:text-teal-200 dark:border-teal-800',
  },
  training_center: {
    id: 'training_center',
    labelTh: 'สถาบันฝึกอบรม / กวดวิชา',
    labelEn: 'Training Center / Institute',
    shortTh: 'สถาบันอบรม',
    shortEn: 'Training',
    descTh: 'เน้นหลักสูตร ตารางรอบสอน วิทยากร เช็คชื่อ QR·GPS คลังข้อสอบ LMS บิล PromptPay & เกียรติบัตร',
    descEn: 'Focused on training cohorts, scheduling, instructors, QR/GPS check-in, LMS exams, billing & certificates.',
    examplesTh: 'ศูนย์ฝึกอบรมองค์กร, กวดวิชา, สถาบันทักษะอาชีพ',
    defaultSchoolType: 'private',
    recommendedHighlightsTh: ['หลักสูตร & ตารางรอบสอน', 'LMS · คลังข้อสอบ & วุฒิบัตร', 'เช็คชื่อ QR·GPS & PromptPay'],
    badgeClass: 'bg-indigo-50 text-indigo-800 border-indigo-200 dark:bg-indigo-950/50 dark:text-indigo-200 dark:border-indigo-800',
  },
};

export const VALID_ORGANIZATION_TYPES: OrganizationType[] = [
  'school',
  'company',
  'government',
  'training_center',
];

export function normalizeOrganizationType(value?: string | null): OrganizationType {
  if (value === 'training_center' || value === 'company' || value === 'government') {
    return value;
  }
  return 'school';
}

export function isNonSchoolOrganization(value?: OrganizationType | string | null): boolean {
  return normalizeOrganizationType(value) !== 'school';
}

export interface BrandIdentity {
  brandKey: BrandKey;
  brandName: string;
  brandNameTh: string;
  brandNameEn: string;
  subtitleTh: string;
  subtitleEn: string;
  heroEyebrowTh: string;
  heroEyebrowEn: string;
  heroHeadlineTh: string;
  heroHeadlineEn: string;
  heroBodyTh: string;
  heroBodyEn: string;
  documentTitleSuffixTh: string;
  documentTitleSuffixEn: string;
}

export const BRAND_IDENTITIES: Record<BrandKey, BrandIdentity> = {
  baanpakkru: {
    brandKey: 'baanpakkru',
    brandName: 'BaanPakKru',
    brandNameTh: 'บ้านพักครู',
    brandNameEn: 'BaanPakKru',
    subtitleTh: 'ระบบช่วยงานโรงเรียนและลดภาระคุณครู',
    subtitleEn: 'Smart School & Teacher Operations',
    heroEyebrowTh: 'ระบบบริหารสถานศึกษา · บ้านพักครู · แยกข้อมูลรายโรงเรียน',
    heroEyebrowEn: 'School Operations · BaanPakKru · School-Level PDPA',
    heroHeadlineTh: 'งานโรงเรียนครบในที่เดียว คืนเวลาการสอนให้คุณครู',
    heroHeadlineEn: 'School work in one calm place, giving teachers back their time',
    heroBodyTh: 'รวมงานวิชาการ ปพ.5 เช็คชื่อ QR·GPS และดูแลผู้เรียน สำหรับผู้บริหาร คุณครู นักเรียน และผู้ปกครอง',
    heroBodyEn: 'Academics, QR·GPS attendance, and student care unified for leaders, teachers, students, and parents.',
    documentTitleSuffixTh: 'BaanPakKru · บ้านพักครู',
    documentTitleSuffixEn: 'BaanPakKru · School Platform',
  },
  orgverse: {
    brandKey: 'orgverse',
    brandName: 'OrgVerse',
    brandNameTh: 'OrgVerse · ระบบบริหารองค์กรและบุคลากร',
    brandNameEn: 'OrgVerse · Workforce & Organization Suite',
    subtitleTh: 'แพลตฟอร์มลงเวลา กะงาน OT เงินเดือน สวัสดิการ KPI และงานองค์กร',
    subtitleEn: 'Unified Workforce, Shifts, OT, Payroll, KPI & Operations',
    heroEyebrowTh: 'OrgVerse · บริษัทเอกชน หน่วยงานรัฐ/ท้องถิ่น และสถาบันอบรม · PDPA แยกองค์กร',
    heroEyebrowEn: 'OrgVerse · Enterprise, Public Sector & Training · Tenant-Isolated PDPA',
    heroHeadlineTh: 'บริหารคน กะงาน เงินเดือน OT และภารกิจองค์กร ครบในที่เดียว',
    heroHeadlineEn: 'Unify workforce, shifts, payroll, OT, KPIs, and operations in one place',
    heroBodyTh: 'ลงเวลา GPS/QR จัดกะ-OT คำนวณเงินเดือน/ภาษี/ประกันสังคม ประเมินปรับเงินเดือน-โบนัส อบรม LMS และคลังครุภัณฑ์',
    heroBodyEn: 'GPS/QR clock-in, shifts & OT, payroll & statutory deductions, KPI bonus merit reviews, training LMS, and assets.',
    documentTitleSuffixTh: 'OrgVerse · ระบบบริหารองค์กรและบุคลากร',
    documentTitleSuffixEn: 'OrgVerse · Organization Suite',
  },
};

export function resolveBrandIdentity(params?: {
  organizationType?: OrganizationType | string | null;
  hostname?: string | null;
  search?: string | null;
  preferredBrand?: BrandKey | null;
}): BrandIdentity {
  const searchStr = params?.search ?? (typeof window !== 'undefined' ? window.location.search : '');
  const hostnameStr = (params?.hostname ?? (typeof window !== 'undefined' ? window.location.hostname : '')).toLowerCase();

  if (searchStr) {
    try {
      const qs = new URLSearchParams(searchStr);
      const brandParam = (qs.get('brand') || qs.get('portal') || '').toLowerCase();
      if (brandParam === 'org' || brandParam === 'orgverse' || brandParam === 'company' || qs.get('org_mode') === '1') {
        return BRAND_IDENTITIES.orgverse;
      }
      if (brandParam === 'school' || brandParam === 'baanpakkru') {
        return BRAND_IDENTITIES.baanpakkru;
      }
    } catch {
      // ignore invalid query string
    }
  }

  if (params?.organizationType) {
    return isNonSchoolOrganization(params.organizationType)
      ? BRAND_IDENTITIES.orgverse
      : BRAND_IDENTITIES.baanpakkru;
  }

  if (params?.preferredBrand) {
    return BRAND_IDENTITIES[params.preferredBrand];
  }

  if (
    hostnameStr.includes('orgverse') ||
    hostnameStr.startsWith('org.') ||
    hostnameStr.startsWith('work.') ||
    hostnameStr.startsWith('corp.') ||
    hostnameStr.startsWith('hr.')
  ) {
    return BRAND_IDENTITIES.orgverse;
  }

  return BRAND_IDENTITIES.baanpakkru;
}

export interface OrgTerminology {
  orgType: OrganizationType;
  orgUnit: string;
  orgPlural: string;
  orgCodeLabel: string;
  member: string;
  memberPlural: string;
  memberIdLabel: string;
  leader: string;
  leaderPlural: string;
  homeroomLeader: string;
  group: string;
  groupSub: string;
  periodUnit: string;
  course: string;
  evaluation: string;
  evaluationDoc: string;
  task: string;
  guardian: string;
  attendanceTitle: string;
  idCardTitle: string;
  billingTitle: string;
  operationsTitle: string;
  lmsTitle: string;
  examHubTitle: string;
  careTitle: string;
  infirmaryTitle: string;
  portfolioTitle: string;
  consentDocTitle: string;
  portalTitle: string;
  earlyWarningTitle: string;
  admissionsTitle: string;
  termYearLabel: string;
  termSemesterLabel: string;
  registerAction: string;
  registerHeading: string;
  orgNameLabel: string;
  orgNamePlaceholder: string;
  adminLabel: string;
  roleLabels: Record<UserRole, string>;
  roleDescriptions: Record<UserRole, string>;
  heroPoints: [string, string, string];
}

export function getOrgTerms(
  organizationType?: OrganizationType | string | null,
  lang: AppLanguage = 'th'
): OrgTerminology {
  const orgType = normalizeOrganizationType(organizationType);
  const isTh = lang === 'th';

  if (orgType === 'company') {
    return {
      orgType,
      orgUnit: isTh ? 'บริษัท / องค์กร' : 'Company',
      orgPlural: isTh ? 'บริษัท / องค์กร' : 'Companies',
      orgCodeLabel: isTh ? 'รหัสบริษัท' : 'Company Code',
      member: isTh ? 'พนักงาน' : 'Employee',
      memberPlural: isTh ? 'พนักงาน' : 'Employees',
      memberIdLabel: isTh ? 'รหัสพนักงาน' : 'Employee ID',
      leader: isTh ? 'หัวหน้างาน / HR' : 'Manager / HR',
      leaderPlural: isTh ? 'ผู้จัดการ & หัวหน้าฝ่าย' : 'Managers & HR',
      homeroomLeader: isTh ? 'หัวหน้าแผนก' : 'Department Manager',
      group: isTh ? 'ฝ่าย' : 'Division',
      groupSub: isTh ? 'แผนก / สาขา' : 'Department / Branch',
      periodUnit: isTh ? 'กะงาน / รอบ' : 'Shift / Session',
      course: isTh ? 'โครงการ & หลักสูตรอบรม' : 'Projects & Training',
      evaluation: isTh ? 'ประเมิน KPI & โบนัส' : 'KPI & Merit Review',
      evaluationDoc: isTh ? 'ใบประเมินผล KPI & โบนัส' : 'KPI & Merit Report',
      task: isTh ? 'ภาระงาน & OKR ประจำวัน' : 'Assigned Tasks & OKRs',
      guardian: isTh ? 'ผู้ประสานงาน / บุคคลติดต่อ' : 'External Contact / Reference',
      attendanceTitle: isTh ? 'ลงเวลาเข้า-ออกงาน (GPS / QR)' : 'Time & Attendance (GPS / QR)',
      idCardTitle: isTh ? 'บัตรพนักงานดิจิทัล & QR' : 'Digital Employee Badge',
      billingTitle: isTh ? 'ใบแจ้งหนี้ · เบิกจ่าย & e-Receipt' : 'Invoicing & e-Receipt',
      operationsTitle: isTh ? 'คลังเอกสาร · พัสดุ-ครุภัณฑ์ · รับสมัครงาน' : 'Docs, Assets & Recruitment',
      lmsTitle: isTh ? 'ศูนย์อบรมพนักงานออนไลน์ (LMS)' : 'Employee Training LMS',
      examHubTitle: isTh ? 'คลังแบบทดสอบวัดทักษะพนักงาน' : 'Staff Skill Assessment Hub',
      careTitle: isTh ? 'วินัยองค์กร & พฤติกรรมการทำงาน' : 'Workplace Conduct & Review',
      infirmaryTitle: isTh ? 'ห้องพยาบาล & สวัสดิการพนักงาน' : 'First Aid & Staff Wellness',
      portfolioTitle: isTh ? 'แฟ้มผลงาน & ใบรับรองทักษะ' : 'Performance Portfolio & Certs',
      consentDocTitle: isTh ? 'หนังสือเวียนนโยบาย & รับทราบ' : 'Policy Circular & Ack',
      portalTitle: isTh ? 'พอร์ทัลผู้ประสานงานภายนอก' : 'External Partner Portal',
      earlyWarningTitle: isTh ? 'ติดตามความเสี่ยงการขาด-ลา-มาสาย (EWS)' : 'Attendance Risk Monitor (EWS)',
      admissionsTitle: isTh ? 'รับสมัครงาน / พนักงานใหม่' : 'Recruitment & Onboarding',
      termYearLabel: isTh ? 'ปีบัญชี / ปีงบ' : 'Fiscal Year',
      termSemesterLabel: isTh ? 'ไตรมาส / รอบประเมิน' : 'Quarter / Cycle',
      registerAction: isTh ? 'ลงทะเบียนองค์กร' : 'Register Org',
      registerHeading: isTh ? 'ลงทะเบียนบริษัท / องค์กรใหม่' : 'Register Company / Org',
      orgNameLabel: isTh ? 'ชื่อบริษัท / องค์กร (ภาษาไทย)' : 'Company Name (Thai)',
      orgNamePlaceholder: isTh ? 'เช่น บริษัท สยามเทค โซลูชัน จำกัด' : 'e.g. SiamTech Solution Co., Ltd.',
      adminLabel: isTh ? 'ชื่อผู้ดูแลระบบ / HR Admin' : 'HR / System Administrator',
      roleLabels: {
        super_admin: isTh ? 'ผู้ดูแลระบบแม่ข่าย' : 'Super Admin',
        admin: isTh ? 'ผู้บริหาร / HR Admin' : 'Executive / HR Admin',
        teacher: isTh ? 'หัวหน้าแผนก / ผู้จัดการ' : 'Manager / Supervisor',
        student: isTh ? 'พนักงาน' : 'Employee',
        parent: isTh ? 'ผู้ประสานงาน / บุคคลติดต่อ' : 'External Contact',
      },
      roleDescriptions: {
        super_admin: isTh ? 'ผู้ดูแลแพลตฟอร์มส่วนกลางและจัดการทุกองค์กร' : 'Platform owner managing all organizations',
        admin: isTh ? 'บริหารผังองค์กร โครงสร้างเงินเดือน OT กองทุน/สวัสดิการ KPI ปรับเงินเดือน-โบนัส และพัสดุ' : 'Manage org chart, payroll, OT, welfare/funds, merit/bonus reviews, and billing',
        teacher: isTh ? 'จัดกะงาน อนุมัติใบลาและ OT ทีมงาน มอบหมายงาน อบรม HR และประเมิน KPI ประจำรอบ' : 'Approve shifts, leaves & OT, assign work, train staff, and score team KPIs',
        student: isTh ? 'ลงเวลา GPS/QR ขอกะ/OT ยื่นใบลา ดูสลิปเงินเดือน สวัสดิการ เอกสารรับรอง อบรมและ KPI ของตน' : 'GPS clock-in, request OT/leave, view payslips & HR docs, complete training & KPIs',
        parent: isTh ? 'ผู้ประสานงานคู่ค้าหรือผู้ติดต่อฉุกเฉินสำหรับติดตามกำหนดการและเอกสารรับทราบ' : 'External coordinator or emergency contact tracking schedules and notices',
      },
      heroPoints: isTh
        ? ['ลงเวลา GPS · กะงาน & OT', 'เงินเดือน สวัสดิการ · ภาษี/ประกัน/กองทุน', 'ประเมิน KPI ปรับเงินเดือน & โบนัส']
        : ['GPS Clock-In · Shifts & OT', 'Payroll · Benefits · Statutory Funds', 'KPI Merit Raise & Bonus Engine'],
    };
  }

  if (orgType === 'government') {
    return {
      orgType,
      orgUnit: isTh ? 'หน่วยงานราชการ / อปท.' : 'Public Agency',
      orgPlural: isTh ? 'หน่วยงานราชการ / ท้องถิ่น' : 'Public Agencies',
      orgCodeLabel: isTh ? 'รหัสหน่วยงาน' : 'Agency Code',
      member: isTh ? 'เจ้าหน้าที่' : 'Officer / Staff',
      memberPlural: isTh ? 'ข้าราชการ & เจ้าหน้าที่' : 'Civil Servants & Staff',
      memberIdLabel: isTh ? 'รหัสประจำตัวเจ้าหน้าที่' : 'Officer ID',
      leader: isTh ? 'หัวหน้าฝ่าย / ผอ.กอง' : 'Division Head',
      leaderPlural: isTh ? 'ผู้บริหาร & หัวหน้าส่วนงาน' : 'Directors & Unit Heads',
      homeroomLeader: isTh ? 'ผอ.กอง / หัวหน้าฝ่าย' : 'Division Director',
      group: isTh ? 'สำนัก / กอง' : 'Bureau / Division',
      groupSub: isTh ? 'ฝ่าย / งาน' : 'Section / Unit',
      periodUnit: isTh ? 'เวร / รอบปฏิบัติงาน' : 'Duty Shift',
      course: isTh ? 'โครงการ & อบรมพัฒนาบุคลากร' : 'Programs & Staff Training',
      evaluation: isTh ? 'ประเมินผลปฏิบัติราชการ' : 'Performance Evaluation',
      evaluationDoc: isTh ? 'แบบประเมินผลการปฏิบัติราชการ' : 'Official Performance Report',
      task: isTh ? 'ภาระงานตามคำสั่ง' : 'Assigned Directives',
      guardian: isTh ? 'ผู้ประสานงานเครือข่าย / ประชาชน' : 'External Coordinator',
      attendanceTitle: isTh ? 'ลงเวลาปฏิบัติราชการ (GPS / QR)' : 'Official Timekeeping (GPS / QR)',
      idCardTitle: isTh ? 'บัตรประจำตัวเจ้าหน้าที่ดิจิทัล' : 'Digital Officer ID Card',
      billingTitle: isTh ? 'ค่าธรรมเนียม & ใบเสร็จ e-Receipt' : 'Fees & e-Receipt',
      operationsTitle: isTh ? 'งานสารบรรณ · ทะเบียนครุภัณฑ์ · สรรหา' : 'Archive, Assets & Recruitment',
      lmsTitle: isTh ? 'ศูนย์พัฒนาบุคลากรภาครัฐ (LMS)' : 'Personnel Development LMS',
      examHubTitle: isTh ? 'คลังข้อสอบวัดสมรรถนะเจ้าหน้าที่' : 'Competency Assessment Hub',
      careTitle: isTh ? 'วินัยราชการ & จรรยาบรรณบุคลากร' : 'Civil Service Conduct & Ethics',
      infirmaryTitle: isTh ? 'ห้องพยาบาล & สวัสดิการเจ้าหน้าที่' : 'First Aid & Staff Welfare',
      portfolioTitle: isTh ? 'แฟ้มผลงานราชการ & วุฒิบัตร' : 'Service Portfolio & Certs',
      consentDocTitle: isTh ? 'หนังสือเวียนราชการ & แบบตอบรับ' : 'Official Circular & Ack',
      portalTitle: isTh ? 'พอร์ทัลผู้ประสานงาน / เครือข่าย' : 'Coordinator Portal',
      earlyWarningTitle: isTh ? 'ติดตามความเสี่ยงการขาด-ลาปฏิบัติงาน (EWS)' : 'Attendance Risk Monitor (EWS)',
      admissionsTitle: isTh ? 'รับสมัคร / สรรหาบุคลากร' : 'Personnel Recruitment',
      termYearLabel: isTh ? 'ปีงบประมาณ' : 'Fiscal Year',
      termSemesterLabel: isTh ? 'รอบประเมิน (1/2)' : 'Evaluation Round',
      registerAction: isTh ? 'ลงทะเบียนหน่วยงาน' : 'Register Agency',
      registerHeading: isTh ? 'ลงทะเบียนหน่วยงานราชการ / อปท.' : 'Register Public Agency / LGO',
      orgNameLabel: isTh ? 'ชื่อหน่วยงาน / อปท. (ภาษาไทย)' : 'Agency Name (Thai)',
      orgNamePlaceholder: isTh ? 'เช่น เทศบาลตำบลพัฒนา / อบต. / สำนักงาน...' : 'e.g. Subdistrict Municipality / Dept...',
      adminLabel: isTh ? 'ชื่อผู้บริหาร / ผู้ดูแลระบบหน่วยงาน' : 'Agency Director / Admin',
      roleLabels: {
        super_admin: isTh ? 'ผู้ดูแลระบบแม่ข่าย' : 'Super Admin',
        admin: isTh ? 'ผู้บริหาร / ปลัด / ผอ.สำนัก' : 'Executive / Agency Admin',
        teacher: isTh ? 'ผอ.กอง / หัวหน้าฝ่าย' : 'Division / Section Head',
        student: isTh ? 'ข้าราชการ / เจ้าหน้าที่' : 'Officer / Staff',
        parent: isTh ? 'ผู้ประสานงาน / ประชาชน' : 'Coordinator / Citizen',
      },
      roleDescriptions: {
        super_admin: isTh ? 'ผู้ดูแลแพลตฟอร์มส่วนกลางและกำกับดูแลทุกหน่วยงาน' : 'Platform owner overseeing all agencies',
        admin: isTh ? 'บริหารโครงสร้างกอง/ฝ่าย เงินเดือน-ค่าตอบแทน กบข./ประกันสังคม วันลา หนังสือรับรอง & ครุภัณฑ์' : 'Manage divisions, payroll/allowances, pension/SSO, leave policies, HR docs & assets',
        teacher: isTh ? 'กำกับลงเวลาปฏิบัติราชการ จัดเวร/OT อนุมัติใบลาตามสายบังคับบัญชา และประเมินผลปฏิบัติงาน' : 'Supervise official attendance, duty shifts/OT, leave approval, and staff KPIs',
        student: isTh ? 'ลงเวลาปฏิบัติราชการ GPS/QR ยื่นใบลา ตรวจสลิป/สวัสดิการ ขอหนังสือรับรอง และเข้าอบรม LMS' : 'GPS check-in, e-leave, view pay & welfare, request official certs & access LMS',
        parent: isTh ? 'ผู้ประสานงานหน่วยงานเครือข่ายหรือผู้ติดต่อราชการสำหรับติดตามประกาศและนัดหมาย' : 'External network coordinator or public contact tracking notices and appointments',
      },
      heroPoints: isTh
        ? ['ลงเวลาปฏิบัติราชการ GPS · เวร/OT', 'ทะเบียนกำลังคน กอง/ฝ่าย & ใบลา', 'เงินเดือน กบข./กสจ. & ครุภัณฑ์']
        : ['GPS Official Check-In · Shifts/OT', 'Division Roster & E-Leave', 'Payroll · Pension Funds · Assets'],
    };
  }

  if (orgType === 'training_center') {
    return {
      orgType,
      orgUnit: isTh ? 'สถาบันฝึกอบรม' : 'Training Institute',
      orgPlural: isTh ? 'สถาบันฝึกอบรม / ศูนย์พัฒนาทักษะ' : 'Training Institutes',
      orgCodeLabel: isTh ? 'รหัสสถาบัน' : 'Institute Code',
      member: isTh ? 'ผู้เข้าอบรม' : 'Trainee',
      memberPlural: isTh ? 'ผู้เข้าอบรม' : 'Trainees',
      memberIdLabel: isTh ? 'รหัสผู้เข้าอบรม' : 'Trainee ID',
      leader: isTh ? 'วิทยากร / ผู้สอน' : 'Instructor',
      leaderPlural: isTh ? 'วิทยากร & ผู้เชี่ยวชาญ' : 'Instructors',
      homeroomLeader: isTh ? 'วิทยากรที่ปรึกษารุ่น' : 'Cohort Advisor',
      group: isTh ? 'หลักสูตร' : 'Program',
      groupSub: isTh ? 'รุ่น / รอบอบรม' : 'Cohort / Batch',
      periodUnit: isTh ? 'รอบอบรม / คาบ' : 'Session',
      course: isTh ? 'หลักสูตรอบรม & เวิร์กชอป' : 'Training Courses',
      evaluation: isTh ? 'ผลทดสอบ & เกียรติบัตร' : 'Assessment & Certificate',
      evaluationDoc: isTh ? 'ใบประเมินผล & วุฒิบัตร' : 'Certificate & Score',
      task: isTh ? 'เวิร์กชอป & แบบฝึกหัด' : 'Workshops & Assignments',
      guardian: isTh ? 'ผู้ประสานงาน HR / ผู้ปกครอง' : 'HR Coordinator / Parent',
      attendanceTitle: isTh ? 'เช็คชื่อเข้าอบรม (QR / GPS)' : 'Training Check-in (QR / GPS)',
      idCardTitle: isTh ? 'บัตรผู้เข้าอบรมดิจิทัล & QR' : 'Digital Trainee Card',
      billingTitle: isTh ? 'ค่าอบรม & ใบเสร็จ PromptPay' : 'Course Fees & e-Receipt',
      operationsTitle: isTh ? 'คลังสื่อ · พัสดุ · รับสมัครผู้เข้าอบรม' : 'Resources, Assets & Enrollment',
      lmsTitle: isTh ? 'ห้องอบรมออนไลน์ (LMS)' : 'Online Training Room (LMS)',
      examHubTitle: isTh ? 'คลังข้อสอบ & แบบทดสอบกลาง' : 'Central Assessment Hub',
      careTitle: isTh ? 'ติดตามผล & การมีส่วนร่วมผู้เรียน' : 'Learner Engagement & Conduct',
      infirmaryTitle: isTh ? 'ห้องปฐมพยาบาล & สวัสดิการ' : 'First Aid & Welfare',
      portfolioTitle: isTh ? 'แฟ้มผลงาน & เกียรติบัตรอบรม' : 'Portfolio & Training Certificates',
      consentDocTitle: isTh ? 'แบบฟอร์มตอบรับ & ยินยอมเข้าอบรม' : 'Enrollment Consent & Notice',
      portalTitle: isTh ? 'พอร์ทัลผู้ประสานงาน / ผู้ปกครอง' : 'Coordinator / Parent Portal',
      earlyWarningTitle: isTh ? 'ติดตามผู้เข้าอบรมกลุ่มเสี่ยง (EWS)' : 'Trainee At-Risk Monitor (EWS)',
      admissionsTitle: isTh ? 'รับสมัครผู้เข้าอบรมใหม่' : 'Trainee Enrollment',
      termYearLabel: isTh ? 'ปี / รุ่นอบรม' : 'Training Year',
      termSemesterLabel: isTh ? 'รอบอบรม' : 'Batch / Cohort',
      registerAction: isTh ? 'ลงทะเบียนสถาบัน' : 'Register Institute',
      registerHeading: isTh ? 'ลงทะเบียนสถาบันฝึกอบรมใหม่' : 'Register Training Institute',
      orgNameLabel: isTh ? 'ชื่อสถาบัน / ศูนย์อบรม (ภาษาไทย)' : 'Institute Name (Thai)',
      orgNamePlaceholder: isTh ? 'เช่น สถาบันพัฒนาทักษะดิจิทัล' : 'e.g. Digital Skill Academy',
      adminLabel: isTh ? 'ชื่อผู้อำนวยการ / ผู้ดูแลสถาบัน' : 'Institute Administrator',
      roleLabels: {
        super_admin: isTh ? 'ผู้ดูแลระบบแม่ข่าย' : 'Super Admin',
        admin: isTh ? 'ผู้อำนวยการสถาบัน / Admin' : 'Institute Admin',
        teacher: isTh ? 'วิทยากร / ติวเตอร์' : 'Instructor',
        student: isTh ? 'ผู้เข้าอบรม' : 'Trainee',
        parent: isTh ? 'ผู้ประสานงาน / ผู้ปกครอง' : 'Coordinator / Parent',
      },
      roleDescriptions: {
        super_admin: isTh ? 'ผู้ดูแลแพลตฟอร์มส่วนกลางและกำกับดูแลทุกสถาบัน' : 'Platform owner overseeing all institutes',
        admin: isTh ? 'บริหารหลักสูตรอบรม ค่าวิทยากร-เงินเดือน ทีมสอน ผู้เข้าอบรม บิล PromptPay & เกียรติบัตร' : 'Manage courses, instructor payroll, cohorts, PromptPay billing, and certificates',
        teacher: isTh ? 'เช็คชื่อรอบอบรม สั่งเวิร์กชอป บันทึกผลทดสอบ และสอนผ่านห้องอบรม LMS' : 'Record session attendance, assign practice, grade assessments, and teach via LMS',
        student: isTh ? 'เช็คชื่อเข้าอบรม ส่งเวิร์กชอป ทำข้อสอบ LMS และรับเกียรติบัตรดิจิทัล' : 'Check in to sessions, submit work, take LMS tests, and collect certificates',
        parent: isTh ? 'ผู้ประสานงานองค์กรส่งอบรมหรือผู้ปกครองติดตามเวลาเข้าอบรม ผลทดสอบ และค่าอบรม' : 'Corporate HR coordinator or parent tracking attendance, test scores, and fees',
      },
      heroPoints: isTh
        ? ['หลักสูตรอบรม · ตารางรอบสอน', 'LMS · คลังข้อสอบ · เกียรติบัตร', 'เช็คชื่อ QR·GPS & บิล PromptPay']
        : ['Courses & Cohort Scheduling', 'LMS · Exam Hub · Certificates', 'QR·GPS Check-in & PromptPay'],
    };
  }

  // Default: 'school'
  return {
    orgType: 'school',
    orgUnit: isTh ? 'โรงเรียน' : 'School',
    orgPlural: isTh ? 'สถานศึกษา' : 'Schools',
    orgCodeLabel: isTh ? 'รหัสโรงเรียน' : 'School Code',
    member: isTh ? 'นักเรียน' : 'Student',
    memberPlural: isTh ? 'นักเรียน' : 'Students',
    memberIdLabel: isTh ? 'รหัสนักเรียน' : 'Student ID',
    leader: isTh ? 'ครูผู้สอน' : 'Teacher',
    leaderPlural: isTh ? 'บุคลากรและครู' : 'Faculty & Staff',
    homeroomLeader: isTh ? 'ครูประจำชั้น' : 'Homeroom Teacher',
    group: isTh ? 'ระดับชั้น' : 'Grade Level',
    groupSub: isTh ? 'ห้องเรียน' : 'Classroom',
    periodUnit: isTh ? 'คาบเรียน' : 'Period',
    course: isTh ? 'รายวิชา & หลักสูตร' : 'Courses & Curriculum',
    evaluation: isTh ? 'บันทึกคะแนน & ตัวชี้วัด' : 'Grades & Indicators',
    evaluationDoc: isTh ? 'บันทึกคะแนน ปพ.5 & ตัดเกรด ปพ.1' : 'Gradebook & Transcripts',
    task: isTh ? 'การบ้าน & ภาระงาน' : 'Homework & Tasks',
    guardian: isTh ? 'ผู้ปกครอง' : 'Parent',
    attendanceTitle: isTh ? 'เช็คชื่อเข้า/ออกโรงเรียน' : 'School Check-in / Out',
    idCardTitle: isTh ? 'บัตรนักเรียนดิจิทัล' : 'Digital Student ID',
    billingTitle: isTh ? 'ค่าเทอม & ใบเสร็จ e-Receipt' : 'Tuition Billing & e-Receipt',
    operationsTitle: isTh ? 'ห้องสมุด · พัสดุ · รับสมัครนักเรียน' : 'Library, Assets & Admissions',
    lmsTitle: isTh ? 'ห้องเรียนออนไลน์ (LMS)' : 'Virtual LMS Classroom',
    examHubTitle: isTh ? 'คลังข้อสอบกลาง 8 สาระ' : 'Central Exam Hub',
    careTitle: isTh ? 'ระบบดูแลช่วยเหลือ & SDQ' : 'Student Care & SDQ',
    infirmaryTitle: isTh ? 'ห้องพยาบาล & เวชระเบียน' : 'School Infirmary',
    portfolioTitle: isTh ? 'แฟ้มผลงานดิจิทัล (Portfolio)' : 'Digital Portfolio',
    consentDocTitle: isTh ? 'หนังสือขออนุญาตผู้ปกครอง' : 'Parent Consent Form',
    portalTitle: isTh ? 'พอร์ทัลผู้ปกครอง' : 'Parent Portal',
    earlyWarningTitle: isTh ? 'ติดตามผู้เรียนกลุ่มเสี่ยง (EWS)' : 'At-Risk Monitor (EWS)',
    admissionsTitle: isTh ? 'รับสมัครนักเรียนใหม่' : 'Student Admissions',
    termYearLabel: isTh ? 'ปีการศึกษา' : 'Academic Year',
    termSemesterLabel: isTh ? 'ภาคเรียน' : 'Semester',
    registerAction: isTh ? 'ลงทะเบียนโรงเรียน' : 'Register School',
    registerHeading: isTh ? 'ลงทะเบียนสถานศึกษาใหม่' : 'Register New School',
    orgNameLabel: isTh ? 'ชื่อโรงเรียน (ภาษาไทย)' : 'School Name (Thai)',
    orgNamePlaceholder: isTh ? 'เช่น โรงเรียนสาธิตวิทยาคม' : 'Thai school name',
    adminLabel: isTh ? 'ชื่อผู้ดูแลสถานศึกษา (Admin)' : 'Administrator Name',
    roleLabels: {
      super_admin: isTh ? 'ผู้ดูแลระบบแม่ข่าย' : 'Super Admin',
      admin: isTh ? 'ผู้บริหารโรงเรียน' : 'Admin',
      teacher: isTh ? 'อาจารย์' : 'Teacher',
      student: isTh ? 'นักเรียน' : 'Student',
      parent: isTh ? 'ผู้ปกครอง' : 'Parent',
    },
    roleDescriptions: {
      super_admin: isTh ? 'ผู้ดูแลแพลตฟอร์มส่วนกลางและกำกับดูแลทุกสถานศึกษา' : 'Platform owner overseeing all schools',
      admin: isTh ? 'มีสิทธิ์เต็มในการบริหารจัดการนักเรียน ครู รายวิชา และเอกสาร ปพ. ของโรงเรียน' : 'Full school administration of students, teachers, courses, and official transcripts',
      teacher: isTh ? 'จัดการเช็คชื่อในคาบ บันทึกคะแนน สั่งการบ้าน ประเมิน SDQ และแจ้งข่าวสารถึงนักเรียนในชั้น' : 'Manage period attendance, grading, homework, SDQ care, and class announcements',
      student: isTh ? 'ดูตารางเรียน ส่งการบ้าน ตรวจสอบผลการเรียน บัตรดิจิทัล เล่นคลังข้อสอบมาตรฐาน และผลประเมินสุขภาพ' : 'View timetable, submit homework, check grades, digital ID, quizzes, and health logs',
      parent: isTh ? 'ติดตามเวลาเข้าแถวของบุตรหลาน ดูสมุดพกเกรด ใบลา และประกาศจากโรงเรียน' : 'Track child attendance, report cards, leave requests, and school announcements',
    },
    heroPoints: isTh
      ? ['วิชาการ & ปพ.5 อัตโนมัติ', 'เช็คชื่อ QR · เซลฟี่ · GPS', 'ดูแลผู้เรียน SDQ & ผู้ปกครอง']
      : ['Academics & Grading', 'QR · Selfie · GPS Check-In', 'Student Care & Family'],
  };
}

export function getRoleDisplayLabel(
  role: UserRole,
  organizationType?: OrganizationType | string | null,
  lang: AppLanguage = 'th'
): string {
  const terms = getOrgTerms(organizationType, lang);
  return terms.roleLabels[role] || role;
}

export function getRoleDetailMeta(
  role: UserRole,
  organizationType?: OrganizationType | string | null,
  lang: AppLanguage = 'th'
): { role: UserRole; label: string; description: string } {
  const terms = getOrgTerms(organizationType, lang);
  return {
    role,
    label: terms.roleLabels[role] || role,
    description: terms.roleDescriptions[role] || '',
  };
}

export function getPlatformRoleMeta(
  role: UserRole,
  lang: AppLanguage = 'th'
): { role: UserRole; label: string; description: string } {
  const isTh = lang === 'th';
  switch (role) {
    case 'super_admin':
      return {
        role,
        label: isTh ? 'ผู้ดูแลระบบแม่ข่าย (Super Admin)' : 'Platform Super Admin',
        description: isTh
          ? 'กำกับดูแลทุกองค์กร อนุมัติการเปิดใช้งาน แพ็กเกจ SaaS และสิทธิ์มาตรฐานทั้งระบบ'
          : 'Oversee all tenants, approvals, SaaS packages, and global role policies',
      };
    case 'admin':
      return {
        role,
        label: isTh ? 'ผู้บริหาร / HR Admin (Org Admin)' : 'Organization Admin / Director',
        description: isTh
          ? 'มีสิทธิ์เต็มในการบริหารจัดการสมาชิก บุคลากร เงินเดือน/HR หลักสูตร/โครงการ ลงเวลา และรายงานองค์กร'
          : 'Full administrative access to members, staff, HR/payroll, programs, attendance, and reports',
      };
    case 'teacher':
      return {
        role,
        label: isTh ? 'หัวหน้างาน / ผอ.กอง / วิทยากร / ครู' : 'Supervisor / Instructor / Teacher',
        description: isTh
          ? 'จัดการเช็คชื่อ/ลงเวลา อนุมัติใบลา/OT มอบหมายงาน ประเมิน KPI/ผลการเรียน และประสานงานทีมในสังกัด'
          : 'Manage attendance, approve leaves/OT, assign tasks, evaluate KPIs/grades, and coordinate team members',
      };
    case 'student':
      return {
        role,
        label: isTh ? 'พนักงาน / เจ้าหน้าที่ / ผู้เข้าอบรม / นักเรียน' : 'Employee / Officer / Trainee / Student',
        description: isTh
          ? 'ลงเวลา GPS/QR ดูสลิปเงินเดือน-วันลา (องค์กร) ส่งงาน ตรวจผลประเมิน และเข้าอบรม LMS'
          : 'Clock in via GPS/QR, view payslips & leave, submit work, view evaluations, and access LMS training',
      };
    case 'parent':
      return {
        role,
        label: isTh ? 'ผู้ประสานงานภายนอก / ผู้ปกครอง' : 'External Coordinator / Parent',
        description: isTh
          ? 'ติดตามเวลาเข้า-ออกงานหรือการเข้าเรียน ดูรายงานผล ใบลา และประกาศสำคัญจากองค์กร'
          : 'Monitor attendance status, reports, leave requests, and official organizational announcements',
      };
    default:
      return {
        role,
        label: String(role || (isTh ? 'ผู้ใช้งานระบบ' : 'User')),
        description: isTh ? 'บัญชีผู้ใช้งานระบบ' : 'System user account',
      };
  }
}

export function getNavLabelOverride(
  tabId: string,
  organizationType: OrganizationType | string | null | undefined,
  lang: AppLanguage,
  defaultLabel: string,
  userRole?: UserRole,
  customMenuLabels?: CustomMenuLabelsMap | null
): string {
  const customEntry = customMenuLabels?.[tabId];
  const customOverride = (lang === 'th' ? customEntry?.th : customEntry?.en)?.trim();
  if (customOverride) return customOverride;

  const orgType = normalizeOrganizationType(organizationType);
  if (orgType === 'school') return defaultLabel;

  const terms = getOrgTerms(orgType, lang);
  const isTh = lang === 'th';
  const shortOrgUnit = orgType === 'company' ? (isTh ? 'องค์กร' : 'Company') : orgType === 'government' ? (isTh ? 'หน่วยงาน' : 'Agency') : terms.orgUnit;
  const shortLeader = terms.leader.split('/')[0].trim();

  switch (tabId) {
    case 'dashboard':
      if (userRole === 'teacher') return isTh ? `โต๊ะทำงาน${shortLeader}` : `${shortLeader} Desk`;
      if (userRole === 'admin' || userRole === 'super_admin') return isTh ? `ภาพรวม${shortOrgUnit}` : `${shortOrgUnit} Overview`;
      if (userRole === 'student') return isTh ? `หน้าหลัก${terms.member}` : `${terms.member} Home`;
      if (userRole === 'parent') return isTh ? `ภาพรวม${terms.guardian.split('/')[0].trim()}` : `${terms.guardian} Overview`;
      return defaultLabel;
    case 'students':
      return isTh ? `ทะเบียน${terms.memberPlural}` : `${terms.member} Directory`;
    case 'teachers':
      return terms.leaderPlural;
    case 'courses':
      return terms.course;
    case 'timetable':
      return orgType === 'company' || orgType === 'government'
        ? (isTh ? 'ตารางเวร / กะงานวันนี้' : 'Shift & Schedule Today')
        : (isTh ? 'ตารางอบรม / รอบสอนวันนี้' : 'Today’s Schedule');
    case 'attendance':
    case 'mobile_checkin':
      return terms.attendanceTitle;
    case 'gradebook':
      return orgType === 'company'
        ? (isTh ? 'ประเมินผล KPI & โบนัส' : 'KPI & Merit Scoring')
        : orgType === 'government'
          ? (isTh ? 'ประเมินผลปฏิบัติราชการ (KPI)' : 'Official KPI Scoring')
          : (isTh ? 'บันทึกผลคะแนน & ประเมินผล' : 'Assessments & Scores');
    case 'homework':
      return terms.task;
    case 'announcements':
      return isTh ? `ข่าวสาร & ประกาศ${shortOrgUnit}` : `${shortOrgUnit} Announcements`;
    case 'behavior_sdq':
      return terms.careTitle;
    case 'infirmary':
      return terms.infirmaryTitle;
    case 'parent_chat':
      return isTh ? `แชทประสานงาน (${terms.guardian.split('/')[0].trim()})` : `${terms.guardian} Chat`;
    case 'student_development_book':
      return orgType === 'company' || orgType === 'government'
        ? (isTh ? 'แผนพัฒนาบุคลากรรายบุคคล (IDP)' : 'Staff Development Plan (IDP)')
        : (isTh ? 'สมุดพัฒนาทักษะผู้เข้าอบรม' : 'Skill Development Book');
    case 'qualitative_summary':
      return orgType === 'company' || orgType === 'government'
        ? (isTh ? 'สรุปคุณลักษณะ & สมรรถนะ' : 'Competency Summary')
        : (isTh ? 'สรุปคุณลักษณะผู้เข้าอบรม' : 'Attribute Summary');
    case 'student_id_cards':
      return terms.idCardTitle;
    case 'tuition_billing':
      return terms.billingTitle;
    case 'hr_payroll':
      if (userRole === 'student') {
        return isTh ? 'สลิปเงินเดือน สวัสดิการ & วันลาของฉัน' : 'My Payslip, Benefits & Leave';
      }
      return isTh ? 'HR เงินเดือน OT · กะงาน & โบนัส' : 'HR, Payroll, OT & Bonus';
    case 'school_operations':
      return terms.operationsTitle;
    case 'system_settings':
      return isTh ? `ตั้งค่าและศูนย์ควบคุม${shortOrgUnit}` : `${shortOrgUnit} Settings & Control`;
    case 'school_gps':
      return isTh ? `พิกัด GPS & จุดลงเวลา${shortOrgUnit}` : `${shortOrgUnit} GPS & Gates`;
    case 'school_permissions':
      return isTh ? `สิทธิ์การใช้งาน${shortOrgUnit}` : `${shortOrgUnit} Permissions`;
    case 'admin_student_accounts':
      return isTh ? `บัญชี${terms.memberPlural} & ลิงก์เข้าใช้` : `${terms.member} Accounts & Login`;
    case 'admin_saas_audit':
      return isTh ? `แพ็กเกจ AI & Audit Log ${shortOrgUnit}` : `${shortOrgUnit} Packages & Audit`;
    case 'realtime_daily':
      return isTh ? 'ภาพรวมลงเวลา & กะงานประจำวัน (Live)' : 'Real-Time Daily Operations';
    case 'executive_monitor':
    case 'obec_executive_dashboard':
      return isTh ? 'แดชบอร์ดผู้บริหารองค์กร' : 'Executive Dashboard';
    case 'pp6_executive_dashboard':
      return isTh ? 'วิเคราะห์คุณภาพ & ประสิทธิผลองค์กร' : 'Quality & Effectiveness Analytics';
    case 'report_insights':
      return isTh ? `รายงานเชิงลึก & สถิติ${terms.orgUnit}` : `${terms.orgUnit} Analytics & Insights`;
    case 'executive_warning':
      return terms.earlyWarningTitle;
    case 'central_exam_hub':
      return terms.examHubTitle;
    case 'lms_classroom':
      return terms.lmsTitle;
    case 'portfolio':
      return terms.portfolioTitle;
    case 'games':
    case 'edu_battle':
    case 'edu_battle_3d':
      return isTh ? 'กิจกรรมจำลองพัฒนาทักษะ (3D)' : 'Skill Simulation Hub';
    case 'school_farm':
      return isTh ? `จำลองระบบนิเวศ${terms.orgUnit}` : 'Org Eco Simulation';
    case 'study_streak':
      return isTh ? 'วินัยการเรียนรู้ & สะสมแต้ม' : 'Learning Streak Pass';
    case 'boss_raid':
      return isTh ? 'ภารกิจท้าทายทีม (Co-op)' : 'Team Challenge Raid';
    case 'hall_of_fame':
      return isTh ? `หอเกียรติยศ${terms.orgUnit}` : `${terms.orgUnit} Hall of Fame`;
    case 'subject_labs':
      return isTh ? 'ห้องปฏิบัติการทักษะจำลอง' : 'Interactive Skill Labs';
    case 'realworld_quests':
      return isTh ? 'ภารกิจปฏิบัติงานจริง' : 'Real-World Quests';
    case 'career_quest':
      return isTh ? 'เข็มทิศสายอาชีพ & สมรรถนะ' : 'Career & Competency Path';
    case 'socratic_tutor':
      return isTh ? 'AI ที่ปรึกษาการเรียนรู้' : 'AI Learning Mentor';
    case 'ai_diagnostic':
      return isTh ? 'AI วิเคราะห์จุดแข็ง-จุดพัฒนา' : 'AI Skill Diagnostic';
    case 'admin_superadmin_desk':
      return isTh ? 'ประสานงานผู้ให้บริการระบบ' : 'Platform Support Desk';
    default:
      return defaultLabel;
  }
}

export function getCategoryLabelOverride(
  categoryId: string,
  organizationType: OrganizationType | string | null | undefined,
  lang: AppLanguage,
  defaultLabel: string,
  customMenuLabels?: CustomMenuLabelsMap | null
): string {
  const customEntry = customMenuLabels?.[`cat:${categoryId}`];
  const customOverride = (lang === 'th' ? customEntry?.th : customEntry?.en)?.trim();
  if (customOverride) return customOverride;

  const orgType = normalizeOrganizationType(organizationType);
  if (orgType === 'school') return defaultLabel;
  const terms = getOrgTerms(orgType, lang);
  const isTh = lang === 'th';

  switch (categoryId) {
    case 'academic_setup':
      return isTh
        ? orgType === 'company' || orgType === 'government'
          ? 'บุคลากร หลักสูตร & โครงสร้างองค์กร'
          : 'ทะเบียนผู้เรียน วิทยากร & หลักสูตร'
        : 'Directory & Program Setup';
    case 'daily_work':
      return isTh ? 'ปฏิบัติงาน & ลงเวลาประจำวัน' : 'Daily Operations';
    case 'student_care':
      return isTh ? `บัตร${terms.member} & ข้อมูลประจำตัว` : `${terms.member} Identity & Care`;
    case 'administration':
      return isTh ? `บริหารจัดการ${terms.orgUnit}` : `${terms.orgUnit} Administration`;
    case 'report_monitor':
      return isTh ? 'รายงานผู้บริหาร & KPI' : 'Executive Reports & KPI';
    case 'innovation':
      return isTh ? 'อบรมอัจฉริยะ & พัฒนาทักษะ' : 'Smart Learning & AI';
    default:
      return defaultLabel;
  }
}
