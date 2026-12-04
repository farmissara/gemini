import type { AppLanguage, OrganizationType } from '../types';
import { normalizeOrganizationType } from './orgTerminology';
import type { ModuleShowcaseCategory } from '../data/moduleVideoCatalog';

export interface CartoonMascotProfile {
  orgType: OrganizationType;
  nameTh: string;
  nameEn: string;
  roleTh: string;
  roleEn: string;
  skinHex: string;
  hairHex: string;
  outfitPrimaryHex: string;
  outfitSecondaryHex: string;
  accentHex: string;
  collarStyle: 'tie' | 'blazer' | 'uniform' | 'polo';
}

export interface CartoonAnimationFrameState {
  bobY: number;
  headTiltDeg: number;
  mouthOpenRatio: number;
  isBlinking: boolean;
  armWaveDeg: number;
  armPointLift: number;
  isCelebrating: boolean;
}

const MASCOT_PROFILES: Record<OrganizationType, CartoonMascotProfile> = {
  school: {
    orgType: 'school',
    nameTh: 'ครูต้นกล้า',
    nameEn: 'Teacher Tonkla',
    roleTh: 'ผู้ช่วยดิจิทัลประจำโรงเรียน',
    roleEn: 'School Digital Buddy',
    skinHex: '#F9C9A7',
    hairHex: '#23273A',
    outfitPrimaryHex: '#2563EB',
    outfitSecondaryHex: '#DBEAFE',
    accentHex: '#F59E0B',
    collarStyle: 'tie',
  },
  company: {
    orgType: 'company',
    nameTh: 'สมาร์ทบัดดี้ HR',
    nameEn: 'Smart HR Buddy',
    roleTh: 'ผู้ช่วยบริหารคน & เงินเดือน',
    roleEn: 'People & Payroll Guide',
    skinHex: '#FAD0B0',
    hairHex: '#1E293B',
    outfitPrimaryHex: '#0F766E',
    outfitSecondaryHex: '#CCFBF1',
    accentHex: '#10B981',
    collarStyle: 'blazer',
  },
  government: {
    orgType: 'government',
    nameTh: 'พี่รักษ์งาน',
    nameEn: 'Officer Rak',
    roleTh: 'ผู้ช่วยงานราชการโปร่งใส',
    roleEn: 'Civic Operations Host',
    skinHex: '#F5C29B',
    hairHex: '#262C3D',
    outfitPrimaryHex: '#B48A5A',
    outfitSecondaryHex: '#FEF3C7',
    accentHex: '#0284C7',
    collarStyle: 'uniform',
  },
  training_center: {
    orgType: 'training_center',
    nameTh: 'โค้ชไบร์ท',
    nameEn: 'Coach Bright',
    roleTh: 'ผู้ช่วยดูแลหลักสูตร & LMS',
    roleEn: 'Academy & LMS Coach',
    skinHex: '#FBD2B4',
    hairHex: '#2E2346',
    outfitPrimaryHex: '#7C3AED',
    outfitSecondaryHex: '#EDE9FE',
    accentHex: '#EC4899',
    collarStyle: 'polo',
  },
};

const MASCOT_SPEECH_SCRIPTS: Record<
  OrganizationType,
  Record<ModuleShowcaseCategory, Array<{ th: string; en: string }>>
> = {
  school: {
    attendance: [
      { th: 'สแกนบัตรหน้าประตู ปุ๊บแจ้งผู้ปกครองทันที!', en: 'One kiosk scan notifies parents right away!' },
      { th: 'เช็กชื่อรายคาบด้วย QR และพิกัด GPS แม่นยำ', en: 'Verify period roll call with dynamic QR & GPS.' },
      { th: 'ลาเรียนหรือคุยกับครูประจำชั้นผ่านมือถือได้เลย', en: 'Parents submit leave & chat with teachers easily.' },
      { th: 'บันทึกคัดกรอง SDQ และห้องพยาบาลครบในระบบเดียว!', en: 'SDQ care & infirmary logs stay seamlessly linked!' },
    ],
    payroll_eval: [
      { th: 'กรอกคะแนนเก็บ-สอบในตารางเดียว คำนวณเกรดให้เสร็จ!', en: 'Enter scores once—grades calculate automatically!' },
      { th: 'ออกรายงาน ปพ.5 และ ปพ.1 พร้อมพิมพ์ส่ง สพฐ.', en: 'Export Pp.5 & Pp.1 transcripts ready for submission.' },
      { th: 'จัดตารางสอนไร้คาบชน พร้อมเวรครูอัตโนมัติ', en: 'Build conflict-free timetables and teacher duties.' },
      { th: 'ผู้บริหารเห็นภาพรวมทั้งโรงเรียนแบบเรียลไทม์!', en: 'Principals monitor academic KPIs live anytime!' },
    ],
    learning_lms: [
      { th: 'สั่งงานและตรวจการบ้านออนไลน์ ไม่ตกหล่นสักชิ้น', en: 'Assign and grade digital homework in one stream.' },
      { th: 'คลังข้อสอบ 8 สาระ พร้อมเฉลยวิเคราะห์จุดอ่อน', en: '8-subject exam hub pinpoints learning gaps fast.' },
      { th: 'เรียนสนุกผ่านเกมจำลอง 3D และแล็บโต้ตอบ!', en: 'Boost engagement with 3D labs & skill games!' },
      { th: 'สะสมแฟ้ม Portfolio และเกียรติบัตร QR ของนักเรียน', en: 'Build verified QR portfolios and student awards.' },
    ],
    operations_finance: [
      { th: 'สแกนจ่ายค่าเทอม PromptPay ยอดเข้าออกใบเสร็จทันที', en: 'PromptPay tuition auto-issues verified e-receipts.' },
      { th: 'รับสมัครนักเรียนใหม่และเลื่อนชั้นคลิกเดียวจบ', en: 'Manage online admissions & grade promotion smoothly.' },
      { th: 'คุมสต็อกห้องสมุด พัสดุ และคิวรถรับ-ส่งครบถ้วน', en: 'Track library books, school assets, and shuttles.' },
      { th: 'ดูแลเงินเดือนครู วิทยฐานะ PA และวันลาบุคลากร!', en: 'Handle faculty payroll, PA reviews, and teacher leave!' },
    ],
  },
  company: {
    attendance: [
      { th: 'ลงเวลา GPS นอกพื้นที่ไม่ได้ ป้องกันการตอกบัตรแทน', en: 'Geofenced GPS & QR check-in keeps logs authentic.' },
      { th: 'จัดกะเช้า-บ่าย-ดึก ครอบคลุมทุกสาขาและวันหยุด', en: 'Roster multi-shift teams across branches cleanly.' },
      { th: 'ยื่นใบลาและขอ OT 1.5x–3x อนุมัติไวผ่านมือถือ', en: 'Approve leave & 1.5x–3x OT requests in minutes.' },
      { th: 'ส่งยอดสาย-ขาด-OT เข้าเงินเดือน ไม่ต้องทำ Excel!', en: 'Time & OT flow straight into payroll—zero Excel!' },
    ],
    payroll_eval: [
      { th: 'รวมฐานเงินเดือน ค่าตำแหน่ง ค่ากะ และเบี้ยเลี้ยงอัตโนมัติ', en: 'Aggregate base pay, allowances, and shift pay automatically.' },
      { th: 'หักภาษี ภ.ง.ด.1 ประกันสังคม และกองทุนสำรองฯ เป๊ะ!', en: 'Exact tax, SSO, and Provident Fund deductions.' },
      { th: 'เชื่อมคะแนน KPI ปรับฐานเงินเดือนและคำนวณโบนัส', en: 'Link KPI ratings straight to merit raises & bonus.' },
      { th: 'ออกสลิปออนไลน์และหนังสือรับรอง HR พร้อมส่งทันที!', en: 'Publish e-payslips and HR certificates in seconds!' },
    ],
    learning_lms: [
      { th: 'พนักงานใหม่เข้าเรียน Onboarding บน LMS ได้ทุกที่', en: 'Onboard new hires anywhere via structured LMS.' },
      { th: 'ทดสอบทักษะ PDPA และความปลอดภัยพร้อมวัดผลทันที', en: 'Auto-grade compliance & safety skill quizzes.' },
      { th: 'ประเมิน 360° เชื่อมแผนพัฒนาทักษะรายบุคคล', en: 'Run 360° appraisals tied to growth plans.' },
      { th: 'ติดตามความก้าวหน้าและใบรับรองทักษะทั้งบริษัท!', en: 'Track upskilling milestones across every team!' },
    ],
    operations_finance: [
      { th: 'ทะเบียนประวัติพนักงาน สวัสดิการ และสัญญาจ้างครบ', en: 'Centralize employee records, contracts & benefits.' },
      { th: 'เบิกค่าเดินทาง-ค่ารักษา และจัดการครุภัณฑ์ไอที', en: 'Streamline expense claims and IT asset tracking.' },
      { th: 'ประกาศข่าวสารบริษัทและยืนยันการอ่านทุกแผนก', en: 'Broadcast company memos with read receipts.' },
      { th: 'ผู้บริหารดูต้นทุนแรงงานและสรุปงบแบบเรียลไทม์!', en: 'Track labor cost & budget dashboards live!' },
    ],
  },
  government: {
    attendance: [
      { th: 'ลงเวลาปฏิบัติราชการตามกอง/ฝ่ายด้วย GPS ที่จุดตรวจ', en: 'Check in at civic duty stations via verified GPS.' },
      { th: 'จัดตารางเวรรักษาการณ์และปฏิบัติงานนอกเวลาชัดเจน', en: 'Manage duty rosters & holiday shifts transparently.' },
      { th: 'ส่งใบลาตามสายบังคับบัญชา พร้อมเก็บหลักฐานดิจิทัล', en: 'Route official leave along the chain of command.' },
      { th: 'สรุปเวลามาปฏิบัติราชการประจำเดือนพร้อมเซ็นรับรอง!', en: 'Generate monthly civil-service attendance reports!' },
    ],
    payroll_eval: [
      { th: 'รองรับข้าราชการ พนักงานราชการ และลูกจ้างในระบบเดียว', en: 'Support civil servants & contract staff in one hub.' },
      { th: 'คำนวณ กบข. กสจ. ประกันสังคม และเบิกสวัสดิการแม่นยำ', en: 'Calculate GPF/SSO & welfare reimbursements accurately.' },
      { th: 'ประเมินผลการปฏิบัติราชการรายรอบเชื่อมการเลื่อนขั้น', en: 'Evaluate semi-annual performance for step raises.' },
      { th: 'ออกหนังสือรับรองเงินเดือนและทะเบียนประวัติ ก.พ.7 ไว!', en: 'Issue salary certificates and personnel records fast!' },
    ],
    learning_lms: [
      { th: 'คลังหลักสูตรอบรมจริยธรรม ธรรมาภิบาล และ PDPA', en: 'Deliver ethics, governance & PDPA e-courses.' },
      { th: 'ทำแบบทดสอบหลังอบรมและเก็บชั่วโมงพัฒนาอัตโนมัติ', en: 'Record post-test scores and training hours automatically.' },
      { th: 'ออกเกียรติบัตรพัฒนาบุคลากรพร้อม QR ตรวจสอบย้อนหลัง', en: 'Issue QR-verified training certificates cleanly.' },
      { th: 'ผู้บริหารดูความครอบคลุมการอบรมรายสำนัก/กอง!', en: 'Monitor agency-wide training compliance at a glance!' },
    ],
    operations_finance: [
      { th: 'ทะเบียนครุภัณฑ์ คุมเบิกจ่ายพัสดุ และจองยานพาหนะ', en: 'Control public inventory, assets, and fleet booking.' },
      { th: 'ส่งหนังสือเวียน-สารบรรณอิเล็กทรอนิกส์ถึงทุกฝ่ายไว', en: 'Distribute official circulars with instant receipts.' },
      { th: 'รับชำระค่าธรรมเนียม PromptPay พร้อมใบเสร็จถูกต้อง', en: 'Accept PromptPay fees with compliant e-receipts.' },
      { th: 'แดชบอร์ดผู้บริหารติดตามภารกิจและงบโปร่งใส 100%!', en: 'Give agency leaders full operational visibility!' },
    ],
  },
  training_center: {
    attendance: [
      { th: 'เปิดรุ่นอบรมและจัดตารางวิทยากรหลายห้องแบบไม่ชน', en: 'Launch cohorts & schedule trainers without clashes.' },
      { th: 'ผู้เข้าอบรมเช็กอินเข้าห้องด้วย QR ประจำรอบสอน', en: 'Trainees scan dynamic QR for fast session check-in.' },
      { th: 'แจ้งเตือนผู้เรียนที่เสี่ยงขาดชั่วโมงไม่ครบเกณฑ์สอบ', en: 'Spot trainees with low attendance before exams.' },
      { th: 'สรุปชั่วโมงสอนวิทยากรเพื่อจ่ายค่าตอบแทนตรงเวลา!', en: 'Summarize trainer teaching hours for instant payout!' },
    ],
    learning_lms: [
      { th: 'แจกเอกสารประกอบการสอนและโจทย์เวิร์กชอปในคลิกเดียว', en: 'Share workshop kits & digital slides in one click.' },
      { th: 'ทำแบบทดสอบ Pre-test / Post-test เปรียบเทียบผลทันที', en: 'Compare Pre-test vs Post-test gains right away.' },
      { th: 'ออกเกียรติบัตรดิจิทัลพร้อม QR ยืนยันตัวตนอัตโนมัติ', en: 'Auto-issue QR-verifiable digital certificates.' },
      { th: 'รวมแฟ้มผลงานผู้เรียนและสถิติคุณภาพหลักสูตร!', en: 'Showcase graduate portfolios & cohort outcomes!' },
    ],
    operations_finance: [
      { th: 'เปิดรับสมัครออนไลน์และคุมจำนวนที่นั่งแต่ละรุ่นอัตโนมัติ', en: 'Handle online enrollment & live seat caps cleanly.' },
      { th: 'สร้าง QR PromptPay ค่าอบรม ตรวจสอบยอดเงินเข้าทันที', en: 'Verify PromptPay tuition payments automatically.' },
      { th: 'ออกใบเสร็จรับเงินอิเล็กทรอนิกส์และคุมสต็อกชุดฝึก', en: 'Send e-receipts and manage workshop supply kits.' },
      { th: 'พอร์ทัลผู้ประสานงาน HR ดูผลเข้าเรียนรายคนได้ทันที!', en: 'Let corporate HR sponsors track trainee progress!' },
    ],
    payroll_eval: [
      { th: 'รวมทำเนียบวิทยากร ทีมแอดมิน และฝ่ายประสานงาน', en: 'Organize trainers, coordinators & staff in one directory.' },
      { th: 'คำนวณค่าสอนรายชั่วโมง เงินเดือน และค่าคอมฯ ทีมขาย', en: 'Calculate trainer fees, salaries, and commissions.' },
      { th: 'ประเมิน KPI ทีมงานและผลความพึงพอใจผู้เข้าอบรม', en: 'Review trainer ratings & team KPIs per cohort.' },
      { th: 'วิเคราะห์กำไร-ต้นทุนรายหลักสูตรเพื่อขยายรุ่นถัดไป!', en: 'Track profit margin per course to scale smarter!' },
    ],
  },
};

export function getCartoonMascotProfile(
  organizationType?: OrganizationType | string | null
): CartoonMascotProfile {
  const normalized = normalizeOrganizationType(organizationType);
  return MASCOT_PROFILES[normalized];
}

export function getCartoonSpeechText(
  organizationType: OrganizationType | string | null | undefined,
  moduleId: ModuleShowcaseCategory,
  sceneIndex: number,
  lang: AppLanguage
): string {
  const normalized = normalizeOrganizationType(organizationType);
  const scriptList = MASCOT_SPEECH_SCRIPTS[normalized]?.[moduleId] ?? MASCOT_SPEECH_SCRIPTS.school.attendance;
  const safeIdx = Math.max(0, Math.min(scriptList.length - 1, sceneIndex));
  const item = scriptList[safeIdx] ?? scriptList[0];
  return lang === 'th' ? item.th : item.en;
}

export function computeCartoonAnimationFrame(options: {
  elapsedSec: number;
  sceneIndex: number;
  sceneCount: number;
  isPlaying: boolean;
  reducedMotion?: boolean;
}): CartoonAnimationFrameState {
  const { elapsedSec, sceneIndex, sceneCount, isPlaying, reducedMotion = false } = options;
  const isCelebrating = sceneIndex >= Math.max(0, sceneCount - 1);

  if (reducedMotion || !isPlaying) {
    return {
      bobY: 0,
      headTiltDeg: isCelebrating ? -2 : 0,
      mouthOpenRatio: 0,
      isBlinking: false,
      armWaveDeg: isCelebrating ? -22 : -6,
      armPointLift: isCelebrating ? 1 : 0.45,
      isCelebrating,
    };
  }

  const cyclePos = elapsedSec % 3.2;
  const isBlinking = cyclePos > 3.04;
  const bobY = Math.sin(elapsedSec * 4.2) * 2.6;
  const headTiltDeg = Math.sin(elapsedSec * 2.1) * 3.2 + (isCelebrating ? -2 : 0);
  const speechWave = Math.abs(Math.sin(elapsedSec * 9.5) * Math.cos(elapsedSec * 4.7));
  const mouthOpenRatio = Math.min(1, Math.max(0.08, speechWave));
  const armWaveDeg = isCelebrating
    ? -26 + Math.sin(elapsedSec * 7.5) * 10
    : -8 + Math.sin(elapsedSec * 3.4) * 6;
  const armPointLift = isCelebrating ? 1 : 0.5 + Math.sin(elapsedSec * 3.4) * 0.18;

  return {
    bobY,
    headTiltDeg,
    mouthOpenRatio,
    isBlinking,
    armWaveDeg,
    armPointLift,
    isCelebrating,
  };
}
