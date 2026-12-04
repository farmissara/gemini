import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  GraduationCap,
  HelpCircle,
  KeyRound,
  LogIn,
  Mail,
  ShieldCheck,
  Smartphone,
  UserCheck,
} from 'lucide-react';
import { AppLanguage, OrganizationType } from '../../types';
import { BaseModal } from '../common/BaseModal';
import { useOrgTerminology } from '../../hooks/useOrgTerminology';
import studentInviteImg from '../../assets/images/login_guide_student_invite_1794551973156.jpg';
import studentSigninImg from '../../assets/images/login_guide_student_signin_1794551974303.jpg';
import teacherSigninImg from '../../assets/images/login_guide_teacher_signin_1794551974875.jpg';

export type LoginGuideRoleTab = 'student' | 'teacher';

interface LoginGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang?: AppLanguage;
  initialRoleTab?: LoginGuideRoleTab;
  onActionFocusLogin?: () => void;
  organizationType?: OrganizationType | string | null;
}

interface GuideStepItem {
  stepNumber: string;
  titleTh: string;
  titleEn: string;
  summaryTh: string;
  summaryEn: string;
  detailsTh: string[];
  detailsEn: string[];
  tipTh: string;
  tipEn: string;
  imageSrc: string;
  imageAltTh: string;
  imageAltEn: string;
  captionTh: string;
  captionEn: string;
}

const STUDENT_STEPS: GuideStepItem[] = [
  {
    stepNumber: '01',
    titleTh: 'รับลิงก์โรงเรียนและเตรียมรหัสนักเรียน',
    titleEn: 'Get Your School Code and Student ID',
    summaryTh: 'หลังผู้ดูแลสร้างบัญชีนักเรียนจากทะเบียนแล้ว นักเรียนสามารถใช้รหัสนักเรียนเป็นทั้งชื่อผู้ใช้และรหัสผ่านเริ่มต้นได้ทันที',
    summaryEn: 'After your administrator provisions student accounts, use your registered Student ID as both your username and initial password.',
    detailsTh: [
      'รับลิงก์หรือรหัสโรงเรียน (เช่น bpk) จากครูประจำชั้นหรือผู้ดูแลโรงเรียน',
      'เตรียมรหัสนักเรียนตามทะเบียน เพื่อใช้กรอกทั้งช่องชื่อผู้ใช้และช่องรหัสผ่านในครั้งแรก',
      'เข้าใช้งานได้ทันทีโดยไม่ต้องรออีเมลเชิญหรือรหัสชั่วคราว 24 ชั่วโมง',
    ],
    detailsEn: [
      'Obtain the dedicated school link or school code from your teacher or school admin.',
      'Have your registered Student ID ready—it serves as both your sign-in ID and initial password.',
      'No email invitation or 24-hour expiring code is required for initial sign-in.',
    ],
    tipTh: 'นักเรียนไม่สามารถสมัครบัญชีเองได้ หากเข้าสู่ระบบด้วยรหัสนักเรียนแล้วยังไม่ผ่าน ให้แจ้งผู้ดูแลโรงเรียนกดสร้างบัญชีให้ในหน้าตั้งค่าระบบ',
    tipEn: 'Students cannot self-register. If your Student ID is not active yet, ask your school administrator to provision student accounts.',
    imageSrc: studentInviteImg,
    imageAltTh: 'ภาพประกอบนักเรียนเตรียมข้อมูลเข้าสู่ระบบจากโรงเรียน',
    imageAltEn: 'Illustration of a student preparing school-provided sign-in details',
    captionTh: 'ขั้นตอน 01 · เตรียมลิงก์โรงเรียนและรหัสนักเรียน',
    captionEn: 'Step 01 · Prepare your school link and Student ID',
  },
  {
    stepNumber: '02',
    titleTh: 'เข้าสู่ระบบครั้งแรกและบังคับเปลี่ยนรหัสผ่านใหม่ทันที',
    titleEn: 'Sign In & Change Initial Password Immediately',
    summaryTh: 'เข้าสู่ระบบครั้งแรกด้วยรหัสนักเรียน ระบบจะบังคับให้ตั้งรหัสผ่านส่วนตัวใหม่อย่างน้อย 8 ตัวอักษรทันทีก่อนเข้าใช้งาน',
    summaryEn: 'Sign in using your Student ID as the initial password; you will immediately be required to set a personal password of at least 8 characters.',
    detailsTh: [
      'เปิดหน้าล็อกอินของโรงเรียน กรอก "รหัสนักเรียน" ในช่องรหัสนักเรียน และกรอก "รหัสนักเรียน" ในช่องรหัสผ่าน',
      'หน้าต่างตั้งรหัสผ่านใหม่จะเด้งขึ้นมาโดยอัตโนมัติ (ไม่สามารถข้ามขั้นตอนนี้ได้)',
      'ตั้งรหัสผ่านส่วนตัวใหม่อย่างน้อย 8 ตัวอักษร และห้ามตั้งซ้ำกับรหัสนักเรียนของตนเอง',
    ],
    detailsEn: [
      'Open your school sign-in portal and enter your Student ID in both the username and password fields.',
      'The forced password change modal will appear automatically before accessing school tools.',
      'Create a personal password of at least 8 characters that is different from your Student ID.',
    ],
    tipTh: 'หากลืมรหัสผ่านส่วนตัวในภายหลัง ให้ติดต่อผู้ดูแลโรงเรียนรีเซ็ตรหัสกลับเป็นรหัสนักเรียนให้ใหม่',
    tipEn: 'If you forget your personal password later, ask your administrator to reset it back to your Student ID.',
    imageSrc: studentInviteImg,
    imageAltTh: 'ภาพประกอบนักเรียนตั้งรหัสผ่านส่วนตัวครั้งแรก',
    imageAltEn: 'Illustration of a student setting a personal password for the first time',
    captionTh: 'ขั้นตอน 02 · เปลี่ยนรหัสเริ่มต้นเป็นรหัสผ่านส่วนตัวทันที',
    captionEn: 'Step 02 · Replace the initial Student ID password with a personal password',
  },
  {
    stepNumber: '03',
    titleTh: 'เข้าสู่ระบบด้วยรหัสโรงเรียนและรหัสนักเรียน',
    titleEn: 'Sign In with Your School Code and Student ID',
    summaryTh: 'กรอกรหัสโรงเรียน รหัสนักเรียน และรหัสผ่านส่วนตัวที่ตั้งไว้',
    summaryEn: 'Enter your school code, Student ID, and personal password.',
    detailsTh: [
      'เปิดหน้าเข้าสู่ระบบเฉพาะของโรงเรียน หรือเลือกเข้าสู่ระบบด้วยรหัสโรงเรียน',
      'กรอกรหัสโรงเรียนและรหัสนักเรียนตามที่ได้รับจากโรงเรียน',
      'กรอกรหัสผ่านส่วนตัวแล้วกด "เข้าสู่ระบบ"',
    ],
    detailsEn: [
      'Open your school sign-in page or choose the School Code sign-in option.',
      'Enter the school code and Student ID provided by your school.',
      'Enter your personal password and click "Sign In".',
    ],
    tipTh: 'หากลืมรหัสผ่านนักเรียนที่ใช้รหัสนักเรียนเข้าสู่ระบบ ให้ติดต่อผู้ดูแลโรงเรียนเพื่อออกรหัสชั่วคราวใหม่',
    tipEn: 'If you forget the password for a Student ID account, contact your school administrator for a new temporary password.',
    imageSrc: studentSigninImg,
    imageAltTh: 'ภาพประกอบนักเรียนเข้าสู่ระบบและเปิดใช้งานบัตร QR เช็คชื่อ',
    imageAltEn: 'Illustration of a student signing into the BaanPakKru portal on tablet and mobile',
    captionTh: 'ขั้นตอน 03 · ลงชื่อเข้าใช้ด้วยรหัสโรงเรียนและรหัสนักเรียน',
    captionEn: 'Step 03 · Sign in with your school code and Student ID',
  },
  {
    stepNumber: '04',
    titleTh: 'ใช้งานเมนูนักเรียนและติดตั้งแอปบนมือถือ',
    titleEn: 'Use Student Tools & Optional Mobile App',
    summaryTh: 'หลังเข้าสู่ระบบ สามารถดูตารางเรียน เช็คชื่อมือถือ ส่งใบลา ดูเกรด และเพิ่มไอคอนแอปลงหน้าจอมือถือได้',
    summaryEn: 'Access your timetable, mobile check-in, leave requests, and grades—or install the PWA app to your home screen.',
    detailsTh: [
      'เช็คชื่อเข้าเรียน: ใช้เมนู "เช็คชื่อเข้าเรียนผ่านมือถือ" เพื่อสแกน QR รายคาบหรือเช็คอินด้วย GPS',
      'บัตรนักเรียนดิจิทัล: แสดง QR Code ประจำตัวสำหรับสแกนหน้าประตูโรงเรียน',
      'ติดตั้งแอปบนมือถือ: กดปุ่ม "ติดตั้งแอปบนมือถือ" เพื่อเปิดใช้งานเต็มจอโดยไม่ต้องเข้าเบราว์เซอร์ซ้ำ',
    ],
    detailsEn: [
      'Attendance: open "Mobile Check-in" to scan classroom period QR codes or check in with GPS.',
      'Digital Student ID: display your personal QR card at the school gate.',
      'Mobile App: tap "Install Mobile App" to add BaanPakKru to your phone home screen.',
    ],
    tipTh: 'หากเปิดผ่านมือถือ แนะนำให้กดเพิ่มลงหน้าจอโฮมไว้ จะเข้าเช็คชื่อและดูตารางเรียนได้เร็วขึ้นในครั้งต่อไป',
    tipEn: 'Adding BaanPakKru to your phone home screen gives one-tap fullscreen access for daily check-in.',
    imageSrc: studentSigninImg,
    imageAltTh: 'ภาพประกอบนักเรียนใช้งานแอป BaanPakKru และบัตร QR ดิจิทัล',
    imageAltEn: 'Illustration of a student using BaanPakKru digital ID card and mobile check-in',
    captionTh: 'ขั้นตอน 04 · พร้อมใช้งานตารางเรียน เช็คชื่อมือถือ และบัตรนักเรียนดิจิทัล',
    captionEn: 'Step 04 · Ready to use timetable, mobile check-in, and digital ID card',
  },
];

const TEACHER_STEPS: GuideStepItem[] = [
  {
    stepNumber: '01',
    titleTh: 'รับบัญชีผู้ใช้จากผู้ดูแลโรงเรียน',
    titleEn: 'Receive Your Staff Account from School Admin',
    summaryTh: 'ผู้ดูแลโรงเรียนจะกำหนดบัญชีอีเมลให้คุณ และคุณต้องยืนยันอีเมลก่อนเข้าสู่ระบบ',
    summaryEn: 'Your school administrator provisions your teacher email account, and you must verify the email before signing in.',
    detailsTh: [
      'ติดต่อผู้ดูแลระบบของโรงเรียนเพื่อขอรับอีเมลบัญชีและรหัสผ่านเริ่มต้น (หรือลิงก์เชิญทางอีเมล)',
      'ตรวจสอบให้แน่ใจว่าผู้ดูแลได้ผูกสิทธิ์บัญชีของคุณเข้ากับโรงเรียนและบทบาท "อาจารย์ผู้สอน" เรียบร้อยแล้ว',
      'เปิดอีเมลยืนยันจากระบบและกดยืนยันก่อนเข้าสู่ระบบครั้งแรก',
    ],
    detailsEn: [
      'Obtain your provisioned school email and initial password (or invitation link) from your school admin.',
      'Ensure your account is linked to your school with the Teacher role activated.',
      'Open the verification email and confirm your address before signing in for the first time.',
    ],
    tipTh: 'คุณครูไม่ต้องกดแท็บ "สมัครสมาชิก" ที่หน้าแรก เพราะแท็บนั้นใช้สำหรับลงทะเบียนเปิดโรงเรียนใหม่เท่านั้น',
    tipEn: 'Teachers should not use the "Sign Up" tab on the home screen—that tab is strictly for registering a new school.',
    imageSrc: teacherSigninImg,
    imageAltTh: 'ภาพประกอบคุณครูเตรียมเข้าสู่ระบบบริหารจัดการเรียนการสอน',
    imageAltEn: 'Illustration of a school teacher logging into BaanPakKru on a laptop',
    captionTh: 'ขั้นตอน 01 · ใช้บัญชีอีเมลที่ผู้ดูแลโรงเรียนกำหนดสิทธิ์อาจารย์ผู้สอนให้แล้ว',
    captionEn: 'Step 01 · Use the teacher email account provisioned by your school administrator',
  },
  {
    stepNumber: '02',
    titleTh: 'กรอกอีเมลและรหัสผ่านในหน้า "เข้าสู่ระบบ"',
    titleEn: 'Enter Your Email & Password on Sign In',
    summaryTh: 'เปิดหน้าเข้าสู่ระบบ BaanPakKru เลือกแท็บ "เข้าสู่ระบบ" กรอกอีเมลและรหัสผ่านของคุณ',
    summaryEn: 'Open BaanPakKru, keep the "Sign In" tab selected, and enter your email and password.',
    detailsTh: [
      'ไปที่ลิงก์เว็บไซต์ BaanPakKru ของโรงเรียน (แนะนำให้บันทึกบุ๊กมาร์กหรือติดตั้งเป็นแอป)',
      'กรอกอีเมลในช่อง "อีเมล" และรหัสผ่านในช่อง "รหัสผ่าน"',
      'กดปุ่ม "เข้าสู่ระบบ" ระบบจะตรวจสอบสิทธิ์และพาเข้าสู่หน้าหลักของคุณครูทันที',
    ],
    detailsEn: [
      'Go to your school BaanPakKru URL (bookmark it or install the PWA app for quick access).',
      'Enter your teacher email and password in the Sign In form.',
      'Click "Sign In" to load your school workspace automatically.',
    ],
    tipTh: 'หากกรอกรหัสผ่านไม่ผ่านหรือลืมรหัสผ่าน กดปุ่ม "ลืมรหัสผ่าน?" เพื่อส่งลิงก์ตั้งรหัสผ่านใหม่ไปยังอีเมลของคุณ',
    tipEn: 'Use "Forgot Password?" below the password input if you need to reset your password via email.',
    imageSrc: teacherSigninImg,
    imageAltTh: 'ภาพประกอบคุณครูกำลังกรอกข้อมูลเข้าสู่ระบบบนคอมพิวเตอร์',
    imageAltEn: 'Illustration of a teacher entering sign-in credentials on a classroom laptop',
    captionTh: 'ขั้นตอน 02 · ลงชื่อเข้าใช้ที่แท็บ "เข้าสู่ระบบ" ด้วยอีเมลและรหัสผ่าน',
    captionEn: 'Step 02 · Sign in using your teacher email and password',
  },
  {
    stepNumber: '03',
    titleTh: 'เริ่มต้นใช้งานเช็คชื่อ รายวิชา และบันทึกคะแนน',
    titleEn: 'Start Taking Attendance, Courses & Grading',
    summaryTh: 'เมื่อเข้าสู่ระบบแล้ว เมนูเฉพาะสำหรับครูจะแสดงครบ ทั้งสแกนหน้าประตู เช็คชื่อรายคาบ และสมุดพกคะแนน',
    summaryEn: 'Once signed in, you gain access to gate scanning, classroom period QR check-in, courses, and gradebook.',
    detailsTh: [
      'เช็คชื่อหน้าประตู / สแกนรัว: ใช้เมนู "ระบบสแกนเช็คชื่อหน้าประตู" สำหรับครูเวรประจำจุดคัดกรอง',
      'เช็คชื่อในห้องเรียน: เปิด "เช็คชื่อเข้าเรียนผ่านมือถือ → รายคาบ (QR)" เพื่อสร้าง QR ให้นักเรียนสแกนเข้าคาบ',
      'งานสอนและเกรด: จัดการรายวิชา การบ้าน ห้องเรียน LMS และบันทึกคะแนนใน "ทะเบียนผลการเรียน"',
    ],
    detailsEn: [
      'Gate Duty: open "Gate QR Check-in" for rapid student card scanning and leave approvals.',
      'Classroom Periods: open "Mobile Check-in → Periods (QR)" to generate a live QR code for students.',
      'Teaching & Grades: manage courses, homework, LMS lessons, and scores in the Gradebook.',
    ],
    tipTh: 'คุณครูสามารถกดสลับไปมุมมองมือถือหรือติดตั้งเป็นแอปลงสมาร์ตโฟนเพื่อเช็คชื่อหน้าห้องเรียนได้สะดวกขึ้น',
    tipEn: 'You can also install BaanPakKru on your smartphone for quick in-class QR generation and attendance.',
    imageSrc: teacherSigninImg,
    imageAltTh: 'ภาพประกอบคุณครูใช้งานแดชบอร์ดเช็คชื่อและจัดการห้องเรียน',
    imageAltEn: 'Illustration of a teacher managing attendance and classroom tasks on dashboard',
    captionTh: 'ขั้นตอน 03 · จัดการเช็คชื่อรายคาบ อนุมัติใบลา และบันทึกคะแนนได้ในที่เดียว',
    captionEn: 'Step 03 · Manage classroom attendance, leave approvals, and grading in one place',
  },
];

const FAQ_ITEMS = [
  {
    qTh: 'รหัสผ่านเริ่มต้นของนักเรียนคืออะไร และต้องเปลี่ยนเมื่อไหร่?',
    qEn: 'What is the initial student password and when must it be changed?',
    aTh: 'รหัสผ่านเริ่มต้นคือ "รหัสนักเรียน" ของตัวนักเรียนเอง และเมื่อเข้าสู่ระบบครั้งแรก ระบบจะบังคับให้ตั้งรหัสผ่านส่วนตัวใหม่อย่างน้อย 8 ตัวอักษรทันทีก่อนเข้าหน้าหลัก',
    aEn: 'Your initial password is your Student ID. On first sign-in, the system requires you to set a personal password of at least 8 characters before entering the portal.',
  },
  {
    qTh: 'กรอกรหัสผ่านแล้วแจ้งเตือนว่า "บัญชีอยู่ระหว่างรออนุมัติ" ต้องทำอย่างไร?',
    qEn: 'What does "Account awaiting administrator approval" mean?',
    aTh: 'หมายความว่าบัญชียังไม่ถูกเปิดใช้งานเป็น Active ให้แจ้งผู้ดูแลโรงเรียนตรวจสอบสถานะบัญชีและผูกชื่อนักเรียน/สิทธิ์ครูให้เรียบร้อยก่อนจึงจะเข้าใช้งานได้',
    aEn: 'Your account status is still pending. Contact your school administrator to activate your account and confirm your school link.',
  },
  {
    qTh: 'นักเรียนหรือครูกดแท็บ "สมัครสมาชิก" ที่หน้าแรกเพื่อสร้างบัญชีเองได้ไหม?',
    qEn: 'Can students or teachers register themselves using the "Sign Up" tab?',
    aTh: 'ไม่ได้ครับ แท็บ "สมัครสมาชิก" มีไว้สำหรับผู้ดูแลลงทะเบียน "เปิดโรงเรียนใหม่" เท่านั้น บัญชีนักเรียนและครูต้องได้รับจากผู้ดูแลโรงเรียนเพื่อความปลอดภัยของข้อมูล',
    aEn: 'No. The "Sign Up" tab is exclusively for registering a new school tenant. Student and teacher accounts must be provisioned or invited by the school administrator.',
  },
  {
    qTh: 'ลืมรหัสผ่านเข้าสู่ระบบ ต้องขอรหัสใหม่ที่ไหน?',
    qEn: 'Where do I reset a forgotten password?',
    aTh: 'นักเรียนที่ใช้รหัสนักเรียนให้ติดต่อผู้ดูแลโรงเรียนเพื่อรีเซ็ตรหัสผ่านกลับเป็นรหัสนักเรียนให้ใหม่ ส่วนครูสามารถใช้ "ลืมรหัสผ่าน?" เพื่อรับลิงก์ทางอีเมลที่ยืนยันแล้ว',
    aEn: 'Students using Student ID sign-in should ask their school administrator to reset their password back to their Student ID. Teachers can use "Forgot Password?" to receive a reset link at their verified email address.',
  },
];

export const LoginGuideModal: React.FC<LoginGuideModalProps> = ({
  isOpen,
  onClose,
  lang = 'th',
  initialRoleTab = 'student',
  onActionFocusLogin,
  organizationType,
}) => {
  const { isSchool, terms, brand } = useOrgTerminology(lang, organizationType);
  const [roleTab, setRoleTab] = useState<LoginGuideRoleTab>(initialRoleTab);
  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (isOpen) {
      setRoleTab(initialRoleTab);
      setActiveStepIndex(0);
    }
  }, [isOpen, initialRoleTab]);

  const memberSteps: GuideStepItem[] = isSchool
    ? STUDENT_STEPS
    : [
        {
          stepNumber: '01',
          titleTh: `รับลิงก์${terms.orgUnit}และเตรียม${terms.memberIdLabel}`,
          titleEn: `Get Your ${terms.orgUnit} Code and ${terms.memberIdLabel}`,
          summaryTh: `หลัง${terms.adminLabel}สร้างบัญชี${terms.member}จากทะเบียนแล้ว สามารถใช้${terms.memberIdLabel}เป็นทั้งชื่อผู้ใช้และรหัสผ่านเริ่มต้นได้ทันที`,
          summaryEn: `After your administrator provisions ${terms.member.toLowerCase()} accounts, use your registered ${terms.memberIdLabel} as both your username and initial password.`,
          detailsTh: [
            `รับลิงก์หรือ${terms.orgCodeLabel}จาก${terms.homeroomLeader}หรือ${terms.adminLabel}`,
            `เตรียม${terms.memberIdLabel}ตามทะเบียน เพื่อใช้กรอกทั้งช่องชื่อผู้ใช้และช่องรหัสผ่านในครั้งแรก`,
            'เข้าใช้งานได้ทันทีโดยไม่ต้องรออีเมลเชิญหรือรหัสชั่วคราว 24 ชั่วโมง',
          ],
          detailsEn: [
            `Obtain the dedicated portal link or ${terms.orgCodeLabel} from your ${terms.homeroomLeader.toLowerCase()} or administrator.`,
            `Have your registered ${terms.memberIdLabel} ready—it serves as both your sign-in ID and initial password.`,
            'No email invitation or 24-hour expiring code is required for initial sign-in.',
          ],
          tipTh: `${terms.member}ไม่สามารถสมัครบัญชีเองได้ หากเข้าสู่ระบบด้วย${terms.memberIdLabel}แล้วยังไม่ผ่าน ให้แจ้ง${terms.adminLabel}กดสร้างบัญชีให้ในหน้าตั้งค่าระบบ`,
          tipEn: `${terms.memberPlural} cannot self-register. If your ID is not active yet, ask your administrator to provision accounts.`,
          imageSrc: studentInviteImg,
          imageAltTh: `ภาพประกอบ${terms.member}เตรียมข้อมูลเข้าสู่ระบบจาก${terms.orgUnit}`,
          imageAltEn: `Illustration of preparing ${terms.orgUnit.toLowerCase()} sign-in details`,
          captionTh: `ขั้นตอน 01 · เตรียมลิงก์${terms.orgUnit}และ${terms.memberIdLabel}`,
          captionEn: `Step 01 · Prepare your ${terms.orgUnit.toLowerCase()} link and ID`,
        },
        {
          stepNumber: '02',
          titleTh: 'เข้าสู่ระบบครั้งแรกและบังคับเปลี่ยนรหัสผ่านใหม่ทันที',
          titleEn: 'Sign In & Change Initial Password Immediately',
          summaryTh: `เข้าสู่ระบบครั้งแรกด้วย${terms.memberIdLabel} ระบบจะบังคับให้ตั้งรหัสผ่านส่วนตัวใหม่อย่างน้อย 8 ตัวอักษรทันทีก่อนเข้าใช้งาน`,
          summaryEn: `Sign in using your ${terms.memberIdLabel} as the initial password; you will immediately be required to set a personal password of at least 8 characters.`,
          detailsTh: [
            `เปิดหน้าล็อกอินของ${terms.orgUnit} กรอก "${terms.memberIdLabel}" ในช่องรหัสประจำตัว และกรอก "${terms.memberIdLabel}" ในช่องรหัสผ่าน`,
            'หน้าต่างตั้งรหัสผ่านใหม่จะเด้งขึ้นมาโดยอัตโนมัติ (ไม่สามารถข้ามขั้นตอนนี้ได้)',
            `ตั้งรหัสผ่านส่วนตัวใหม่อย่างน้อย 8 ตัวอักษร และห้ามตั้งซ้ำกับ${terms.memberIdLabel}ของตนเอง`,
          ],
          detailsEn: [
            `Open your ${terms.orgUnit.toLowerCase()} sign-in portal and enter your ID in both the username and password fields.`,
            `The forced password change modal will appear automatically before accessing ${terms.orgUnit.toLowerCase()} tools.`,
            'Create a personal password of at least 8 characters that is different from your ID.',
          ],
          tipTh: `หากลืมรหัสผ่านส่วนตัวในภายหลัง ให้ติดต่อ${terms.adminLabel}รีเซ็ตรหัสกลับเป็น${terms.memberIdLabel}ให้ใหม่`,
          tipEn: 'If you forget your personal password later, ask your administrator to reset it.',
          imageSrc: studentInviteImg,
          imageAltTh: `ภาพประกอบ${terms.member}ตั้งรหัสผ่านส่วนตัวครั้งแรก`,
          imageAltEn: 'Illustration of setting a personal password for the first time',
          captionTh: 'ขั้นตอน 02 · เปลี่ยนรหัสเริ่มต้นเป็นรหัสผ่านส่วนตัวทันที',
          captionEn: 'Step 02 · Replace the initial ID password with a personal password',
        },
        {
          stepNumber: '03',
          titleTh: `เข้าสู่ระบบด้วย${terms.orgCodeLabel}และ${terms.memberIdLabel}`,
          titleEn: `Sign In with Your ${terms.orgCodeLabel} and ID`,
          summaryTh: `กรอก${terms.orgCodeLabel} ${terms.memberIdLabel} และรหัสผ่านส่วนตัวที่ตั้งไว้`,
          summaryEn: `Enter your ${terms.orgCodeLabel}, ${terms.memberIdLabel}, and personal password.`,
          detailsTh: [
            `เปิดหน้าเข้าสู่ระบบเฉพาะของ${terms.orgUnit} หรือเลือกเข้าสู่ระบบด้วย${terms.orgCodeLabel}`,
            `กรอก${terms.orgCodeLabel}และ${terms.memberIdLabel}ตามที่ได้รับจาก${terms.orgUnit}`,
            'กรอกรหัสผ่านส่วนตัวแล้วกด "เข้าสู่ระบบ"',
          ],
          detailsEn: [
            `Open your ${terms.orgUnit.toLowerCase()} sign-in page or choose the code sign-in option.`,
            `Enter the ${terms.orgCodeLabel} and ID provided by your ${terms.orgUnit.toLowerCase()}.`,
            'Enter your personal password and click "Sign In".',
          ],
          tipTh: `หากลืมรหัสผ่าน ให้ติดต่อ${terms.adminLabel}เพื่อออกรหัสชั่วคราวใหม่`,
          tipEn: 'If you forget your password, contact your administrator for a temporary password reset.',
          imageSrc: studentSigninImg,
          imageAltTh: `ภาพประกอบ${terms.member}เข้าสู่ระบบและเปิดใช้งานบัตร QR เช็คชื่อ`,
          imageAltEn: `Illustration of signing into the ${brand.brandName} portal on tablet and mobile`,
          captionTh: `ขั้นตอน 03 · ลงชื่อเข้าใช้ด้วย${terms.orgCodeLabel}และ${terms.memberIdLabel}`,
          captionEn: `Step 03 · Sign in with your ${terms.orgCodeLabel} and ID`,
        },
        {
          stepNumber: '04',
          titleTh: `ใช้งานเมนู${terms.member}และติดตั้งแอปบนมือถือ`,
          titleEn: `Use ${terms.member} Tools & Optional Mobile App`,
          summaryTh: `หลังเข้าสู่ระบบ สามารถดู${terms.periodUnit} เช็คอินมือถือ ส่งใบลา ดู${terms.evaluation} และเพิ่มไอคอนแอปลงหน้าจอมือถือได้`,
          summaryEn: `Access your schedule, mobile check-in, leave requests, and ${terms.evaluation.toLowerCase()}—or install the PWA app to your home screen.`,
          detailsTh: [
            `เช็คอินเข้าใช้งาน: ใช้เมนู "เช็คอินผ่านมือถือ" เพื่อสแกน QR ประจำ${terms.periodUnit}หรือเช็คอินด้วย GPS`,
            `${terms.idCardTitle}: แสดง QR Code ประจำตัวสำหรับสแกนหน้าจุดเข้า${terms.orgUnit}`,
            'ติดตั้งแอปบนมือถือ: กดปุ่ม "ติดตั้งแอปบนมือถือ" เพื่อเปิดใช้งานเต็มจอโดยไม่ต้องเข้าเบราว์เซอร์ซ้ำ',
          ],
          detailsEn: [
            `Attendance: open "Mobile Check-in" to scan ${terms.periodUnit.toLowerCase()} QR codes or check in with GPS.`,
            `${terms.idCardTitle}: display your personal QR card at the ${terms.orgUnit.toLowerCase()} entrance.`,
            `Mobile App: tap "Install Mobile App" to add ${brand.brandName} to your phone home screen.`,
          ],
          tipTh: 'หากเปิดผ่านมือถือ แนะนำให้กดเพิ่มลงหน้าจอโฮมไว้ จะเข้าเช็คชื่อและดูข้อมูลได้เร็วขึ้นในครั้งต่อไป',
          tipEn: `Adding ${brand.brandName} to your phone home screen gives one-tap fullscreen access for daily check-in.`,
          imageSrc: studentSigninImg,
          imageAltTh: `ภาพประกอบ${terms.member}ใช้งานแอป ${brand.brandName} และบัตร QR ดิจิทัล`,
          imageAltEn: `Illustration of using ${brand.brandName} digital ID card and mobile check-in`,
          captionTh: `ขั้นตอน 04 · พร้อมใช้งานตาราง${terms.periodUnit} เช็คอินมือถือ และ${terms.idCardTitle}`,
          captionEn: `Step 04 · Ready to use schedule, mobile check-in, and ${terms.idCardTitle}`,
        },
      ];

  const leaderSteps: GuideStepItem[] = isSchool
    ? TEACHER_STEPS
    : [
        {
          stepNumber: '01',
          titleTh: `รับบัญชีผู้ใช้จาก${terms.adminLabel}`,
          titleEn: `Receive Your ${terms.leader} Account from Admin`,
          summaryTh: `${terms.adminLabel}จะกำหนดบัญชีอีเมลให้คุณ และคุณต้องยืนยันอีเมลก่อนเข้าสู่ระบบ`,
          summaryEn: `Your administrator provisions your ${terms.leader.toLowerCase()} email account, and you must verify the email before signing in.`,
          detailsTh: [
            `ติดต่อ${terms.adminLabel}ของ${terms.orgUnit}เพื่อขอรับอีเมลบัญชีและรหัสผ่านเริ่มต้น (หรือลิงก์เชิญทางอีเมล)`,
            `ตรวจสอบให้แน่ใจว่า${terms.adminLabel}ได้ผูกสิทธิ์บัญชีของคุณเข้ากับ${terms.orgUnit}และบทบาท "${terms.leader}" เรียบร้อยแล้ว`,
            'เปิดอีเมลยืนยันจากระบบและกดยืนยันก่อนเข้าสู่ระบบครั้งแรก',
          ],
          detailsEn: [
            `Obtain your provisioned email and initial password (or invitation link) from your ${terms.orgUnit.toLowerCase()} admin.`,
            `Ensure your account is linked to your ${terms.orgUnit.toLowerCase()} with the ${terms.leader} role activated.`,
            'Open the verification email and confirm your address before signing in for the first time.',
          ],
          tipTh: `คุณไม่จำเป็นต้องกดแท็บ "สมัครสมาชิก" ที่หน้าแรก เพราะแท็บนั้นใช้สำหรับลงทะเบียนเปิด${terms.orgUnit}ใหม่เท่านั้น`,
          tipEn: `Do not use the "Sign Up" tab on the home screen—that tab is strictly for registering a new ${terms.orgUnit.toLowerCase()}.`,
          imageSrc: teacherSigninImg,
          imageAltTh: `ภาพประกอบ${terms.leader}เตรียมเข้าสู่ระบบบริหารจัดการ${terms.orgUnit}`,
          imageAltEn: `Illustration of a ${terms.leader.toLowerCase()} logging into ${brand.brandName} on a laptop`,
          captionTh: `ขั้นตอน 01 · ใช้บัญชีอีเมลที่${terms.adminLabel}กำหนดสิทธิ์${terms.leader}ให้แล้ว`,
          captionEn: `Step 01 · Use the ${terms.leader.toLowerCase()} email account provisioned by your admin`,
        },
        {
          stepNumber: '02',
          titleTh: 'กรอกอีเมลและรหัสผ่านในหน้า "เข้าสู่ระบบ"',
          titleEn: 'Enter Your Email & Password on Sign In',
          summaryTh: `เปิดหน้าเข้าสู่ระบบ ${brand.brandName} เลือกแท็บ "เข้าสู่ระบบ" กรอกอีเมลและรหัสผ่านของคุณ`,
          summaryEn: `Open ${brand.brandName}, keep the "Sign In" tab selected, and enter your email and password.`,
          detailsTh: [
            `ไปที่ลิงก์เว็บไซต์ ${brand.brandName} ของ${terms.orgUnit} (แนะนำให้บันทึกบุ๊กมาร์กหรือติดตั้งเป็นแอป)`,
            'กรอกอีเมลในช่อง "อีเมล" และรหัสผ่านในช่อง "รหัสผ่าน"',
            'กดปุ่ม "เข้าสู่ระบบ" ระบบจะตรวจสอบสิทธิ์และพาเข้าสู่หน้าหลักของคุณทันที',
          ],
          detailsEn: [
            `Go to your ${terms.orgUnit.toLowerCase()} ${brand.brandName} URL (bookmark it or install the PWA app for quick access).`,
            'Enter your email and password in the Sign In form.',
            'Click "Sign In" to load your workspace automatically.',
          ],
          tipTh: 'หากกรอกรหัสผ่านไม่ผ่านหรือลืมรหัสผ่าน กดปุ่ม "ลืมรหัสผ่าน?" เพื่อส่งลิงก์ตั้งรหัสผ่านใหม่ไปยังอีเมลของคุณ',
          tipEn: 'Use "Forgot Password?" below the password input if you need to reset your password via email.',
          imageSrc: teacherSigninImg,
          imageAltTh: `ภาพประกอบ${terms.leader}กำลังกรอกข้อมูลเข้าสู่ระบบบนคอมพิวเตอร์`,
          imageAltEn: `Illustration of a ${terms.leader.toLowerCase()} entering sign-in credentials on a laptop`,
          captionTh: 'ขั้นตอน 02 · ลงชื่อเข้าใช้ที่แท็บ "เข้าสู่ระบบ" ด้วยอีเมลและรหัสผ่าน',
          captionEn: 'Step 02 · Sign in using your email and password',
        },
        {
          stepNumber: '03',
          titleTh: `เริ่มต้นใช้งานเช็คอิน ${terms.course} และ${terms.evaluation}`,
          titleEn: `Start Tracking Attendance, ${terms.course} & ${terms.evaluation}`,
          summaryTh: `เมื่อเข้าสู่ระบบแล้ว เมนูเฉพาะสำหรับ${terms.leader}จะแสดงครบ ทั้งสแกนจุดเข้าออก เช็คอินราย${terms.periodUnit} และ${terms.evaluation}`,
          summaryEn: `Once signed in, you gain access to gate scanning, ${terms.periodUnit.toLowerCase()} QR check-in, ${terms.course.toLowerCase()}, and evaluations.`,
          detailsTh: [
            'เช็คอินหน้าจุดคัดกรอง / สแกนรัว: ใช้เมนู "ระบบสแกนเช็คชื่อหน้าประตู" สำหรับเจ้าหน้าที่ประจำจุด',
            `เช็คอินประจำ${terms.periodUnit}: เปิด "เช็คอินผ่านมือถือ → ราย${terms.periodUnit} (QR)" เพื่อสร้าง QR ให้${terms.member}สแกน`,
            `${terms.course}และ${terms.evaluation}: จัดการ${terms.course} ${terms.task} ห้องเรียนออนไลน์ และบันทึกผล${terms.evaluation}`,
          ],
          detailsEn: [
            'Gate Duty: open "Gate QR Check-in" for rapid card scanning and leave approvals.',
            `${terms.periodUnit} Check-in: open "Mobile Check-in → QR" to generate a live QR code for ${terms.memberPlural.toLowerCase()}.`,
            `${terms.course} & ${terms.evaluation}: manage programs, ${terms.task.toLowerCase()}, and evaluations in one workspace.`,
          ],
          tipTh: `คุณสามารถกดสลับไปมุมมองมือถือหรือติดตั้งเป็นแอปลงสมาร์ตโฟนเพื่อเช็คอินใน${terms.orgUnit}ได้สะดวกขึ้น`,
          tipEn: `You can also install ${brand.brandName} on your smartphone for quick QR generation and attendance.`,
          imageSrc: teacherSigninImg,
          imageAltTh: `ภาพประกอบ${terms.leader}ใช้งานแดชบอร์ดเช็คอินและจัดการ${terms.orgUnit}`,
          imageAltEn: `Illustration of a ${terms.leader.toLowerCase()} managing attendance and tasks on dashboard`,
          captionTh: `ขั้นตอน 03 · จัดการเช็คอินราย${terms.periodUnit} อนุมัติใบลา และบันทึก${terms.evaluation}ได้ในที่เดียว`,
          captionEn: 'Step 03 · Manage attendance, leave approvals, and evaluations in one place',
        },
      ];

  const faqItems = isSchool
    ? FAQ_ITEMS
    : [
        {
          qTh: `รหัสผ่านเริ่มต้นของ${terms.member}คืออะไร และต้องเปลี่ยนเมื่อไหร่?`,
          qEn: `What is the initial ${terms.member.toLowerCase()} password and when must it be changed?`,
          aTh: `รหัสผ่านเริ่มต้นคือ "${terms.memberIdLabel}" ของแต่ละคน และเมื่อเข้าสู่ระบบครั้งแรก ระบบจะบังคับให้ตั้งรหัสผ่านส่วนตัวใหม่อย่างน้อย 8 ตัวอักษรทันทีก่อนเข้าหน้าหลัก`,
          aEn: `Your initial password is your ${terms.memberIdLabel}. On first sign-in, the system requires you to set a personal password of at least 8 characters before entering the portal.`,
        },
        {
          qTh: 'กรอกรหัสผ่านแล้วแจ้งเตือนว่า "บัญชีอยู่ระหว่างรออนุมัติ" ต้องทำอย่างไร?',
          qEn: 'What does "Account awaiting administrator approval" mean?',
          aTh: `หมายความว่าบัญชียังไม่ถูกเปิดใช้งานเป็น Active ให้แจ้ง${terms.adminLabel}ตรวจสอบสถานะบัญชีและผูกสิทธิ์${terms.orgUnit}ให้เรียบร้อยก่อนจึงจะเข้าใช้งานได้`,
          aEn: `Your account status is still pending. Contact your ${terms.orgUnit.toLowerCase()} administrator to activate your account.`,
        },
        {
          qTh: `${terms.member}หรือ${terms.leader}กดแท็บ "สมัครสมาชิก" ที่หน้าแรกเพื่อสร้างบัญชีเองได้ไหม?`,
          qEn: `Can ${terms.memberPlural.toLowerCase()} or ${terms.leaderPlural.toLowerCase()} register themselves using the "Sign Up" tab?`,
          aTh: `ไม่ได้ครับ แท็บ "สมัครสมาชิก" มีไว้สำหรับ${terms.adminLabel}ลงทะเบียน "เปิด${terms.orgUnit}ใหม่" เท่านั้น บัญชี${terms.member}และ${terms.leader}ต้องได้รับจาก${terms.adminLabel}เพื่อความปลอดภัยของข้อมูล`,
          aEn: `No. The "Sign Up" tab is exclusively for registering a new ${terms.orgUnit.toLowerCase()} tenant. Member accounts must be provisioned by an administrator.`,
        },
        {
          qTh: 'ลืมรหัสผ่านเข้าสู่ระบบ ต้องขอรหัสใหม่ที่ไหน?',
          qEn: 'Where do I reset a forgotten password?',
          aTh: `${terms.member}ที่ใช้${terms.memberIdLabel}ให้ติดต่อ${terms.adminLabel}เพื่อรีเซ็ตรหัสผ่านกลับเป็น${terms.memberIdLabel}ให้ใหม่ ส่วน${terms.leader}สามารถใช้ "ลืมรหัสผ่าน?" เพื่อรับลิงก์ทางอีเมลที่ยืนยันแล้ว`,
          aEn: `Users signing in with ${terms.memberIdLabel} should ask their administrator to reset their password. Staff using verified emails can use "Forgot Password?".`,
        },
      ];

  const steps = roleTab === 'student' ? memberSteps : leaderSteps;
  const safeIndex = Math.min(activeStepIndex, steps.length - 1);
  const activeStep = steps[safeIndex];
  const imageBroken = Boolean(failedImages[activeStep.imageSrc]);

  const handleRoleChange = (nextRole: LoginGuideRoleTab) => {
    setRoleTab(nextRole);
    setActiveStepIndex(0);
  };

  const handleGoToLogin = () => {
    onClose();
    onActionFocusLogin?.();
  };

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title={
        lang === 'th'
          ? isSchool
            ? 'คู่มือขั้นตอนการเข้าสู่ระบบสำหรับนักเรียนและครู'
            : `คู่มือขั้นตอนการเข้าสู่ระบบสำหรับ${terms.member}และ${terms.leader}`
          : `${terms.member} & ${terms.leader} Sign-In Guide`
      }
      subtitle={
        lang === 'th'
          ? 'ภาพประกอบและคำแนะนำทีละขั้นตอน ลดปัญหาการสอบถามระหว่างเริ่มต้นใช้งาน'
          : `Step-by-step illustrated guide for activating and signing into your ${terms.orgUnit.toLowerCase()} account.`
      }
      icon={<HelpCircle className="h-5 w-5 text-[var(--color-primary-text)]" aria-hidden="true" />}
      maxWidthClass="max-w-4xl"
      heightClass="max-h-[92dvh]"
      showMobileHandle
      bodyClassName="flex-1 min-h-0 flex flex-col overflow-hidden p-0"
      footerClassName="!justify-between"
      footer={
        <>
          <div className="flex items-center gap-2 text-xs text-[var(--color-text-muted)]">
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            <span>
              {lang === 'th'
                ? `ระบบแยกข้อมูลเฉพาะ${terms.orgUnit}และตรวจสอบสิทธิ์ตามบทบาท`
                : `${terms.orgUnit}-isolated access with role-based permissions`}
            </span>
          </div>

          <div className="flex items-center gap-2 ml-auto">
            {onActionFocusLogin && (
              <button
                type="button"
                onClick={handleGoToLogin}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-[var(--color-primary)] px-4 text-xs font-bold text-white whitespace-nowrap shrink-0 transition hover:bg-[var(--color-primary-hover)] cursor-pointer"
              >
                <LogIn className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{lang === 'th' ? 'ไปยังช่องเข้าสู่ระบบ' : 'Go to Sign In'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-10 items-center rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] px-4 text-xs font-bold text-[var(--color-text-body)] whitespace-nowrap shrink-0 transition hover:bg-[var(--color-card-subtle)] cursor-pointer"
            >
              {lang === 'th' ? 'ปิดหน้าต่าง' : 'Close'}
            </button>
          </div>
        </>
      }
    >
        {/* Role Switcher Segmented Control */}
        <div className="flex flex-col gap-2 border-b border-[var(--color-border)] bg-[var(--color-card-subtle)] px-5 py-3 sm:px-6 sm:flex-row sm:items-center sm:justify-between shrink-0">
            <div
              role="tablist"
              aria-label={lang === 'th' ? 'เลือกบทบาทผู้ใช้งาน' : 'Select user role'}
              className="inline-flex w-full sm:w-auto rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={roleTab === 'student'}
                onClick={() => handleRoleChange('student')}
                className={`flex flex-1 sm:flex-initial items-center justify-center gap-2 rounded-lg px-4 py-2 text-xs font-bold whitespace-nowrap shrink-0 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] cursor-pointer ${
                  roleTab === 'student'
                    ? 'bg-[var(--color-primary)] text-white shadow-xs'
                    : 'text-[var(--color-text-body)] hover:bg-[var(--color-card-subtle)]'
                }`}
              >
                <GraduationCap className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{lang === 'th' ? `สำหรับ${terms.member} (4 ขั้นตอน)` : `For ${terms.memberPlural} (4 Steps)`}</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={roleTab === 'teacher'}
                onClick={() => handleRoleChange('teacher')}
                className={`flex flex-1 sm:flex-initial items-center justify-center gap-2 rounded-lg px-4 py-2 text-xs font-bold whitespace-nowrap shrink-0 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] cursor-pointer ${
                  roleTab === 'teacher'
                    ? 'bg-[var(--color-primary)] text-white shadow-xs'
                    : 'text-[var(--color-text-body)] hover:bg-[var(--color-card-subtle)]'
                }`}
              >
                <UserCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{lang === 'th' ? (isSchool ? 'สำหรับครูอาจารย์ (3 ขั้นตอน)' : `สำหรับ${terms.leader} (3 ขั้นตอน)`) : `For ${terms.leaderPlural} (3 Steps)`}</span>
              </button>
            </div>

            <div className="flex items-center gap-2 text-xs text-[var(--color-text-muted)] tabular-nums">
              <span>{lang === 'th' ? 'ใช้ได้ทั้งคอมพิวเตอร์และมือถือ' : 'Works on desktop & mobile'}</span>
              <span aria-hidden="true">·</span>
              <span>
                {lang === 'th'
                  ? `ขั้นตอน ${safeIndex + 1} / ${steps.length}`
                  : `Step ${safeIndex + 1} of ${steps.length}`}
              </span>
            </div>
          </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6 sm:py-6 space-y-6">
          {/* Primary 2-Column Visual Guide */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
            {/* Left: Visual Illustration Stage (7 cols) */}
            <div className="lg:col-span-7 flex flex-col justify-between gap-4">
              <div className="relative overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-card-subtle)]">
                {!imageBroken ? (
                  <img
                    src={activeStep.imageSrc}
                    alt={lang === 'th' ? activeStep.imageAltTh : activeStep.imageAltEn}
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setFailedImages((prev) => ({
                        ...prev,
                        [activeStep.imageSrc]: true,
                      }))
                    }
                    className="aspect-[4/3] w-full object-cover"
                  />
                ) : (
                  <div className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-3 bg-gradient-to-br from-sky-100 via-indigo-50 to-white dark:from-slate-900 dark:via-indigo-950/60 dark:to-slate-900 p-6 text-center">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--color-primary)] text-white shadow-sm">
                      {roleTab === 'student' ? (
                        <Mail className="h-7 w-7" aria-hidden="true" />
                      ) : (
                        <LogIn className="h-7 w-7" aria-hidden="true" />
                      )}
                    </div>
                    <p className="text-sm font-bold text-[var(--color-text-title)]">
                      {lang === 'th' ? activeStep.titleTh : activeStep.titleEn}
                    </p>
                  </div>
                )}

                <div className="bg-gradient-to-t from-slate-950/85 via-slate-950/55 to-transparent px-4 pb-3.5 pt-8 text-white absolute inset-x-0 bottom-0">
                  <p className="text-xs font-semibold leading-snug">
                    {lang === 'th' ? activeStep.captionTh : activeStep.captionEn}
                  </p>
                </div>
              </div>

              {/* Step Switcher Controls */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-1.5" role="group" aria-label={lang === 'th' ? 'เลือกหมายเลขขั้นตอน' : 'Step selector'}>
                  {steps.map((step, index) => {
                    const isActive = index === safeIndex;
                    return (
                      <button
                        key={step.stepNumber}
                        type="button"
                        onClick={() => setActiveStepIndex(index)}
                        className={`h-10 min-w-[40px] rounded-xl px-3 text-xs font-bold tabular-nums whitespace-nowrap transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] cursor-pointer ${
                          isActive
                            ? 'bg-[var(--color-primary)] text-white shadow-xs'
                            : 'border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-[var(--color-text-body)] hover:bg-[var(--color-primary-light)]'
                        }`}
                      >
                        {step.stepNumber}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={safeIndex === 0}
                    onClick={() => setActiveStepIndex((prev) => Math.max(0, prev - 1))}
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] px-3.5 text-xs font-bold text-[var(--color-text-body)] whitespace-nowrap shrink-0 transition hover:bg-[var(--color-card-subtle)] disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
                  >
                    <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{lang === 'th' ? 'ย้อนกลับ' : 'Back'}</span>
                  </button>

                  <button
                    type="button"
                    disabled={safeIndex === steps.length - 1}
                    onClick={() => setActiveStepIndex((prev) => Math.min(steps.length - 1, prev + 1))}
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[var(--color-primary)] px-4 text-xs font-bold text-white whitespace-nowrap shrink-0 transition hover:bg-[var(--color-primary-hover)] disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
                  >
                    <span>{lang === 'th' ? 'ขั้นตอนถัดไป' : 'Next Step'}</span>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>

            {/* Right: Active Step Instructions & Quick Overview (5 cols) */}
            <div className="lg:col-span-5 flex flex-col justify-between gap-4">
              <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] p-5 space-y-4">
                <div>
                  <p className="text-xs font-bold text-[var(--color-primary-text)] tabular-nums">
                    {roleTab === 'student'
                      ? lang === 'th'
                        ? `สำหรับ${terms.member} · ขั้นตอนที่ ${activeStep.stepNumber}`
                        : `${terms.member} Guide · Step ${activeStep.stepNumber}`
                      : lang === 'th'
                        ? `สำหรับ${isSchool ? 'ครูอาจารย์' : terms.leader} · ขั้นตอนที่ ${activeStep.stepNumber}`
                        : `${terms.leader} Guide · Step ${activeStep.stepNumber}`}
                  </p>
                  <h3 className="mt-1 text-base font-extrabold text-[var(--color-text-title)] leading-snug text-balance">
                    {lang === 'th' ? activeStep.titleTh : activeStep.titleEn}
                  </h3>
                  <p className="mt-1.5 text-xs text-[var(--color-text-body)] leading-relaxed">
                    {lang === 'th' ? activeStep.summaryTh : activeStep.summaryEn}
                  </p>
                </div>

                <ol className="space-y-2.5 border-t border-[var(--color-border)] pt-3.5">
                  {(lang === 'th' ? activeStep.detailsTh : activeStep.detailsEn).map((line, i) => (
                    <li key={i} className="flex items-start gap-2.5 text-xs text-[var(--color-text-body)] leading-relaxed">
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400"
                        aria-hidden="true"
                      />
                      <span>{line}</span>
                    </li>
                  ))}
                </ol>

                <div className="rounded-xl border border-blue-200 dark:border-blue-800/80 bg-blue-50/80 dark:bg-blue-950/50 p-3 text-xs text-blue-950 dark:text-blue-100 leading-relaxed">
                  <span className="font-bold">{lang === 'th' ? 'ข้อแนะนำสำคัญ: ' : 'Important note: '}</span>
                  <span>{lang === 'th' ? activeStep.tipTh : activeStep.tipEn}</span>
                </div>
              </div>

              {/* Required Credentials Summary */}
              <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-4 space-y-2.5">
                <h4 className="text-xs font-bold text-[var(--color-text-title)]">
                  {lang === 'th' ? 'สิ่งที่ต้องเตรียมก่อนเข้าสู่ระบบ' : 'What You Need Before Signing In'}
                </h4>
                <div className="grid grid-cols-1 gap-2 text-xs text-[var(--color-text-body)]">
                  <div className="flex items-center gap-2">
                    <Mail className="h-3.5 w-3.5 shrink-0 text-[var(--color-primary-text)]" aria-hidden="true" />
                    <span>
                      {roleTab === 'student'
                        ? lang === 'th'
                          ? `${terms.memberIdLabel} และ${terms.orgCodeLabel}จาก${terms.orgUnit}`
                          : `${terms.memberIdLabel} and ${terms.orgCodeLabel} from your ${terms.orgUnit.toLowerCase()}`
                        : lang === 'th'
                          ? `อีเมลบัญชี${terms.leader}ที่${terms.adminLabel}กำหนดสิทธิ์ให้แล้ว`
                          : `${terms.leader} email address provisioned by your admin`}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <KeyRound className="h-3.5 w-3.5 shrink-0 text-[var(--color-primary-text)]" aria-hidden="true" />
                    <span>
                      {lang === 'th'
                        ? 'รหัสผ่านอย่างน้อย 8 ตัวอักษร (ตั้งจากอีเมลเชิญ หรือรับจากแอดมิน)'
                        : 'Password of at least 8 characters'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Smartphone className="h-3.5 w-3.5 shrink-0 text-[var(--color-primary-text)]" aria-hidden="true" />
                    <span>
                      {lang === 'th'
                        ? 'เปิดจากเบราว์เซอร์ Chrome / Safari หรือติดตั้งเป็นแอปบนมือถือ'
                        : `Chrome / Safari browser or installed ${brand.brandName} mobile app`}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* All Steps Quick Jump Strip */}
          <div className="border-t border-[var(--color-border)] pt-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold text-[var(--color-text-title)]">
                {lang === 'th' ? 'ภาพรวมทุกขั้นตอน (คลิกเพื่อดูรายละเอียด)' : 'All Steps Overview (Click to jump)'}
              </h3>
              <span className="text-[11px] text-[var(--color-text-muted)] tabular-nums">
                {steps.length} {lang === 'th' ? 'ขั้นตอน' : 'steps'}
              </span>
            </div>

            <div className={`grid grid-cols-1 gap-2.5 sm:grid-cols-2 ${steps.length === 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'}`}>
              {steps.map((step, index) => {
                const isSelected = index === safeIndex;
                return (
                  <button
                    key={step.stepNumber}
                    type="button"
                    onClick={() => setActiveStepIndex(index)}
                    className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] ${
                      isSelected
                        ? 'border-[var(--color-primary)] bg-[var(--color-primary-light)]'
                        : 'border-[var(--color-border)] bg-[var(--color-card-subtle)] hover:border-blue-300 dark:hover:border-blue-700'
                    }`}
                  >
                    <span className="text-[11px] font-extrabold text-[var(--color-primary-text)] tabular-nums">
                      {lang === 'th' ? `ขั้นตอน ${step.stepNumber}` : `Step ${step.stepNumber}`}
                    </span>
                    <span className="mt-1 text-xs font-bold text-[var(--color-text-title)] leading-snug">
                      {lang === 'th' ? step.titleTh : step.titleEn}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Frequently Asked Questions */}
          <div className="border-t border-[var(--color-border)] pt-5 space-y-2.5">
            <h3 className="text-xs font-bold text-[var(--color-text-title)]">
              {lang === 'th' ? 'คำถามที่พบบ่อยระหว่างการเข้าสู่ระบบ' : 'Common Sign-In Questions'}
            </h3>
            <div className="divide-y divide-[var(--color-border)] rounded-2xl border border-[var(--color-border)] bg-[var(--color-card-subtle)]">
              {faqItems.map((faq, idx) => (
                <details key={idx} className="group px-4 py-3">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-xs font-bold text-[var(--color-text-title)] focus-visible:outline-none">
                    <span>{lang === 'th' ? faq.qTh : faq.qEn}</span>
                    <ChevronDown
                      className="h-4 w-4 shrink-0 text-[var(--color-text-muted)] transition-transform duration-200 group-open:rotate-180"
                      aria-hidden="true"
                    />
                  </summary>
                  <p className="mt-2 text-xs text-[var(--color-text-body)] leading-relaxed">
                    {lang === 'th' ? faq.aTh : faq.aEn}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </div>

    </BaseModal>
  );
};
