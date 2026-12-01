import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { LearningStrandId, QuizQuestion } from '../types';
import {
  LIFETOWN_ONET_ORIGINAL_QUESTIONS,
  ONET_2568_PAPER_SPECS,
  type OnetSubjectStrand,
} from '../data/lifeTownOnetOriginalQuestions';
import {
  getLifeTownOnetPaperQuestions,
  LIFETOWN_ONET_COMPLETION_QUESTIONS,
} from '../data/lifeTownOnetQuestionCompletion';
import { LIFETOWN_SCHOOL_SUPPLEMENTAL_QUESTIONS } from '../data/lifeTownSchoolSupplementalQuestions';
import {
  createEmptyLearningProgress,
  getTodayCourseContext,
  isQuestionSuitableForGrade,
  markLearningRewarded,
  selectLearningPassportQuestions,
  updateLearningReviewProgress,
} from './lifeTownLearningEngine';
import { evaluateQuizAnswer } from './lifeTownQuizAnswer';
import { summarizeLifeTownLearningEvents } from './lifeTownLearningStore';

const question = (
  id: string,
  gradeLevel: string,
  strand: LearningStrandId,
  category: QuizQuestion['category'] = 'onet'
): QuizQuestion => ({
  id,
  subject: strand === 'math' ? 'คณิตศาสตร์' : 'วิทยาศาสตร์',
  strand,
  gradeLevel,
  questionTh: `คำถาม ${id}`,
  questionEn: '',
  options: ['ก', 'ข', 'ค', 'ง'],
  correctIndex: 0,
  explanationTh: 'เพราะทดสอบความเข้าใจ',
  category,
  points: 10,
});

describe('LifeTown learning passport engine', () => {
  it('builds full original practice sets matching the 2568 O-NET item counts', () => {
    const bank = [...LIFETOWN_ONET_ORIGINAL_QUESTIONS, ...LIFETOWN_ONET_COMPLETION_QUESTIONS];
    const strands: OnetSubjectStrand[] = ['thai', 'foreign_lang', 'math', 'science_tech'];

    for (const gradeLevel of ['ป.6', 'ม.3'] as const) {
      for (const strand of strands) {
        const targetCount = ONET_2568_PAPER_SPECS[gradeLevel][strand].total;
        const subjectBank = bank.filter(
          (item) => item.gradeLevel === gradeLevel && item.strand === strand
        );
        const selected = selectLearningPassportQuestions({
          questions: subjectBank,
          studentGradeLevel: gradeLevel,
          dateKey: '2026-12-01',
          userId: 'student-1',
          progress: createEmptyLearningProgress(),
          mode: 'onet',
          requiredStrand: strand,
          limit: targetCount,
        });

        assert.equal(subjectBank.length, targetCount, `${gradeLevel} ${strand} authored item count`);
        assert.equal(selected.length, targetCount, `${gradeLevel} ${strand} selectable item count`);
      }
    }

    assert.equal(new Set(bank.map((item) => item.id)).size, bank.length);
    assert.equal(bank.filter((item) => item.gradeLevel === 'ป.6' && item.strand === 'thai' && item.response?.type === 'ordering').length, 1);
    assert.equal(bank.filter((item) => item.gradeLevel === 'ป.6' && item.strand === 'math' && item.response?.type === 'number').length, 4);
    assert.equal(bank.filter((item) => item.gradeLevel === 'ป.6' && item.strand === 'science_tech' && item.response?.type === 'true_false_group').length, 2);
    assert.equal(bank.filter((item) => item.gradeLevel === 'ม.3' && item.strand === 'thai' && item.options.length === 5).length, 4);
    assert.equal(bank.filter((item) => item.gradeLevel === 'ม.3' && item.strand === 'math' && item.response?.type === 'number').length, 4);
    assert.equal(bank.filter((item) => item.gradeLevel === 'ม.3' && item.strand === 'science_tech' && item.response?.type === 'true_false_group').length, 3);
  });

  it('keeps complete O-NET papers isolated from other O-NET-tagged practice questions', () => {
    const extraPracticeQuestion = question('extra-onet-practice', 'ม.3', 'science_tech');
    const paper = getLifeTownOnetPaperQuestions('ม.3', 'science_tech');
    const selected = selectLearningPassportQuestions({
      questions: paper,
      studentGradeLevel: 'ม.3',
      dateKey: '2026-12-01',
      userId: 'student-1',
      progress: createEmptyLearningProgress(),
      mode: 'onet',
      requiredStrand: 'science_tech',
      limit: ONET_2568_PAPER_SPECS['ม.3'].science_tech.total,
    });

    assert.equal(paper.length, ONET_2568_PAPER_SPECS['ม.3'].science_tech.total);
    assert.equal(selected.length, paper.length);
    assert.equal(selected.some((item) => item.id === extraPracticeQuestion.id), false);
    assert.deepEqual(
      selected.filter((item) => item.response?.type === 'true_false_group').length,
      ONET_2568_PAPER_SPECS['ม.3'].science_tech.true_false_group
    );
  });

  it('includes original image-based O-NET practice using each supported response format', () => {
    const formats = new Set(
      LIFETOWN_ONET_ORIGINAL_QUESTIONS.map((item) => item.response?.type || 'choice')
    );
    const p6Questions = selectLearningPassportQuestions({
      questions: LIFETOWN_ONET_ORIGINAL_QUESTIONS,
      studentGradeLevel: 'ป.6',
      dateKey: '2026-12-01',
      userId: 'student-1',
      progress: createEmptyLearningProgress(),
      mode: 'onet',
      limit: 10,
    });

    assert.deepEqual(formats, new Set(['choice', 'number', 'ordering', 'true_false_group']));
    assert.equal(p6Questions.some((item) => Boolean(item.imageUrl)), true);
    assert.equal(p6Questions.every((item) => item.gradeLevel === 'ป.6'), true);
  });

  it('evaluates the supported O-NET response formats and rejects incomplete or mismatched answers', () => {
    const numberQuestion = {
      ...question('number', 'ป.6', 'math'),
      response: { type: 'number' as const, answer: 42, unit: 'เซนติเมตร' },
    };
    const orderingQuestion = {
      ...question('ordering', 'ป.6', 'thai'),
      response: {
        type: 'ordering' as const,
        items: ['เตรียมเมล็ด', 'รดน้ำ', 'ปลูกลงดิน'],
        correctOrder: [0, 2, 1],
      },
    };
    const groupQuestion = {
      ...question('group', 'ม.3', 'science_tech'),
      response: {
        type: 'true_false_group' as const,
        statements: [
          { text: 'น้ำแข็งมีสถานะเป็นของแข็ง', isTrue: true },
          { text: 'ไอน้ำมีสถานะเป็นของเหลว', isTrue: false },
        ],
      },
    };

    assert.equal(evaluateQuizAnswer(numberQuestion, { type: 'number', value: 42 }), true);
    assert.equal(evaluateQuizAnswer(numberQuestion, { type: 'number', value: 41 }), false);
    assert.equal(evaluateQuizAnswer(numberQuestion, { type: 'number', value: Number.NaN }), null);
    assert.equal(evaluateQuizAnswer(orderingQuestion, { type: 'ordering', value: [0, 2, 1] }), true);
    assert.equal(evaluateQuizAnswer(orderingQuestion, { type: 'ordering', value: [0, 0, 1] }), null);
    assert.equal(evaluateQuizAnswer(groupQuestion, { type: 'true_false_group', value: [true, false] }), true);
    assert.equal(evaluateQuizAnswer(groupQuestion, { type: 'true_false_group', value: [true] }), null);
    assert.equal(evaluateQuizAnswer(groupQuestion, { type: 'choice', value: 0 }), null);
  });

  it('filters grade ranges and accepts equivalent Thai and English grade labels', () => {
    const p6 = question('p6', 'ประถมศึกษา (ป.4 - ป.6)', 'math');
    const m3 = question('m3', 'มัธยมศึกษาตอนต้น (ม.1 - ม.3)', 'math');
    assert.equal(isQuestionSuitableForGrade(p6, 'ประถมศึกษาปีที่ 6 (ป.6)'), true);
    assert.equal(isQuestionSuitableForGrade(m3, 'Grade 9'), true);
    assert.equal(isQuestionSuitableForGrade(m3, 'ป.6'), false);
  });

  it('prioritizes due review and fills a timetable subject session with other grade-matched questions', () => {
    const progress = createEmptyLearningProgress();
    progress.reviewCards.mathDue = {
      questionId: 'math-due',
      dueDate: '2026-12-01',
      intervalDays: 1,
      correctStreak: 0,
    };
    const selected = selectLearningPassportQuestions({
      questions: [
        question('math-due', 'ประถมศึกษา (ป.1 - ป.6)', 'math'),
        question('math-new', 'ประถมศึกษา (ป.1 - ป.6)', 'math'),
        question('science-new', 'ประถมศึกษา (ป.1 - ป.6)', 'science_tech'),
        question('m3-only', 'มัธยมศึกษาตอนต้น (ม.1 - ม.3)', 'math'),
      ],
      studentGradeLevel: 'ป.6',
      dateKey: '2026-12-01',
      userId: 'student-1',
      progress,
      mode: 'daily',
      preferredStrand: 'math',
      limit: 3,
    });
    assert.equal(selected.length, 3);
    assert.equal(selected[0].id, 'math-due');
    assert.equal(selected.some((item) => item.id === 'm3-only'), false);
    assert.equal(selected.some((item) => item.strand === 'science_tech'), true);
  });

  it('limits exam practice to O-NET-tagged items and schedules missed questions for review', () => {
    const questions = [
      question('onet-m3', 'ม.3', 'math', 'onet'),
      question('general-m3', 'ม.3', 'math', 'general'),
      question('onet-p6', 'ป.6', 'math', 'onet'),
    ];
    const selected = selectLearningPassportQuestions({
      questions,
      studentGradeLevel: 'ม.3',
      dateKey: '2026-12-01',
      userId: 'student-1',
      progress: createEmptyLearningProgress(),
      mode: 'onet',
    });
    assert.deepEqual(selected.map((item) => item.id), ['onet-m3']);

    const updated = updateLearningReviewProgress(
      createEmptyLearningProgress(),
      [{ questionId: 'onet-m3', subject: 'คณิตศาสตร์', strand: 'math', correct: false, wasReview: false }],
      '2026-12-01'
    );
    assert.equal(updated.reviewCards['onet-m3'].dueDate, '2026-12-02');
  });

  it('keeps O-NET subjects separate from the four school-supplemental subjects', () => {
    const questions = [
      question('social-tagged-onet', 'ป.6', 'social', 'onet'),
      question('school-social', 'ป.6', 'social', 'standard_exam'),
      question('official-math', 'ป.6', 'math', 'onet'),
    ];
    const baseParams = {
      questions,
      studentGradeLevel: 'ป.6',
      dateKey: '2026-12-01',
      userId: 'student-1',
      progress: createEmptyLearningProgress(),
      requiredStrand: 'social' as const,
    };

    assert.deepEqual(
      selectLearningPassportQuestions({ ...baseParams, mode: 'onet' }).map((item) => item.id),
      []
    );
    assert.deepEqual(
      selectLearningPassportQuestions({ ...baseParams, mode: 'supplemental' }).map((item) => item.id),
      ['school-social']
    );
    assert.equal(
      LIFETOWN_SCHOOL_SUPPLEMENTAL_QUESTIONS.every((item) => item.category === 'standard_exam'),
      true
    );
  });

  it('provides ten-question school-supplemental sets for each non-O-NET subject and grade', () => {
    const strands: LearningStrandId[] = ['social', 'health_pe', 'arts', 'career_tech'];
    for (const gradeLevel of ['ป.6', 'ม.3']) {
      for (const strand of strands) {
        const subjectQuestions = LIFETOWN_SCHOOL_SUPPLEMENTAL_QUESTIONS.filter(
          (item) => item.gradeLevel === gradeLevel && item.strand === strand
        );
        const selected = selectLearningPassportQuestions({
          questions: subjectQuestions,
          studentGradeLevel: gradeLevel,
          dateKey: '2026-12-01',
          userId: 'student-1',
          progress: createEmptyLearningProgress(),
          mode: 'supplemental',
          requiredStrand: strand,
          limit: 10,
        });
        assert.equal(subjectQuestions.length, 10, `${gradeLevel} ${strand} supplemental count`);
        assert.equal(selected.length, 10, `${gradeLevel} ${strand} selectable count`);
      }
    }
  });

  it('allows exam sessions longer than 20 questions and validates structured response questions', () => {
    const questions = Array.from({ length: 40 }, (_, index) =>
      question(`full-${index}`, 'ป.6', 'math')
    );
    questions.push({
      ...question('number-item', 'ป.6', 'math'),
      response: { type: 'number', answer: 18 },
    });
    questions.push({
      ...question('invalid-order-item', 'ป.6', 'thai'),
      response: { type: 'ordering', items: ['หนึ่ง', 'สอง'], correctOrder: [0, 0] },
    });
    const selected = selectLearningPassportQuestions({
      questions,
      studentGradeLevel: 'ป.6',
      dateKey: '2026-12-01',
      userId: 'student-1',
      progress: createEmptyLearningProgress(),
      mode: 'onet',
      limit: 35,
    });

    assert.equal(selected.length, 35);
    assert.equal(selected.some((item) => item.id === 'invalid-order-item'), false);
  });

  it('derives today’s learning strand from the school timetable and prevents duplicate daily rewards', () => {
    const course = getTodayCourseContext(
      [{
        id: 'slot-1',
        dayOfWeek: 'mon',
        periodNumber: 1,
        startTime: '08:30',
        endTime: '09:20',
        courseCode: 'MA301',
        courseTitleTh: 'คณิตศาสตร์',
        courseTitleEn: 'Mathematics',
        teacherName: 'ครู',
        room: '301',
        classRoom: 'ม.3/1',
        colorTag: 'blue',
      }],
      new Date(2026, 10, 30, 8, 0)
    );
    assert.equal(course?.strand, 'math');
    const first = markLearningRewarded(createEmptyLearningProgress(), '2026-12-01');
    const second = markLearningRewarded(first, '2026-12-01');
    assert.deepEqual(second.rewardedDates, ['2026-12-01']);
  });

  it('summarizes synced practice without treating it as official grades', () => {
    const report = summarizeLifeTownLearningEvents([
      {
        studentId: 'student-1',
        userId: 'user-1',
        score: 50,
        createdAt: '2026-12-01T10:00:00Z',
        payload: {
          sessionMode: 'daily',
          dateKey: '2026-12-01',
          gradeLevel: 'ม.3',
          answers: [
            { questionId: 'q1', subject: 'คณิตศาสตร์', strand: 'math', correct: true, wasReview: false },
            { questionId: 'q2', subject: 'คณิตศาสตร์', strand: 'math', correct: false, wasReview: false },
          ],
          durationSeconds: 120,
        },
      },
    ]);
    assert.deepEqual(report.get('student-1'), {
      sessions: 1,
      correct: 1,
      answered: 2,
      subjects: new Map([['math', { correct: 1, answered: 2 }]]),
    });
  });
});
