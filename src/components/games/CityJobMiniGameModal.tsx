import React, { useEffect, useMemo, useState } from 'react';
import {
  Briefcase,
  CheckCircle2,
  Clock,
  HeartPulse,
  Landmark,
  Shield,
  Sparkles,
  X,
  XCircle,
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

const GENERAL_CAREER_SCENARIOS: CareerMiniGameScenario[] = [
  {
    id: 'gen-1',
    contextTh: 'บริหารกิจการและตลาดชุมชน',
    promptTh: 'ต้นทุนชงชาอัญชันแก้วละ 18 เหรียญ ขายแก้วละ 35 เหรียญ หากขายได้ 20 แก้ว จะได้กำไรสุทธิเท่าไร?',
    options: ['340 เหรียญ', '380 เหรียญ', '700 เหรียญ'],
    correctIndex: 0,
    explanationTh: 'กำไรต่อแก้ว 35 - 18 = 17 เหรียญ ขาย 20 แก้วจะได้กำไร 17 × 20 = 340 เหรียญ',
  },
  {
    id: 'gen-2',
    contextTh: 'นวัตกรรมและเทคโนโลยีเมือง',
    promptTh: 'หากต้องการขยายกิจการให้มั่นคงและลดรายจ่ายพลังงานรายวันในเมืองจำลอง ควรลงทุนข้อใด?',
    options: [
      'อัปเกรดยานพาหนะไฟฟ้า EV และซื้ออสังหาริมทรัพย์ปล่อยเช่าสร้างรายได้สม่ำเสมอ',
      'กู้เงินดอกเบี้ยสูงมาเล่นสลากทั้งหมด',
      'ปล่อยให้พลังงานหมดและป่วยเรื้อรังโดยไม่รักษา',
    ],
    correctIndex: 0,
    explanationTh: 'รถ EV ช่วยลดการใช้พลังงานทุกกะการทำงาน ส่วนอสังหาฯ ช่วยสร้างรายได้ประจำวัน',
  },
  {
    id: 'gen-3',
    contextTh: 'บริการลูกค้าและคุณภาพชุมชน',
    promptTh: 'ตลาดกลางวันไหนที่ราคาสินค้าโภคภัณฑ์ปรับลดลงต่ำกว่าค่าเฉลี่ย ควรตัดสินใจอย่างไร?',
    options: [
      'ทยอยซื้อเก็บไว้ตอนราคาต่ำ แล้วรอขายทำกำไรเมื่อกราฟราคาปรับตัวขึ้น',
      'รีบขายขาดทุนทั้งหมดทันที',
      'กู้เงินนอกระบบมาซื้อของที่ไม่จำเป็น',
    ],
    correctIndex: 0,
    explanationTh: 'การสังเกตกราฟราคาตลาดแล้วซื้อต่ำขายสูงช่วยเพิ่มความมั่งคั่งสุทธิอย่างยั่งยืน',
  },
  {
    id: 'gen-4',
    contextTh: 'เศรษฐกิจพอเพียงและเกษตรสมัยใหม่',
    promptTh: 'ผลผลิตจากฟาร์มเมื่อนำมาแปรรูปเป็นเมนูคาเฟ่ก่อนนำไปขายในตลาดกลาง มีข้อดีอย่างไร?',
    options: [
      'ช่วยเพิ่มมูลค่าสินค้าและได้ราคาขายต่อชิ้นสูงกว่าการขายวัตถุดิบสด',
      'ทำให้สินค้าขายไม่ได้ราคา',
      'เสียต้นทุนเพิ่มโดยไม่มีกำไร',
    ],
    correctIndex: 0,
    explanationTh: 'การแปรรูปสินค้าเกษตรเพิ่มมูลค่าและสอดคล้องกับความต้องการของตลาดเมือง',
  },
];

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
    if (careerId === 'police_officer') return POLICE_SCENARIOS;
    if (careerId === 'doctor_medic') return DOCTOR_SCENARIOS;
    if (careerId === 'banker_finance') return BANKER_SCENARIOS;
    return GENERAL_CAREER_SCENARIOS;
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
      className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={`มินิเกมเข้ากะอาชีพ ${career.nameTh}`}
    >
      <div className="w-full max-w-2xl rounded-2xl bg-[#0F172A] border border-white/[0.12] shadow-2xl overflow-hidden text-slate-100">
        {/* Top HUD Header */}
        <header className="px-4 sm:px-5 py-3.5 border-b border-white/[0.08] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center text-white shrink-0"
              style={{ backgroundColor: career.accentColor }}
            >
              <RoleIcon className="w-4.5 h-4.5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-white truncate">
                ภารกิจเข้ากะ: {career.nameTh}
              </h3>
              <p className="text-[11px] text-slate-400 truncate">
                {career.workplaceNameTh} · โบนัสสูงสุด ×1.80 เงินเดือน
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดมินิเกม"
            className="min-h-[36px] min-w-[36px] rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/[0.08] text-slate-300 flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        {/* READY MENU */}
        {phase === 'READY' && (
          <div className="p-5 sm:p-6 space-y-5">
            <div className="space-y-2">
              <p className="text-xs font-semibold text-amber-300">พร้อมปฏิบัติหน้าที่ประจำกะ</p>
              <h4 className="text-lg font-bold text-white">
                ทำภารกิจตัดสินใจ {totalRounds} สถานการณ์เพื่อรับโบนัสเหรียญเพิ่ม
              </h4>
              <p className="text-xs text-slate-300 leading-relaxed">
                เลือกคำตอบที่ถูกต้องภายใน {ROUND_SECONDS} วินาทีต่อข้อ ยิ่งตอบถูกมาก ตัวคูณรายได้ประจำกะยิ่งสูง (สูงสุด ×1.80 ของเงินเดือนพื้นฐาน {career.baseSalary} เหรียญ)
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3 text-xs tabular-nums">
              <div className="p-3 rounded-xl bg-slate-950/70 border border-white/[0.07]">
                <p className="text-slate-400">จำนวนรอบ</p>
                <p className="text-sm font-bold text-white mt-0.5">{totalRounds} ด่าน</p>
              </div>
              <div className="p-3 rounded-xl bg-slate-950/70 border border-white/[0.07]">
                <p className="text-slate-400">เวลาต่อข้อ</p>
                <p className="text-sm font-bold text-cyan-300 mt-0.5">{ROUND_SECONDS} วินาที</p>
              </div>
              <div className="p-3 rounded-xl bg-slate-950/70 border border-white/[0.07]">
                <p className="text-slate-400">รางวัลสูงสุด</p>
                <p className="text-sm font-bold text-emerald-400 mt-0.5">
                  ~{Math.round(career.baseSalary * 1.8)}+ เหรียญ
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[40px] px-4 rounded-xl border border-white/[0.12] bg-slate-900 hover:bg-slate-800 text-xs font-semibold text-slate-300 cursor-pointer whitespace-nowrap"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                onClick={startGame}
                className="min-h-[40px] px-5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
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
            <div className="flex items-center justify-between gap-3 text-xs tabular-nums">
              <span className="font-semibold text-slate-300">
                ด่านที่ {roundIndex + 1}/{totalRounds} · {currentScenario.contextTh}
              </span>
              <div className="flex items-center gap-3">
                <span className="font-bold text-emerald-400">ถูก {correctCount} ข้อ</span>
                <span
                  className={`font-bold inline-flex items-center gap-1 ${
                    secondsLeft <= 5 ? 'text-rose-400' : 'text-cyan-300'
                  }`}
                >
                  <Clock className="w-3.5 h-3.5" />
                  {secondsLeft}s
                </span>
              </div>
            </div>

            <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  secondsLeft <= 5 ? 'bg-rose-500' : 'bg-cyan-400'
                }`}
                style={{ width: `${Math.round((secondsLeft / ROUND_SECONDS) * 100)}%` }}
              />
            </div>

            <h4 className="text-sm sm:text-base font-bold text-white leading-relaxed">
              {currentScenario.promptTh}
            </h4>

            <div className="space-y-2.5">
              {currentScenario.options.map((opt, idx) => {
                const isPicked = selectedOption === idx;
                const isCorrect = idx === currentScenario.correctIndex;
                const reveal = selectedOption !== null;
                let styleClass =
                  'bg-slate-950/75 border-white/[0.1] hover:border-indigo-400/60 hover:bg-slate-900 text-slate-100';
                if (reveal) {
                  if (isCorrect) {
                    styleClass = 'bg-emerald-950/60 border-emerald-400 text-emerald-100';
                  } else if (isPicked) {
                    styleClass = 'bg-rose-950/60 border-rose-400 text-rose-100';
                  } else {
                    styleClass = 'bg-slate-950/40 border-white/[0.05] text-slate-500';
                  }
                }
                return (
                  <button
                    key={opt}
                    type="button"
                    disabled={reveal}
                    onClick={() => handlePickOption(idx)}
                    className={`w-full min-h-[46px] px-4 py-3 rounded-xl border text-left text-xs sm:text-sm font-medium flex items-center justify-between gap-3 transition cursor-pointer ${styleClass}`}
                  >
                    <span>{opt}</span>
                    {reveal && isCorrect && (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    )}
                    {reveal && isPicked && !isCorrect && (
                      <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>

            {selectedOption !== null && (
              <div className="pt-2 space-y-3">
                <p className="text-xs text-slate-300 bg-slate-950/70 border border-white/[0.07] rounded-xl p-3">
                  {selectedOption === -1 ? 'หมดเวลา! ' : ''}
                  {currentScenario.explanationTh}
                </p>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleNextRound}
                    className="min-h-[40px] px-5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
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
              <div className="w-11 h-11 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-semibold text-emerald-300">สรุปผลปฏิบัติหน้าที่</p>
                <h4 className="text-lg font-bold text-white tabular-nums">
                  ทำสำเร็จ {correctCount}/{totalRounds} ด่าน ({accuracyPct}%)
                </h4>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs tabular-nums">
              <div className="p-3.5 rounded-xl bg-slate-950/75 border border-white/[0.08]">
                <p className="text-slate-400">ตัวคูณรายได้มินิเกม</p>
                <p className="text-base font-bold text-amber-300 mt-0.5">×{multiplierPreview}</p>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-950/75 border border-white/[0.08]">
                <p className="text-slate-400">Career XP ที่ได้รับ</p>
                <p className="text-base font-bold text-cyan-300 mt-0.5">
                  +{24 + Math.round((correctCount / totalRounds) * 30)} XP
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={startGame}
                className="min-h-[40px] px-4 rounded-xl border border-white/[0.12] bg-slate-900 hover:bg-slate-800 text-xs font-semibold text-slate-200 cursor-pointer whitespace-nowrap"
              >
                เล่นอีกครั้ง
              </button>
              <button
                type="button"
                onClick={() => {
                  onComplete(correctCount, totalRounds);
                  onClose();
                }}
                className="min-h-[40px] px-5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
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
