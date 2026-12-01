import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { LearningStrandId, QuizQuestion } from '../types';
import {
  createEmptyLearningProgress,
  getTodayCourseContext,
  isQuestionSuitableForGrade,
  markLearningRewarded,
  selectLearningPassportQuestions,
  updateLearningReviewProgress,
} from './lifeTownLearningEngine';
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
