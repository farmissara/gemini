import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Briefcase,
  Building2,
  CheckCircle2,
  Clock,
  Compass,
  Cpu,
  Hammer,
  HeartHandshake,
  HeartPulse,
  Landmark,
  Palette,
  Shield,
  Ship,
  ShoppingBag,
  Sparkles,
  Sprout,
  Utensils,
  Video,
  X,
  XCircle,
  Zap,
} from 'lucide-react';
import type { LifeCityCareerId } from '../../lib/lifeCityEngine';
import { CAREER_DEF_MAP } from '../../lib/lifeCityEngine';
import { farmAudio } from '../../lib/farmAudioEngine';

type GamePhase = 'READY' | 'PLAYING' | 'RESULT';

interface CareerMiniGameScenario {
  id: string;
  promptTh: string;
  contextTh: string;
  options: string[];
  correctIndex: number;
  explanationTh: string;
}

const POLICE_SCENARIOS: CareerMiniGameScenario[] = [
  {
    id: 'pol-1',
    contextTh: 'สายตรวจตลาดกลาง',
    promptTh: 'พบผู้ขับขี่รถจักรยานยนต์ไม่สวมหมวกกันน็อกและขับย้อนศรหน้าโรงเรียน ควรดำเนินการอย่างไร?',
    options: [
      'เรียกหยุดตักเตือน ออกใบสั่งตามกฎหมาย และแนะนำเส้นทางที่ปลอดภัย',
      'ปล่อยผ่านไปเพราะไม่อยากเสียเวลา',
      'ยึดรถถาวรทันทีโดยไม่ออกหลักฐาน',
    ],
    correctIndex: 0,
    explanationTh: 'การบังคับใช้กฎหมายจราจรอย่างโปร่งใสช่วยลดอุบัติเหตุหน้าสถานศึกษาได้จริง',
  },
  {
    id: 'pol-2',
    contextTh: 'ศูนย์รับแจ้งเหตุออนไลน์',
    promptTh: 'นักเรียนแจ้งว่ามีเพจปลอมส่งลิงก์ให้กรอกรหัสผ่านธนาคารแลกเงินรางวัล 10,000 บาท ข้อใดถูกต้อง?',
    options: [
      'เตือนให้บล็อกและไม่กดลิงก์ พร้อมเก็บหลักฐานแจ้งศูนย์ปราบปรามอาชญากรรมไซเบอร์',
      'ลองกรอกข้อมูลดูเพื่อเช็กว่าได้เงินจริงไหม',
      'ส่งต่อลิงก์ให้เพื่อนในห้องช่วยตรวจสอบ',
    ],
    correctIndex: 0,
    explanationTh: 'ลิงก์หลอกขอรหัสผ่านเป็น Phishing ต้องไม่กรอกข้อมูลและรีบเก็บหลักฐานแจ้งเจ้าหน้าที่',
  },
  {
    id: 'pol-3',
    contextTh: 'จุดตรวจชุมชน',
    promptTh: 'เจอสินค้าลักลอบไม่มีใบอนุญาตวางขายข้างตลาด ควรใช้ขั้นตอนใด?',
    options: [
      'ตรวจสอบใบอนุญาต ยึดของกลางพร้อมบันทึกหลักฐาน และเชิญเจ้าของไปสอบสวนที่สถานี',
      'ขอแบ่งสินค้ามาไว้ใช้ส่วนตัว',
      'สั่งปิดตลาดทั้งหมดทันทีโดยไม่ตรวจสอบ',
    ],
    correctIndex: 0,
    explanationTh: 'เจ้าหน้าที่ต้องยึดหลักฐานและดำเนินคดีตามขั้นตอนกฎหมายอย่างเป็นธรรม',
  },
  {
    id: 'pol-4',
    contextTh: 'ไกล่เกลี่ยข้อพิพาทชุมชน',
    promptTh: 'ร้านค้าสองร้านทะเลาะเรื่องวางของล้ำทางเท้า เจ้าหน้าที่สายตรวจควรทำอย่างไร?',
    options: [
      'รับฟังทั้งสองฝ่ายอย่างเป็นกลาง ชี้แจงขอบเขตพื้นที่สาธารณะ และให้ปรับแก้ไขร่วมกัน',
      'เข้าข้างร้านที่รู้จักกันมากกว่า',
      'จับกุมทั้งสองร้านขังทันทีโดยไม่พูดคุย',
    ],
    correctIndex: 0,
    explanationTh: 'การไกล่เกลี่ยอย่างยุติธรรมและอธิบายกฎพื้นที่สาธารณะช่วยให้ชุมชนอยู่ร่วมกันได้อย่างสงบ',
  },
];

const DOCTOR_SCENARIOS: CareerMiniGameScenario[] = [
  {
    id: 'doc-1',
    contextTh: 'ห้องฉุกเฉินคลินิกชุมชน',
    promptTh: 'ผู้ป่วยมาด้วยอาการเป็นลมหน้ามืดหลังยืนตากแดดนาน ควรปฐมพยาบาลลำดับแรกอย่างไร?',
    options: [
      'พยุงเข้าที่ร่มอากาศถ่ายเท คลายเสื้อผ้าให้หลวม นอนยกขาสูงเล็กน้อย และจิบน้ำเย็น',
      'ให้วิ่งออกกำลังกายต่อเพื่อให้เลือดสูบฉีด',
      'รีบให้ดื่มกาแฟร้อนทันทีขณะที่ยังมึนงง',
    ],
    correctIndex: 0,
    explanationTh: 'เมื่อเกิดอาการเพลียแดดต้องพาเข้าที่ร่ม ระบายความร้อน และช่วยให้เลือดไหลเวียนไปสมองสะดวก',
  },
  {
    id: 'doc-2',
    contextTh: 'ห้องตรวจผู้ป่วยนอก',
    promptTh: 'นักเรียนมีไข้ 38.8°C ปวดเมื่อยตัว และคัดจมูก แพทย์ควรแนะนำการดูแลเบื้องต้นอย่างไร?',
    options: [
      'พักผ่อนให้เพียงพอ ดื่มน้ำอุ่น เช็ดตัวลดไข้ และรับประทานยาลดไข้ตามขนาดที่กำหนด',
      'ซื้อยาปฏิชีวนะกินเองโดยไม่ตรวจอาการ',
      'อาบน้ำเย็นจัดทันทีแล้วอดอาหารทั้งวัน',
    ],
    correctIndex: 0,
    explanationTh: 'ไข้หวัดทั่วไปดูแลด้วยการพักผ่อน ดื่มน้ำ เช็ดตัว และใช้ยาลดไข้ตามคำแนะนำแพทย์',
  },
  {
    id: 'doc-3',
    contextTh: 'แผนกทันตกรรมและโภชนาการ',
    promptTh: 'ผู้ป่วยท้องเสียและอาเจียนจากการทานอาหารไม่สะอาด ควรป้องกันภาวะขาดน้ำอย่างไร?',
    options: [
      'จิบสารละลายเกลือแร่ ORS บ่อยๆ และทานอาหารอ่อนย่อยง่าย',
      'งดดื่มน้ำทุกชนิดจนกว่าจะหาย',
      'ดื่มน้ำอัดลมและทานอาหารรสจัดเพื่อฆ่าเชื้อ',
    ],
    correctIndex: 0,
    explanationTh: 'เกลือแร่ ORS ช่วยชดเชยน้ำและแร่ธาตุที่สูญเสียจากอาการท้องเสียได้อย่างปลอดภัย',
  },
  {
    id: 'doc-4',
    contextTh: 'เวชศาสตร์ป้องกัน',
    promptTh: 'ข้อใดช่วยป้องกันอาการปวดกล้ามเนื้อและออฟฟิศซินโดรมของคนทำงานในเมืองได้ดีที่สุด?',
    options: [
      'ปรับท่านั่งให้หลังตรง พักสายตาและยืดเหยียดกล้ามเนื้อทุก 45-60 นาที',
      'นั่งก้มหน้าทำงานต่อเนื่อง 6 ชั่วโมงโดยไม่ลุกเลย',
      'นอนคว่ำเล่นโทรศัพท์มือถือวันละ 5 ชั่วโมง',
    ],
    correctIndex: 0,
    explanationTh: 'การจัดสรีระและพักยืดเหยียดสม่ำเสมอช่วยป้องกันอาการปวดคอบ่าไหล่เรื้อรัง',
  },
];

const BANKER_SCENARIOS: CareerMiniGameScenario[] = [
  {
    id: 'bnk-1',
    contextTh: 'เคาน์เตอร์สินเชื่อธนาคารกลาง',
    promptTh: 'ลูกค้าฝากเงินออมทรัพย์ 2,000 เหรียญ ดอกเบี้ย 5% ต่อรอบ เมื่อครบ 1 รอบจะได้รับเงินรวมเท่าไร?',
    options: ['2,100 เหรียญ', '2,050 เหรียญ', '2,500 เหรียญ'],
    correctIndex: 0,
    explanationTh: 'ดอกเบี้ย 5% ของ 2,000 คือ 100 เหรียญ รวมเงินต้นและดอกเบี้ยเป็น 2,100 เหรียญ',
  },
  {
    id: 'bnk-2',
    contextTh: 'ฝ่ายตรวจสอบทุจริตการเงิน',
    promptTh: 'ลูกค้ายื่นสลิปโอนเงินที่ตัวเลขวันที่และยอดโอนฟอนต์ไม่ตรงกัน ควรปฏิบัติอย่างไร?',
    options: [
      'ตรวจสอบยอดเงินเข้าจริงในระบบบัญชีก่อนอนุมัติรายการทุกครั้ง',
      'เชื่อภาพสลิปและโอนเงินทอนให้ลูกค้าทันที',
      'ลบข้อมูลสลิปทิ้งและไม่บันทึกเหตุการณ์',
    ],
    correctIndex: 0,
    explanationTh: 'ห้ามอนุมัติจากภาพสลิปเพียงอย่างเดียว ต้องตรวจสอบยอดเงินจริงในระบบธนาคารเสมอ',
  },
  {
    id: 'bnk-3',
    contextTh: 'ที่ปรึกษาวางแผนการเงิน',
    promptTh: 'ลูกค้ามีรายได้ 1,000 เหรียญ/สัปดาห์ ต้องการออมและไม่ให้เกิดหนี้เสีย ข้อใดเหมาะสมที่สุด?',
    options: [
      'แบ่งออมอย่างน้อย 20% ก่อนใช้จ่าย และกันเงินสำรองจ่ายบิลประจำวัน',
      'กู้เงินเต็มวงเงินทุกธนาคารมาซื้อของฟุ่มเฟือย',
      'ไม่จดบันทึกรายรับรายจ่ายเลย',
    ],
    correctIndex: 0,
    explanationTh: 'หลักการออมก่อนใช้และกันเงินสำรองช่วยรักษาคะแนนเครดิตสกอร์ให้สูงสม่ำเสมอ',
  },
  {
    id: 'bnk-4',
    contextTh: 'แลกเปลี่ยนเงินตราและอัญมณี',
    promptTh: 'หากอัตราแลกเปลี่ยนคือ 350 เหรียญ = 1 เพชร ลูกค้ามี 1,050 เหรียญ จะแลกได้สูงสุดกี่เพชร?',
    options: ['3 เพชร', '2 เพชร', '4 เพชร'],
    correctIndex: 0,
    explanationTh: '1,050 ÷ 350 = 3 เพชรพอดี',
  },
];

const SOFTWARE_DEV_SCENARIOS: CareerMiniGameScenario[] = [
  {
    id: 'dev-1',
    contextTh: 'ระบบตรวจจับข้อผิดพลาดอัตโนมัติ',
    promptTh: 'ระบบล็อกอินของเมืองทำงานช้าลง 10 เท่าหลังมีผู้ใช้เพิ่มขึ้น ควรเริ่มแก้จากขั้นตอนใด?',
    options: [
      'วัดประสิทธิภาพและตรวจ Query ฐานข้อมูลที่ช้า (Indexing / Caching) ก่อนปรับโค้ด',
      'ลบฐานข้อมูลผู้ใช้ทั้งหมดแล้วเริ่มเก็บใหม่',
      'เพิ่มภาพเคลื่อนไหวขนาดใหญ่บนหน้าล็อกอิน',
    ],
    correctIndex: 0,
    explanationTh: 'การทำ Profiling และปรับปรุง Database Query/Cache แก้ปัญหาคอขวดได้ตรงจุดที่สุด',
  },
  {
    id: 'dev-2',
    contextTh: 'ความปลอดภัยแอปพลิเคชัน',
    promptTh: 'เมื่อต้องการเก็บข้อมูลรหัสผ่านของพลเมืองในฐานข้อมูล วิธีใดปลอดภัยตามมาตรฐานสากล?',
    options: [
      'เข้ารหัสแบบ One-way Hash พร้อม Salt ก่อนบันทึกทุกครั้ง',
      'เก็บเป็นข้อความธรรมดาในไฟล์ข้อความเพื่อให้เปิดดูง่าย',
      'ส่งรหัสผ่านทั้งหมดเก็บไว้บนหน้าเว็บฝั่งผู้ใช้',
    ],
    correctIndex: 0,
    explanationTh: 'การ Hash ด้วยอัลกอริทึมที่ปลอดภัยและใส่ Salt ช่วยป้องกันการถอดรหัสหากข้อมูลรั่วไหล',
  },
  {
    id: 'dev-3',
    contextTh: 'AI ช่วยสรุปงานบริการชุมชน',
    promptTh: 'โมเดล AI ตอบข้อมูลระเบียบเมืองคลาดเคลื่อนในบางกรณี ควรวางระบบควบคุมอย่างไร?',
    options: [
      'เชื่อมฐานข้อมูลจริง (RAG) พร้อมให้มนุษย์ตรวจสอบและแสดงแหล่งอ้างอิง',
      'ปล่อยให้ตอบอัตโนมัติโดยไม่ต้องมีแหล่งอ้างอิง',
      'ปิดระบบเมืองทั้งหมดทันทีตลอดไป',
    ],
    correctIndex: 0,
    explanationTh: 'การใช้ข้อมูลอ้างอิงจริง (RAG) และมีขั้นตอน Human-in-the-loop ช่วยลดความคลาดเคลื่อนของ AI',
  },
];

const BUSINESS_CEO_SCENARIOS: CareerMiniGameScenario[] = [
  {
    id: 'ceo-1',
    contextTh: 'ประชุมวางแผนไตรมาส',
    promptTh: 'บริษัทมีเงินสดหมุนเวียน 1,200 เหรียญ ควรจัดสรรเงินอย่างไรเพื่อขยายกิจการอย่างมั่นคง?',
    options: [
      'แบ่งเงินลงทุนเพิ่มพนักงานที่สร้างรายได้ + กันเงินสำรองจ่ายค่าดำเนินการอย่างน้อย 30%',
      'ใช้เงินทั้งหมดซื้อของตกแต่งที่ไม่สร้างรายได้',
      'ลดเงินเดือนพนักงานทั้งหมดทันทีในวันแรก',
    ],
    correctIndex: 0,
    explanationTh: 'การลงทุนในทรัพย์สินสร้างรายได้ควบคู่เงินสำรองฉุกเฉินช่วยให้บริษัทเติบโตไม่สะดุด',
  },
  {
    id: 'ceo-2',
    contextTh: 'ขยายส่วนแบ่งตลาด',
    promptTh: 'คู่แข่งเปิดตัวสินค้าคล้ายกันในราคาถูกกว่าเล็กน้อย กลยุทธ์ใดยั่งยืนกว่าการตัดราคาขาดทุน?',
    options: [
      'ยกระดับคุณภาพบริการหลังการขายและเพิ่มจุดเด่นเฉพาะตัวของแบรนด์',
      'ขายสินค้าต่ำกว่าต้นทุนจนบริษัทขาดทุน',
      'หยุดให้บริการลูกค้าเก่าทั้งหมด',
    ],
    correctIndex: 0,
    explanationTh: 'การสร้างคุณค่าและคุณภาพบริการช่วยรักษาลูกค้าได้ดีกว่าสงครามราคาที่ทำลายกำไร',
  },
  {
    id: 'ceo-3',
    contextTh: 'การบริหารทีมงาน',
    promptTh: 'พนักงานในออฟฟิศเริ่มล้าและผลงานลดลง ผู้บริหารควรตัดสินใจอย่างไร?',
    options: [
      'จัดสมดุลปริมาณงาน มอบหมายงานให้ตรงความถนัด และให้พักผ่อนฟื้นพลัง',
      'เพิ่มโอทีหนักขึ้นอีกเท่าตัวทันที',
      'ห้ามพนักงานสื่อสารกันระหว่างวัน',
    ],
    correctIndex: 0,
    explanationTh: 'ทีมงานที่มีพลังและสมดุลชีวิตที่ดีจะสร้างผลงานคุณภาพสูงได้อย่างต่อเนื่อง',
  },
];

const SMART_FARMER_SCENARIOS: CareerMiniGameScenario[] = [
  {
    id: 'frm-1',
    contextTh: 'เซนเซอร์ความชื้นแปลงผัก 3D',
    promptTh: 'ระบบแจ้งเตือนความชื้นในดินต่ำกว่าเกณฑ์ช่วงบ่ายแดดจัด ควรจัดการน้ำอย่างไร?',
    options: [
      'ตั้งเวลารดน้ำแบบน้ำหยดช่วงเช้าตรู่หรือเย็นเพื่อลดการระเหย',
      'ฉีดน้ำแรงสูงตอนเที่ยงจัดจนดินชะล้างหน้าดิน',
      'งดรดน้ำต่อเนื่อง 5 วันจนใบเหี่ยว',
    ],
    correctIndex: 0,
    explanationTh: 'ระบบน้ำหยดช่วงเช้า/เย็นช่วยประหยัดน้ำและทำให้รากพืชดูดซึมสารอาหารได้ดี',
  },
  {
    id: 'frm-2',
    contextTh: 'เพิ่มมูลค่าผลผลิต',
    promptTh: 'เก็บเกี่ยวดอกอัญชันและข้าวได้จำนวนมาก แนวทางใดทำรายได้ในตลาดเมืองสูงสุด?',
    options: [
      'แปรรูปเป็นชาสมุนไพรหรือเบนโตะก่อนขายช่วงที่ดีมานด์ตลาดสูง',
      'ปล่อยทิ้งไว้ในยุ้งฉางโดยไม่ขาย',
      'ขายต่ำกว่าราคาเมล็ดพันธุ์ทั้งหมด',
    ],
    correctIndex: 0,
    explanationTh: 'การแปรรูปและจับจังหวะดีมานด์ตลาดช่วยเพิ่มกำไรต่อหน่วยได้ชัดเจน',
  },
  {
    id: 'frm-3',
    contextTh: 'เกษตรยั่งยืน',
    promptTh: 'หลังเก็บเกี่ยวรอบใหญ่ ดินเริ่มขาดธาตุอาหาร ควรฟื้นฟูดินอย่างไร?',
    options: [
      'ปลูกพืชหมุนเวียนและเติมปุ๋ยหมักอินทรีย์เพื่อคืนความอุดมสมบูรณ์',
      'เผาตอซังในแปลงทันที',
      'ใช้สารเคมีเกินขนาดต่อเนื่องทุกรอบ',
    ],
    correctIndex: 0,
    explanationTh: 'ปุ๋ยอินทรีย์และพืชหมุนเวียนช่วยฟื้นฟูจุลินทรีย์ดินและลดต้นทุนระยะยาว',
  },
];

const FISHERY_CAPTAIN_SCENARIOS: CareerMiniGameScenario[] = [
  {
    id: 'fsh-1',
    contextTh: 'การเดินเรือ & โลจิสติกส์ท่าเรือ',
    promptTh: 'พยากรณ์อากาศแจ้งคลื่นลมแรงบริเวณนอกฝั่ง กัปตันควรตัดสินใจอย่างไร?',
    options: [
      'ตรวจอุปกรณ์นิรภัย งดออกเรือไกล และใช้ผลผลิตจากกระชังใกล้ฝั่งที่ปลอดภัยแทน',
      'ฝ่าพายุออกไปโดยไม่แจ้งจุดหมาย',
      'ปิดเครื่องสื่อสารเดินเรือทั้งหมด',
    ],
    correctIndex: 0,
    explanationTh: 'ความปลอดภัยของลูกเรือและสินค้าต้องมาก่อน พร้อมบริหารซัพพลายจากกระชังทดแทน',
  },
  {
    id: 'fsh-2',
    contextTh: 'รักษาความสดสัตว์น้ำ',
    promptTh: 'ต้องการส่งปลากะพงและกุ้งเข้าตลาดกลางเมืองให้ได้ราคาดีที่สุด ต้องดูแลอย่างไร?',
    options: [
      'ควบคุมอุณหภูมิความเย็น (Cold Chain) และแยกขนาดเกรดคุณภาพชัดเจน',
      'วางตากแดดบนดาดฟ้าเรือจนกว่าตลาดจะเปิด',
      'คลุกเกลือจำนวนมากจนเสียรสชาติสด',
    ],
    correctIndex: 0,
    explanationTh: 'Cold Chain และการคัดเกรดช่วยรักษาความสดและเพิ่มราคาขายในตลาดกลาง',
  },
  {
    id: 'fsh-3',
    contextTh: 'อนุรักษ์ทรัพยากรน้ำ',
    promptTh: 'พบลูกปลาวัยอ่อนจำนวนมากติดมากับอวน ควรปฏิบัติอย่างไร?',
    options: [
      'ปล่อยลูกปลาคืนสู่แหล่งน้ำและใช้อุปกรณ์จับปลาขนาดตาที่เหมาะสม',
      'เก็บลูกปลาทั้งหมดไปทิ้งนอกท่าเรือ',
      'ใช้สารพิษจับปลาในแหล่งน้ำ',
    ],
    correctIndex: 0,
    explanationTh: 'การอนุรักษ์สัตว์น้ำวัยอ่อนช่วยให้ระบบนิเวศฟื้นตัวและมีผลผลิตจับได้ตลอดปี',
  },
];

const CHEF_CAFE_SCENARIOS: CareerMiniGameScenario[] = [
  {
    id: 'chf-1',
    contextTh: 'คำนวณต้นทุนเมนูคาเฟ่',
    promptTh: 'กาแฟสมุนไพรต้นทุนแก้วละ 16 บาท ต้องการตั้งราคาขายให้ได้กำไรขั้นต้นอย่างน้อย 50% ของราคาขาย ควรขายแก้วละเท่าไร?',
    options: ['32 บาท', '20 บาท', '18 บาท'],
    correctIndex: 0,
    explanationTh: 'ขาย 32 บาท หักต้นทุน 16 บาท จะได้กำไร 16 บาท คิดเป็น 50% ของราคาขาย',
  },
  {
    id: 'chf-2',
    contextTh: 'มาตรฐานความสะอาดครัว',
    promptTh: 'ระหว่างเตรียมสลัดผักสดและเนื้อสัตว์ดิบ เชฟต้องระวังเรื่องใดมากที่สุด?',
    options: [
      'แยกเขียงและมีดสำหรับอาหารปรุงสุก/ผักสด ออกจากเนื้อสัตว์ดิบ',
      'ใช้เขียงเดียวหั่นทุกอย่างพร้อมกันเพื่อความเร็ว',
      'ล้างผักด้วยน้ำยาล้างจานเข้มข้น',
    ],
    correctIndex: 0,
    explanationTh: 'การแยกอุปกรณ์ช่วยป้องกันการปนเปื้อนข้าม (Cross-contamination) เพื่อความปลอดภัยลูกค้า',
  },
  {
    id: 'chf-3',
    contextTh: 'บริหารวัตถุดิบเหลือทิ้ง',
    promptTh: 'ช่วงเย็นยังมีผลไม้สดจากฟาร์มเหลืออยู่จำนวนหนึ่ง ควรนำมาปรับใช้อย่างไร?',
    options: [
      'แปรรูปเป็นสมูทตี้หรือแยมผลไม้จัดโปรโมชันลดเหลือทิ้ง',
      'ทิ้งลงถังขยะทั้งหมดตั้งแต่บ่าย',
      'เก็บไว้โดยไม่แช่เย็นอีก 5 วันแล้วนำมาเสิร์ฟ',
    ],
    correctIndex: 0,
    explanationTh: 'การแปรรูปเป็นเมนูพิเศษช่วยลด Food Waste และเปลี่ยนต้นทุนคงเหลือเป็นรายได้',
  },
];

const ARTISAN_CRAFT_SCENARIOS: CareerMiniGameScenario[] = [
  {
    id: 'art-1',
    contextTh: 'ออกแบบผลิตภัณฑ์ท้องถิ่น',
    promptTh: 'ลูกค้าต้องการของที่ระลึกที่มีเอกลักษณ์ของเมืองจำลอง ควรออกแบบแนวทางใด?',
    options: [
      'ผสานลวดลายวัฒนธรรมท้องถิ่นเข้ากับฟังก์ชันใช้งานจริงและบรรจุภัณฑ์รักษ์โลก',
      'คัดลอกสินค้ายี่ห้ออื่นทั้งหมดโดยไม่ดัดแปลง',
      'ใช้วัสดุที่แตกหักง่ายและไม่มีการห่อกันกระแทก',
    ],
    correctIndex: 0,
    explanationTh: 'อัตลักษณ์ท้องถิ่นที่ใช้งานได้จริงพร้อมแพ็กเกจจิงดีช่วยสร้างมูลค่าเพิ่มสูง',
  },
  {
    id: 'art-2',
    contextTh: 'ตั้งราคาสินค้าแฮนด์เมด',
    promptTh: 'นอกเหนือจากค่าวัสดุอุปกรณ์ ควรคำนึงถึงต้นทุนใดในการตั้งราคางานคราฟต์?',
    options: [
      'ค่าแรงเวลาทำงาน ฝีมือออกแบบ และค่าบรรจุภัณฑ์ขนส่ง',
      'นับเฉพาะค่ากาวกับกระดาษเท่านั้น',
      'ตั้งราคาต่ำกว่าต้นทุนวัสดุเสมอ',
    ],
    correctIndex: 0,
    explanationTh: 'การคิดค่าแรงและเวลาทำงานเข้าไปในต้นทุนทำให้กิจการงานฝีมืออยู่รอดได้จริง',
  },
  {
    id: 'art-3',
    contextTh: 'จัดหน้าร้านสตูดิโอ',
    promptTh: 'ต้องการดึงดูดผู้เดินผ่านหน้าร้านเข้ามาชมงานศิลปะ ควรจัดแสดงอย่างไร?',
    options: [
      'จัดแสงสว่างให้โดดเด่น โชว์เรื่องราวเบื้องหลังงานคราฟต์ และเปิดมุมทดลองทำเวิร์กช็อป',
      'ปิดม่านหน้าร้านทึบไม่ให้เห็นสินค้าด้านใน',
      'วางสินค้ากองรวมกันบนพื้นโดยไม่มีป้ายข้อมูล',
    ],
    correctIndex: 0,
    explanationTh: 'Storytelling และกิจกรรมเวิร์กช็อปช่วยให้ผู้เข้าชมอินกับคุณค่างานคราฟต์มากขึ้น',
  },
];

const CIVIC_CREATOR_SCENARIOS: CareerMiniGameScenario[] = [
  {
    id: 'civ-1',
    contextTh: 'โครงการอาสาพัฒนาชุมชน',
    promptTh: 'ชาวเมืองเสนอไอเดียปรับปรุงลานกิจกรรมให้ผู้สูงอายุและเด็กใช้ร่วมกันได้ ควรเริ่มอย่างไร?',
    options: [
      'เปิดรับฟังความคิดเห็นทุกกลุ่มวัยและออกแบบทางลาด/พื้นที่ร่มเงาที่ปลอดภัย',
      'ตัดสินใจคนเดียวโดยไม่ถามความต้องการของชุมชน',
      'ยกเลิกโครงการทันทีเพราะกลัวยุ่งยาก',
    ],
    correctIndex: 0,
    explanationTh: 'Universal Design และการมีส่วนร่วมของชุมชนทำให้พื้นที่สาธารณะเกิดประโยชน์สูงสุด',
  },
  {
    id: 'civ-2',
    contextTh: 'รณรงค์แยกขยะในเมือง',
    promptTh: 'ทำอย่างไรให้พลเมืองร่วมแยกขยะในชีวิตประจำวันได้ต่อเนื่อง?',
    options: [
      'ตั้งจุดแยกขยะสีชัดเจน สื่อสารเข้าใจง่าย และมีระบบสะสมแต้มความดีแลกรางวัล',
      'ซ่อนถังขยะทั้งหมดเพื่อไม่ให้คนทิ้ง',
      'ปรับเงินสูงทันทีโดยไม่มีจุดทิ้งรองรับ',
    ],
    correctIndex: 0,
    explanationTh: 'ความสะดวกของจุดทิ้งควบคู่แรงจูงใจเชิงบวกช่วยสร้างพฤติกรรมแยกขยะอย่างยั่งยืน',
  },
  {
    id: 'civ-3',
    contextTh: 'เชื่อมสายสัมพันธ์เพื่อนบ้าน',
    promptTh: 'เพื่อนบ้านใหม่เพิ่งย้ายเข้ามาในย่านและยังไม่รู้จักใคร นักพัฒนาชุมชนควรทำอย่างไร?',
    options: [
      'ทักทาย แนะนำบริการสำคัญของเมือง และชวนร่วมกิจกรรมจิตอาสา',
      'ปล่อยไว้ไม่พูดคุยเลย',
      'วิจารณ์บ้านหลังใหม่ตั้งแต่วันแรก',
    ],
    correctIndex: 0,
    explanationTh: 'การต้อนรับอย่างอบอุ่นช่วยสร้างเครือข่ายชุมชนที่เข้มแข็งและช่วยเหลือกันยามลำบาก',
  },
];

const TEACHER_MENTOR_SCENARIOS: CareerMiniGameScenario[] = [
  {
    id: 'tch-1',
    contextTh: 'ห้องเรียน Active Learning',
    promptTh: 'นักเรียนในกลุ่มยังสับสนเรื่องดอกเบี้ยทบต้น ควรใช้วิธีสอนแบบใดให้เข้าใจไวที่สุด?',
    options: [
      'จำลองสถานการณ์ฝากเงินจริงในเมืองจำลอง 3D แล้วให้เปรียบเทียบตัวเลขทีละวัน',
      'สั่งคัดสูตร 100 จบโดยไม่อธิบายความหมาย',
      'ข้ามบทเรียนนี้ไปโดยไม่ตอบคำถาม',
    ],
    correctIndex: 0,
    explanationTh: 'การเชื่อมโยงคณิตศาสตร์เข้ากับสถานการณ์จำลองที่จับต้องได้ช่วยให้ผู้เรียนเข้าใจลึกซึ้ง',
  },
  {
    id: 'tch-2',
    contextTh: 'ให้คำปรึกษานักเรียน',
    promptTh: 'นักเรียนทำคะแนนแบบทดสอบรอบแรกได้น้อยและเริ่มท้อใจ ครูควรสื่อสารอย่างไร?',
    options: [
      'ชื่นชมความพยายาม วิเคราะห์จุดที่พลาดเป็นเรื่องๆ และตั้งเป้าหมายย่อยที่ทำสำเร็จได้จริง',
      'ตำหนิต่อหน้าเพื่อนทั้งห้อง',
      'บอกว่าวิชานี้ยากเกินไปไม่ต้องพยายามแล้ว',
    ],
    correctIndex: 0,
    explanationTh: 'Feedback เชิงสร้างสรรค์และเป้าหมายที่จับต้องได้ช่วยสร้าง Growth Mindset ให้ผู้เรียน',
  },
  {
    id: 'tch-3',
    contextTh: 'ออกแบบกิจกรรมห้องสมุด',
    promptTh: 'อยากกระตุ้นให้นักเรียนรักการอ่านและฝึกทักษะค้นคว้า ควรจัดกิจกรรมใด?',
    options: [
      'จัดภารกิจล่าขุมทรัพย์ความรู้และแข่งตอบคำถามเป็นทีมแบบสนุกสนาน',
      'ห้ามพูดหรือจับหนังสือหน้าชั้น',
      'เก็บหนังสือทั้งหมดไว้ในห้องปิดล็อก',
    ],
    correctIndex: 0,
    explanationTh: 'Gamification ร่วมกับการทำงานเป็นทีมช่วยเปลี่ยนการอ่านให้เป็นการผจญภัยที่น่าตื่นเต้น',
  },
];

const ARCHITECT_SCENARIOS: CareerMiniGameScenario[] = [
  {
    id: 'arc-1',
    contextTh: 'วางผังเมือง 3D',
    promptTh: 'การวางย่านที่พักอาศัย คาเฟ่ และสวนสาธารณะให้เชื่อมต่อด้วยถนนดี มีผลอย่างไรต่อเมือง?',
    options: [
      'เพิ่มค่าความสวยงาม (Beauty) การสัญจรสะดวก และดึงดูดประชากรเข้ามาอยู่อาศัยมากขึ้น',
      'ทำให้เมืองดูแออัดและไม่มีภาษีชุมชน',
      'ลดความสุขของพลเมืองลงทั้งหมด',
    ],
    correctIndex: 0,
    explanationTh: 'ผังเมืองที่สมดุลระหว่างอาคารและพื้นที่สีเขียวช่วยเพิ่มทั้งประชากรและภาษีชุมชน',
  },
  {
    id: 'arc-2',
    contextTh: 'ออกแบบอาคารประหยัดพลังงาน',
    promptTh: 'ในเขตภูมิอากาศร้อนชื้น ควรออกแบบอาคารใหม่ให้เย็นสบายโดยประหยัดไฟอย่างไร?',
    options: [
      'วางช่องลมตามทิศทางลม เพิ่มกันสาดบังแดดทิศตะวันตก และปลูกต้นไม้ให้ร่มเงา',
      'สร้างผนังกระจกทึบรอบด้านโดยไม่มีกันสาด',
      'ทาสีดำสนิททั้งหลังกลางแจ้ง',
    ],
    correctIndex: 0,
    explanationTh: 'Passive Cooling จากทิศทางลม ชายคากันแดด และต้นไม้ช่วยลดอุณหภูมิอาคารได้มาก',
  },
  {
    id: 'arc-3',
    contextTh: 'ความปลอดภัยโครงสร้าง',
    promptTh: 'ก่อนก่อสร้างทาวน์เฮาส์ 3 ชั้นบนพื้นที่ใหม่ สถาปนิกต้องตรวจสอบสิ่งใดอันดับแรก?',
    options: [
      'ขอบเขตพื้นที่ ระยะร่นปลอดภัย และไม่วางทับแนวถนนหรืออาคารเดิม',
      'รีบสร้างทันทีโดยไม่ดูผังพื้นที่',
      'วางอาคารขวางกลางถนนสายหลัก',
    ],
    correctIndex: 0,
    explanationTh: 'การเคารพระยะร่นและเส้นทางคมนาคมช่วยให้เมืองเติบโตได้อย่างเป็นระเบียบและปลอดภัย',
  },
];

const DIGITAL_CREATOR_SCENARIOS: CareerMiniGameScenario[] = [
  {
    id: 'crt-1',
    contextTh: 'ผลิตคอนเทนต์โปรโมตเมือง',
    promptTh: 'ต้องการทำวิดีโอแนะนำร้านค้าและฟาร์มในเมืองให้น่าสนใจใน 30 วินาทีแรก ควรเริ่มอย่างไร?',
    options: [
      'เปิดด้วยภาพจุดเด่นที่ดึงดูดสายตา + ประโยคชวนติดตามสั้นกระชับ (Hook)',
      'ขึ้นหน้าจอดำนิ่งๆ 15 วินาทีก่อนเริ่มพูด',
      'อ่านข้อความตัวหนังสือยาวเหยียดโดยไม่มีภาพประกอบ',
    ],
    correctIndex: 0,
    explanationTh: 'Hook ที่ชัดในช่วง 3–5 วินาทีแรกช่วยให้ผู้ชมสนใจดูเรื่องราวของชุมชนจนจบ',
  },
  {
    id: 'crt-2',
    contextTh: 'จริยธรรมสื่อดิจิทัล',
    promptTh: 'ต้องการนำเพลงและภาพถ่ายของศิลปินในชุมชนมาใช้ประกอบคลิป ควรทำอย่างไร?',
    options: [
      'ขออนุญาตเจ้าของผลงานหรือเลือกใช้สื่อ Creative Commons พร้อมให้เครดิตชัดเจน',
      'นำมาใช้และตัดเครดิตเจ้าของเดิมออก',
      'อ้างว่าเป็นผลงานของตนเองทั้งหมด',
    ],
    correctIndex: 0,
    explanationTh: 'การเคารพลิขสิทธิ์และให้เครดิตผู้สร้างสรรค์เป็นหัวใจของครีเอเตอร์มืออาชีพ',
  },
  {
    id: 'crt-3',
    contextTh: 'การสื่อสารกับผู้ติดตาม',
    promptTh: 'มีผู้ชมแสดงความเห็นติชมเรื่องคุณภาพเสียงในคลิป ครีเอเตอร์ควรตอบสนองอย่างไร?',
    options: [
      'ขอบคุณคำแนะนำอย่างสุภาพและนำไปปรับปรุงคุณภาพเสียงในคลิปถัดไป',
      'ตอบโต้ด้วยถ้อยคำรุนแรงทันที',
      'ลบช่องหนีทันที',
    ],
    correctIndex: 0,
    explanationTh: 'การรับฟัง Feedback อย่างเปิดใจช่วยพัฒนาคุณภาพงานและสร้างชุมชนแฟนคลับที่เหนียวแน่น',
  },
];

const EV_TECH_SCENARIOS: CareerMiniGameScenario[] = [
  {
    id: 'ev-1',
    contextTh: 'ระบบชาร์จยานยนต์ไฟฟ้า',
    promptTh: 'เพื่อยืดอายุการใช้งานแบตเตอรี่รถไฟฟ้า EV ในชีวิตประจำวัน ควรแนะนำผู้ใช้รถอย่างไร?',
    options: [
      'รักษาระดับแบตเตอรี่ใช้งานทั่วไปช่วง 20%–80% และหลีกเลี่ยงการปล่อยหมดเกลี้ยงบ่อยๆ',
      'ปล่อยให้แบตเหลือ 0% ทุกวันแล้วค่อยชาร์จ',
      'จอดตากแดดจัดขณะชาร์จไฟแรงสูงตลอดเวลา',
    ],
    correctIndex: 0,
    explanationTh: 'ช่วงชาร์จ 20%–80% ช่วยลดความเสื่อมของเซลล์แบตเตอรี่และรักษาสมรรถนะระยะยาว',
  },
  {
    id: 'ev-2',
    contextTh: 'ความปลอดภัยงานไฟฟ้าแรงสูง',
    promptTh: 'ก่อนซ่อมบำรุงระบบขับเคลื่อนไฟฟ้าของสกู๊ตเตอร์หรือรถยนต์ EV ต้องทำสิ่งใดเสมอ?',
    options: [
      'ตัดสวิตช์หลัก (Service Disconnect) สวมถุงมือฉนวน และวัดแรงดันไฟให้เป็นศูนย์ก่อนแตะต้อง',
      'ใช้มือเปล่าจับขั้วสายไฟขณะที่รถยังเปิดระบบอยู่',
      'ฉีดน้ำล้างแผงวงจรระหว่างต่อแบตเตอรี่',
    ],
    correctIndex: 0,
    explanationTh: 'ขั้นตอน Lockout/Tagout และอุปกรณ์ป้องกันฉนวนไฟฟ้าช่วยป้องกันอันตรายจากไฟดูดได้อย่างเด็ดขาด',
  },
  {
    id: 'ev-3',
    contextTh: 'พลังงานสะอาดในเมือง',
    promptTh: 'สถานีชาร์จรถ EV ที่ติดตั้งแผงโซลาร์เซลล์บนหลังคามีประโยชน์อย่างไรต่อเมือง?',
    options: [
      'ผลิตไฟฟ้าสะอาดลดคาร์บอนและลดภาระค่าไฟฟ้าของเมืองในระยะยาว',
      'ทำให้รถวิ่งช้าลงครึ่งหนึ่ง',
      'เพิ่มมลพิษควันเสียในย่านชุมชน',
    ],
    correctIndex: 0,
    explanationTh: 'พลังงานแสงอาทิตย์คู่กับระบบ EV ช่วยสร้างเมืองสีเขียวที่ยั่งยืนและประหยัดค่าใช้จ่าย',
  },
];

const ECOM_SCENARIOS: CareerMiniGameScenario[] = [
  {
    id: 'ecm-1',
    contextTh: 'จัดการสต็อกสินค้าออนไลน์',
    promptTh: 'สินค้าขายดีมีคำสั่งซื้อเข้ามามากขึ้นแต่คลังใกล้หมด พ่อค้าออนไลน์ควรจัดการอย่างไร?',
    options: [
      'อัปเดตจำนวนสต็อกจริงบนหน้าร้านล่วงหน้าและสั่งเติมสินค้าจากฟาร์ม/โรงงานทันเวลา',
      'รับออเดอร์เกินสต็อกไปเรื่อยๆ โดยไม่ส่งของ',
      'ปิดร้านหนีโดยไม่แจ้งลูกค้า',
    ],
    correctIndex: 0,
    explanationTh: 'การบริหารสต็อกแม่นยำช่วยป้องกันปัญหาส่งของล่าช้าและรักษาเรตติ้งร้านค้า',
  },
  {
    id: 'ecm-2',
    contextTh: 'ป้องกันปัญหาขนส่งพัสดุ',
    promptTh: 'จัดส่งผลไม้และสินค้าแปรรูปให้ลูกค้าต่างย่าน ต้องแพ็กสินค้าอย่างไร?',
    options: [
      'ห่อกันกระแทกแยกชิ้น แปะป้ายรายละเอียดชัดเจน และเลือกขนส่งที่ตรงเวลา',
      'ใส่ถุงบางๆ โยนลงกล่องรวมกันโดยไม่กันกระแทก',
      'ไม่เขียนที่อยู่ผู้รับบนกล่องพัสดุ',
    ],
    correctIndex: 0,
    explanationTh: 'บรรจุภัณฑ์ที่ได้มาตรฐานช่วยลดความเสียหายระหว่างขนส่งและทำให้ลูกค้ากลับมาซื้อซ้ำ',
  },
  {
    id: 'ecm-3',
    contextTh: 'การตลาดดิจิทัล',
    promptTh: 'หากขายชุดอาหารสุขภาพพร้อมข้าวหอมมะลิและชาสมุนไพรแบบ Bundle มักได้ผลลัพธ์อย่างไร?',
    options: [
      'ช่วยเพิ่มมูลค่าต่อคำสั่งซื้อ (Average Order Value) และลูกค้าได้สินค้าคุ้มค่ากว่าเดิม',
      'ทำให้ลูกค้าซื้อน้อยลงเสมอ',
      'ทำให้ต้นทุนขนส่งต่อชิ้นพุ่งสูงขึ้น',
    ],
    correctIndex: 0,
    explanationTh: 'การจัดเซตสินค้าที่ใช้งานคู่กันช่วยเพิ่มยอดขายและลดสัดส่วนค่าขนส่งต่อชิ้น',
  },
];

const TOURISM_GUIDE_SCENARIOS: CareerMiniGameScenario[] = [
  {
    id: 'trm-1',
    contextTh: 'นำเที่ยวเทศกาลเมือง 3D',
    promptTh: 'นักท่องเที่ยวมาเยือนเมืองครั้งแรกช่วงเทศกาล ควรจัดเส้นทางแนะนำอย่างไรให้ประทับใจ?',
    options: [
      'พาชมวัดและแลนด์มาร์กสำคัญ เล่าเรื่องวัฒนธรรมท้องถิ่น และแวะอุดหนุนร้านคาเฟ่/สินค้าชุมชน',
      'พาเดินวนในซอยตันแล้วจบทริปภายใน 2 นาที',
      'ห้ามนักท่องเที่ยวถ่ายรูปหรือถามคำถาม',
    ],
    correctIndex: 0,
    explanationTh: 'เส้นทางท่องเที่ยวที่เชื่อมวัฒนธรรมกับเศรษฐกิจชุมชนช่วยกระจายรายได้สู่ร้านค้าท้องถิ่น',
  },
  {
    id: 'trm-2',
    contextTh: 'การท่องเที่ยวอย่างรับผิดชอบ',
    promptTh: 'เมื่อพากลุ่มนักท่องเที่ยวเข้าเยี่ยมชมสวนชุมชนและวัดประจำเมือง ควรเน้นย้ำเรื่องใด?',
    options: [
      'แต่งกายสุภาพ เคารพสถานที่ รักษาความสะอาด และไม่รบกวนวิถีชีวิตชาวบ้าน',
      'เด็ดดอกไม้และผลไม้ในสวนเพื่อนบ้านตามใจชอบ',
      'ส่งเสียงดังรบกวนผู้ปฏิบัติธรรม',
    ],
    correctIndex: 0,
    explanationTh: 'การท่องเที่ยวเชิงอนุรักษ์ช่วยรักษาความสวยงามและความสุขของคนในพื้นที่อย่างยั่งยืน',
  },
  {
    id: 'trm-3',
    contextTh: 'แก้ไขสถานการณ์เฉพาะหน้า',
    promptTh: 'ฝนตกหนักกะทันหันระหว่างทัวร์เดินชมสวน มัคคุเทศก์ควรปรับแผนอย่างไร?',
    options: [
      'พาลูกทัวร์เข้าชมห้องสมุดกลางหรือพิพิธภัณฑ์ในร่มพร้อมจัดกิจกรรมชิมชาสมุนไพรแทน',
      'ปล่อยลูกทัวร์ยืนตากฝนรอจนกว่าฝนจะหยุด',
      'ยกเลิกทริปแล้วเดินกลับบ้านทันทีโดยไม่แจ้งใคร',
    ],
    correctIndex: 0,
    explanationTh: 'การเตรียมแผนสำรองในร่ม (Plan B) แสดงถึงความเป็นมืออาชีพและดูแลความประทับใจของแขก',
  },
];

const CAREER_SCENARIO_MAP: Record<LifeCityCareerId, CareerMiniGameScenario[]> = {
  police_officer: POLICE_SCENARIOS,
  doctor_medic: DOCTOR_SCENARIOS,
  banker_finance: BANKER_SCENARIOS,
  software_dev: SOFTWARE_DEV_SCENARIOS,
  business_ceo: BUSINESS_CEO_SCENARIOS,
  smart_farmer: SMART_FARMER_SCENARIOS,
  fishery_captain: FISHERY_CAPTAIN_SCENARIOS,
  chef_cafe: CHEF_CAFE_SCENARIOS,
  artisan_craft: ARTISAN_CRAFT_SCENARIOS,
  civic_creator: CIVIC_CREATOR_SCENARIOS,
  teacher_mentor: TEACHER_MENTOR_SCENARIOS,
  architect_builder: ARCHITECT_SCENARIOS,
  digital_creator: DIGITAL_CREATOR_SCENARIOS,
  ev_mobility_tech: EV_TECH_SCENARIOS,
  ecommerce_merchant: ECOM_SCENARIOS,
  tourism_guide: TOURISM_GUIDE_SCENARIOS,
};

const ROUND_SECONDS = 20;

interface CityJobMiniGameModalProps {
  isOpen: boolean;
  careerId: LifeCityCareerId;
  onClose: () => void;
  onComplete: (correctCount: number, totalRounds: number) => void;
}

const shuffleScenarioOptions = (list: CareerMiniGameScenario[]): CareerMiniGameScenario[] =>
  list.map((sc) => {
    const entries = sc.options.map((opt, idx) => ({ opt, isCorrect: idx === sc.correctIndex }));
    for (let i = entries.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = entries[i];
      entries[i] = entries[j];
      entries[j] = tmp;
    }
    return {
      ...sc,
      options: entries.map((e) => e.opt),
      correctIndex: Math.max(0, entries.findIndex((e) => e.isCorrect)),
    };
  });

export const CityJobMiniGameModal: React.FC<CityJobMiniGameModalProps> = ({
  isOpen,
  careerId,
  onClose,
  onComplete,
}) => {
  const career = CAREER_DEF_MAP[careerId] || CAREER_DEF_MAP.smart_farmer;

  const baseScenarios = useMemo(() => {
    return CAREER_SCENARIO_MAP[careerId] || POLICE_SCENARIOS;
  }, [careerId]);

  const [scenarios, setScenarios] = useState<CareerMiniGameScenario[]>(() =>
    shuffleScenarioOptions(baseScenarios)
  );
  const [phase, setPhase] = useState<GamePhase>('READY');
  const [roundIndex, setRoundIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(ROUND_SECONDS);

  useEffect(() => {
    if (!isOpen) return;
    setScenarios(shuffleScenarioOptions(baseScenarios));
    setPhase('READY');
    setRoundIndex(0);
    setSelectedOption(null);
    setCorrectCount(0);
    setSecondsLeft(ROUND_SECONDS);
  }, [isOpen, careerId, baseScenarios]);

  useEffect(() => {
    if (!isOpen || phase !== 'PLAYING' || selectedOption !== null) return;
    if (secondsLeft <= 0) {
      setSelectedOption(-1);
      farmAudio.playSfx('weed');
      return;
    }
    const timer = window.setTimeout(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [isOpen, phase, selectedOption, secondsLeft]);

  if (!isOpen) return null;

  const currentScenario = scenarios[roundIndex] || scenarios[0];
  const totalRounds = scenarios.length;

  const RoleIcon =
    careerId === 'police_officer'
      ? Shield
      : careerId === 'doctor_medic'
        ? HeartPulse
        : careerId === 'banker_finance'
          ? Landmark
          : careerId === 'software_dev'
            ? Cpu
            : careerId === 'business_ceo'
              ? Building2
              : careerId === 'smart_farmer'
                ? Sprout
                : careerId === 'fishery_captain'
                  ? Ship
                  : careerId === 'chef_cafe'
                    ? Utensils
                    : careerId === 'artisan_craft'
                      ? Palette
                      : careerId === 'civic_creator'
                        ? HeartHandshake
                        : careerId === 'teacher_mentor'
                          ? BookOpen
                          : careerId === 'architect_builder'
                            ? Hammer
                            : careerId === 'digital_creator'
                              ? Video
                              : careerId === 'ev_mobility_tech'
                                ? Zap
                                : careerId === 'ecommerce_merchant'
                                  ? ShoppingBag
                                  : careerId === 'tourism_guide'
                                    ? Compass
                                    : Briefcase;

  const startGame = () => {
    farmAudio.playSfx('open');
    setScenarios(shuffleScenarioOptions(baseScenarios));
    setPhase('PLAYING');
    setRoundIndex(0);
    setSelectedOption(null);
    setCorrectCount(0);
    setSecondsLeft(ROUND_SECONDS);
  };

  const handlePickOption = (idx: number) => {
    if (selectedOption !== null) return;
    setSelectedOption(idx);
    const isCorrect = idx === currentScenario.correctIndex;
    if (isCorrect) {
      setCorrectCount((c) => c + 1);
      farmAudio.playSfx('coin');
    } else {
      farmAudio.playSfx('weed');
    }
  };

  const handleNextRound = () => {
    if (roundIndex + 1 >= totalRounds) {
      farmAudio.playSfx('levelUp');
      setPhase('RESULT');
      return;
    }
    setRoundIndex((i) => i + 1);
    setSelectedOption(null);
    setSecondsLeft(ROUND_SECONDS);
  };

  const accuracyPct = Math.round((correctCount / Math.max(1, totalRounds)) * 100);
  const multiplierPreview = (1.0 + (correctCount / Math.max(1, totalRounds)) * 0.8).toFixed(2);

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={`มินิเกมเข้ากะอาชีพ ${career.nameTh}`}
    >
      <div className="game-panel w-full max-w-2xl rounded-3xl overflow-hidden text-[#2C2218]">
        {/* Top HUD Header */}
        <header className="game-header-bar px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="w-10 h-10 rounded-xl border-2 border-white/80 flex items-center justify-center text-white shrink-0 shadow-sm"
              style={{ backgroundColor: career.accentColor }}
            >
              <RoleIcon className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-black text-[#2C2218] truncate">
                ภารกิจเข้ากะ: {career.nameTh}
              </h3>
              <p className="text-[11px] font-bold text-[#6E5C46] truncate">
                {career.workplaceNameTh} · โบนัสสูงสุด ×1.80 เงินเดือน
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดมินิเกม"
            className="game-btn-cream min-h-[36px] min-w-[36px] rounded-xl flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        {/* READY MENU */}
        {phase === 'READY' && (
          <div className="p-5 sm:p-6 space-y-5">
            <div className="space-y-2">
              <p className="text-xs font-black text-amber-700">พร้อมปฏิบัติหน้าที่ประจำกะ</p>
              <h4 className="text-lg font-black text-[#2C2218]">
                ทำภารกิจตัดสินใจ {totalRounds} สถานการณ์เพื่อรับโบนัสเหรียญเพิ่ม
              </h4>
              <p className="text-xs text-[#5B4935] leading-relaxed">
                เลือกคำตอบที่ถูกต้องภายใน {ROUND_SECONDS} วินาทีต่อข้อ ยิ่งตอบถูกมาก ตัวคูณรายได้ประจำกะยิ่งสูง (สูงสุด ×1.80 ของเงินเดือนพื้นฐาน {career.baseSalary} เหรียญ)
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3 text-xs tabular-nums">
              <div className="game-slot p-3 rounded-xl">
                <p className="font-bold text-[#6E5C46]">จำนวนรอบ</p>
                <p className="text-sm font-black text-[#2C2218] mt-0.5">{totalRounds} ด่าน</p>
              </div>
              <div className="game-slot p-3 rounded-xl">
                <p className="font-bold text-[#6E5C46]">เวลาต่อข้อ</p>
                <p className="text-sm font-black text-sky-700 mt-0.5">{ROUND_SECONDS} วินาที</p>
              </div>
              <div className="game-slot p-3 rounded-xl">
                <p className="font-bold text-[#6E5C46]">รางวัลสูงสุด</p>
                <p className="text-sm font-black text-emerald-700 mt-0.5">
                  ~{Math.round(career.baseSalary * 1.8)}+ เหรียญ
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="game-btn-cream min-h-[40px] px-4 rounded-xl text-xs font-black cursor-pointer whitespace-nowrap"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                onClick={startGame}
                className="game-btn-emerald min-h-[40px] px-5 rounded-xl text-xs font-black cursor-pointer whitespace-nowrap"
              >
                เริ่มปฏิบัติหน้าที่
              </button>
            </div>
          </div>
        )}

        {/* ACTIVE PLAYING */}
        {phase === 'PLAYING' && (
          <div className="p-5 sm:p-6 space-y-4">
            {/* Compact Status Bar */}
            <div className="game-slot rounded-xl px-3 py-2 flex items-center justify-between gap-3 text-xs tabular-nums">
              <span className="font-black text-[#2C2218]">
                ด่านที่ {roundIndex + 1}/{totalRounds} · {currentScenario.contextTh}
              </span>
              <div className="flex items-center gap-3">
                <span className="font-black text-emerald-700">ถูก {correctCount} ข้อ</span>
                <span
                  className={`font-black inline-flex items-center gap-1 ${
                    secondsLeft <= 5 ? 'text-rose-600' : 'text-sky-700'
                  }`}
                >
                  <Clock className="w-3.5 h-3.5" />
                  {secondsLeft}s
                </span>
              </div>
            </div>

            <div className="w-full h-2.5 rounded-full bg-[#eadbbd] border border-[#d5bf94] overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  secondsLeft <= 5 ? 'bg-gradient-to-r from-rose-400 to-rose-600' : 'bg-gradient-to-r from-sky-400 to-emerald-400'
                }`}
                style={{ width: `${Math.round((secondsLeft / ROUND_SECONDS) * 100)}%` }}
              />
            </div>

            <h4 className="text-sm sm:text-base font-black text-[#2C2218] leading-relaxed">
              {currentScenario.promptTh}
            </h4>

            <div className="space-y-2.5">
              {currentScenario.options.map((opt, idx) => {
                const isPicked = selectedOption === idx;
                const isCorrect = idx === currentScenario.correctIndex;
                const reveal = selectedOption !== null;
                let styleClass =
                  'game-card hover:brightness-105 text-[#2C2218]';
                if (reveal) {
                  if (isCorrect) {
                    styleClass = 'game-btn-emerald';
                  } else if (isPicked) {
                    styleClass = 'game-btn-rose';
                  } else {
                    styleClass = 'game-slot text-[#8b775e] opacity-70';
                  }
                }
                return (
                  <button
                    key={opt}
                    type="button"
                    disabled={reveal}
                    onClick={() => handlePickOption(idx)}
                    className={`w-full min-h-[46px] px-4 py-3 rounded-xl text-left text-xs sm:text-sm font-bold flex items-center justify-between gap-3 cursor-pointer ${styleClass}`}
                  >
                    <span>{opt}</span>
                    {reveal && isCorrect && (
                      <CheckCircle2 className="w-4 h-4 text-white shrink-0" />
                    )}
                    {reveal && isPicked && !isCorrect && (
                      <XCircle className="w-4 h-4 text-white shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>

            {selectedOption !== null && (
              <div className="pt-2 space-y-3">
                <p className="game-slot text-xs font-semibold text-[#5B4935] rounded-xl p-3">
                  {selectedOption === -1 ? 'หมดเวลา! ' : ''}
                  {currentScenario.explanationTh}
                </p>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleNextRound}
                    className="game-btn-sky min-h-[40px] px-5 rounded-xl text-xs font-black cursor-pointer whitespace-nowrap"
                  >
                    {roundIndex + 1 >= totalRounds ? 'สรุปผลงานเข้ากะ' : 'ด่านถัดไป'}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* RESULT SUMMARY */}
        {phase === 'RESULT' && (
          <div className="p-5 sm:p-6 space-y-5">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-500 border-2 border-white text-white flex items-center justify-center shrink-0 shadow-md">
                <Sparkles className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-black text-emerald-700">สรุปผลปฏิบัติหน้าที่</p>
                <h4 className="text-lg font-black text-[#2C2218] tabular-nums">
                  ทำสำเร็จ {correctCount}/{totalRounds} ด่าน ({accuracyPct}%)
                </h4>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs tabular-nums">
              <div className="game-slot p-3.5 rounded-xl">
                <p className="font-bold text-[#6E5C46]">ตัวคูณรายได้มินิเกม</p>
                <p className="text-base font-black text-amber-700 mt-0.5">×{multiplierPreview}</p>
              </div>
              <div className="game-slot p-3.5 rounded-xl">
                <p className="font-bold text-[#6E5C46]">Career XP ที่ได้รับ</p>
                <p className="text-base font-black text-sky-700 mt-0.5">
                  +{24 + Math.round((correctCount / totalRounds) * 30)} XP
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={startGame}
                className="game-btn-cream min-h-[40px] px-4 rounded-xl text-xs font-black cursor-pointer whitespace-nowrap"
              >
                เล่นอีกครั้ง
              </button>
              <button
                type="button"
                onClick={() => {
                  onComplete(correctCount, totalRounds);
                  onClose();
                }}
                className="game-btn-emerald min-h-[40px] px-5 rounded-xl text-xs font-black cursor-pointer whitespace-nowrap"
              >
                รับเหรียญรางวัลเข้าบัญชี
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
