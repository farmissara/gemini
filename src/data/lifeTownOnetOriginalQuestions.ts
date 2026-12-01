import type { LearningStrandId, QuizQuestion } from '../types';

export const createOnetChoiceQuestion = (
  id: string,
  gradeLevel: string,
  strand: LearningStrandId,
  subject: string,
  questionTh: string,
  options: string[],
  correctIndex: number,
  explanationTh: string
): QuizQuestion => ({
  id,
  gradeLevel,
  strand,
  subject,
  questionTh,
  questionEn: '',
  options,
  correctIndex,
  explanationTh,
  category: 'onet',
  points: 10,
  response: { type: 'choice' },
});

export const LIFETOWN_ONET_ORIGINAL_QUESTIONS: QuizQuestion[] = [
  {
    ...createOnetChoiceQuestion(
      'lifetown-onet-p6-thai-ordering-01',
      'ป.6',
      'thai',
      'ภาษาไทย',
      'เรียงขั้นตอนการเขียนย่อหน้าให้เป็นลำดับที่เหมาะสม',
      [
        'กำหนดใจความสำคัญ → เรียงรายละเอียด → ตรวจทาน',
        'ตรวจทาน → เรียงรายละเอียด → กำหนดใจความสำคัญ',
        'เรียงรายละเอียด → ตรวจทาน → กำหนดใจความสำคัญ',
        'กำหนดใจความสำคัญ → ตรวจทาน → เรียงรายละเอียด',
      ],
      0,
      'เริ่มจากกำหนดใจความสำคัญ แล้วจึงเรียงรายละเอียดให้สัมพันธ์กันและตรวจทานตอนท้าย'
    ),
    response: {
      type: 'ordering',
      items: ['กำหนดใจความสำคัญ', 'เรียงรายละเอียด', 'ตรวจทาน'],
      correctOrder: [0, 1, 2],
    },
  },
  createOnetChoiceQuestion(
    'lifetown-onet-p6-english-starter-01',
    'ป.6',
    'foreign_lang',
    'ภาษาอังกฤษ',
    'Mali and her brother ___ their school garden every Friday.',
    ['water', 'waters', 'watering', 'watered'],
    0,
    'ประธาน Mali and her brother เป็นพหูพจน์ จึงใช้กริยารูปพื้นฐาน water'
  ),
  {
    ...createOnetChoiceQuestion(
      'lifetown-onet-p6-math-number-01',
      'ป.6',
      'math',
      'คณิตศาสตร์',
      'แผนภูมิแสดงจำนวนหนังสือที่นักเรียนยืมใน 4 วัน จงหาจำนวนรวมทั้งหมด',
      ['24 เล่ม', '22 เล่ม', '26 เล่ม', '28 เล่ม'],
      0,
      'รวมจำนวนหนังสือทั้งสี่วันได้ 24 เล่ม'
    ),
    imageUrl: '/images/lifetown-onet/p6-books-chart.svg',
    imageAltTh: 'แผนภูมิแท่งแสดงจำนวนหนังสือที่ยืมในแต่ละวัน',
    response: { type: 'number', answer: 24, unit: 'เล่ม' },
  },
  {
    ...createOnetChoiceQuestion(
      'lifetown-onet-p6-science-group-01',
      'ป.6',
      'science_tech',
      'วิทยาศาสตร์',
      'พิจารณาข้อความเกี่ยวกับวงจรไฟฟ้าอย่างง่ายจากภาพ แล้วเลือกว่าข้อความถูกหรือผิด',
      ['ถูกทุกข้อความ', 'ผิดทุกข้อความ', 'ถูกเฉพาะข้อ 1', 'ถูกเฉพาะข้อ 2'],
      0,
      'วงจรจะทำงานเมื่อเป็นวงจรปิดและหลอดไฟต่ออยู่ในเส้นทางกระแสไฟฟ้า'
    ),
    imageUrl: '/images/lifetown-onet/p6-circuit.svg',
    imageAltTh: 'ภาพวงจรไฟฟ้าอย่างง่ายที่มีแบตเตอรี่ สวิตช์ และหลอดไฟ',
    response: {
      type: 'true_false_group',
      statements: [
        { text: 'เมื่อปิดสวิตช์ วงจรเป็นวงจรปิด', isTrue: true },
        { text: 'ถ้าสายไฟขาด หลอดไฟยังสว่างได้ตามปกติ', isTrue: false },
        { text: 'วงจรเปิดทำให้กระแสไฟฟ้าไหลได้ครบวงจร', isTrue: false },
      ],
    },
  },
  createOnetChoiceQuestion(
    'lifetown-onet-m3-thai-01',
    'ม.3',
    'thai',
    'ภาษาไทย',
    'ข้อความใดแสดงความสัมพันธ์ระหว่างเหตุและผลได้ชัดเจนที่สุด',
    [
      'เนื่องจากฝนตกหนัก การแข่งขันกีฬาจึงเลื่อนออกไป',
      'การแข่งขันกีฬาและฝนตกหนักจัดในวันเดียวกัน',
      'ฝนตกหนักอาจมีเมฆสีเทาและสนามกว้าง',
      'การแข่งขันกีฬาเป็นกิจกรรมที่นักเรียนชอบ',
    ],
    0,
    'คำว่า “เนื่องจาก...จึง...” เชื่อมสาเหตุคือฝนตกหนักกับผลคือการเลื่อนการแข่งขัน'
  ),
  createOnetChoiceQuestion(
    'lifetown-onet-m3-english-starter-01',
    'ม.3',
    'foreign_lang',
    'ภาษาอังกฤษ',
    'If students ___ reusable bottles, they can reduce plastic waste.',
    ['use', 'uses', 'used', 'using'],
    0,
    'ประโยคเงื่อนไขแบบทั่วไปใช้ present simple ทั้งในส่วน if-clause และผลที่ตามมา'
  ),
  {
    ...createOnetChoiceQuestion(
      'lifetown-onet-m3-math-number-01',
      'ม.3',
      'math',
      'คณิตศาสตร์',
      'จากรูปสามเหลี่ยมมุมฉาก จงหาความยาวด้านตรงข้ามมุมฉาก',
      ['13 หน่วย', '11 หน่วย', '15 หน่วย', '17 หน่วย'],
      0,
      'ใช้ทฤษฎีบทพีทาโกรัส: ด้านตรงข้ามมุมฉากยาว √(5² + 12²) = 13 หน่วย'
    ),
    imageUrl: '/images/lifetown-onet/m3-right-triangle.svg',
    imageAltTh: 'รูปสามเหลี่ยมมุมฉากที่มีด้านประกอบมุมฉากยาว 5 และ 12 หน่วย',
    response: { type: 'number', answer: 13, unit: 'หน่วย' },
  },
  {
    ...createOnetChoiceQuestion(
      'lifetown-onet-m3-science-group-01',
      'ม.3',
      'science_tech',
      'วิทยาศาสตร์',
      'พิจารณาข้อความเกี่ยวกับการถ่ายทอดพลังงานในห่วงโซ่อาหาร แล้วเลือกว่าข้อความถูกหรือผิด',
      ['ถูกทุกข้อความ', 'ผิดทุกข้อความ', 'ถูกเฉพาะข้อ 1', 'ถูกเฉพาะข้อ 2'],
      0,
      'ผู้ผลิตสร้างอาหารเองได้ ส่วนผู้บริโภคได้รับพลังงานจากการกินสิ่งมีชีวิตอื่น'
    ),
    response: {
      type: 'true_false_group',
      statements: [
        { text: 'พืชสีเขียวเป็นผู้ผลิตในห่วงโซ่อาหาร', isTrue: true },
        { text: 'พลังงานถ่ายทอดจากผู้บริโภคไปยังผู้ผลิตเป็นทิศทางหลัก', isTrue: false },
        { text: 'พลังงานที่ถ่ายทอดไปยังลำดับผู้บริโภคที่สูงขึ้นมีแนวโน้มลดลง', isTrue: true },
      ],
    },
  },
];

export const ONET_2568_PAPER_SPECS = {
  'ป.6': {
    thai: { total: 21, choice: 20, ordering: 1 },
    foreign_lang: { total: 32, choice: 32 },
    math: { total: 15, choice: 11, number: 4 },
    science_tech: { total: 20, choice: 18, true_false_group: 2 },
  },
  'ม.3': {
    thai: { total: 29, choice: 25, choice_5_options: 4 },
    foreign_lang: { total: 32, choice: 32 },
    math: { total: 20, choice: 16, number: 4 },
    science_tech: { total: 35, choice: 32, true_false_group: 3 },
  },
} as const;

export type OnetGradeKey = keyof typeof ONET_2568_PAPER_SPECS;
export type OnetSubjectStrand = keyof (typeof ONET_2568_PAPER_SPECS)['ป.6'];
