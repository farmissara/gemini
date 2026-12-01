import type { LearningStrandId, QuizQuestion, TimetableSlot } from '../types';
import { inferStrandFromSubject } from './centralExamBank';

export interface LearningReviewCard {
  questionId: string;
  dueDate: string;
  intervalDays: number;
  correctStreak: number;
}

export interface LifeTownLearningProgress {
  version: 1;
  reviewCards: Record<string, LearningReviewCard>;
  rewardedDates: string[];
}

export interface LearningAnswerRecord {
  questionId: string;
  subject: string;
  strand: LearningStrandId;
  correct: boolean;
  wasReview: boolean;
}

export interface TodayCourseContext {
  courseTitleTh: string;
  subject: string;
  strand: LearningStrandId;
}

export const createEmptyLearningProgress = (): LifeTownLearningProgress => ({
  version: 1,
  reviewCards: {},
  rewardedDates: [],
});

const parseGradeNumber = (value: string): number | null => {
  const text = value.toLowerCase();
  const primary = text.match(/(?:ป\.?\s*|ประถม(?:ศึกษา)?(?:ปีที่)?\s*)([1-6])/);
  if (primary) return Number(primary[1]);
  const secondary = text.match(/(?:ม\.?\s*|มัธยม(?:ศึกษา)?(?:ปีที่)?\s*)([1-6])/);
  if (secondary) return 6 + Number(secondary[1]);
  const englishGrade = text.match(/\bgrade\s*(1[0-2]|[1-9])\b/);
  return englishGrade ? Number(englishGrade[1]) : null;
};

const getQuestionGradeRange = (gradeLevel: string): [number, number] | null => {
  const text = gradeLevel.toLowerCase();
  const primaryMatches = Array.from(text.matchAll(/ป\.?\s*([1-6])/g)).map((match) =>
    Number(match[1])
  );
  const secondaryMatches = Array.from(text.matchAll(/ม\.?\s*([1-6])/g)).map((match) =>
    6 + Number(match[1])
  );
  const gradeMatches = [...primaryMatches, ...secondaryMatches];
  if (gradeMatches.length > 0) {
    return [Math.min(...gradeMatches), Math.max(...gradeMatches)];
  }
  if (/ประถม/.test(text)) return [1, 6];
  if (/มัธยม.*ต้น/.test(text)) return [7, 9];
  if (/มัธยม.*ปลาย/.test(text)) return [10, 12];
  const englishGrade = text.match(/\bgrade\s*(1[0-2]|[1-9])\b/);
  return englishGrade ? [Number(englishGrade[1]), Number(englishGrade[1])] : null;
};

export const isQuestionSuitableForGrade = (
  question: QuizQuestion,
  studentGradeLevel: string
): boolean => {
  const studentGrade = parseGradeNumber(studentGradeLevel);
  if (studentGrade === null) return true;
  const questionRange = getQuestionGradeRange(question.gradeLevel || '');
  return !questionRange || (studentGrade >= questionRange[0] && studentGrade <= questionRange[1]);
};

export const getTodayCourseContext = (
  timetable: TimetableSlot[],
  date: Date = new Date()
): TodayCourseContext | null => {
  const dayKeys = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as const;
  const todayKey = dayKeys[date.getDay()];
  const todaySlots = timetable
    .filter((slot) => slot.dayOfWeek === todayKey)
    .sort((a, b) => a.periodNumber - b.periodNumber);
  const currentMinutes = date.getHours() * 60 + date.getMinutes();
  const activeSlot =
    todaySlots.find((slot) => {
      const [hour, minute] = slot.startTime.split(':').map(Number);
      return Number.isFinite(hour) && Number.isFinite(minute) && hour * 60 + minute >= currentMinutes;
    }) || todaySlots[0];
  if (!activeSlot) return null;
  const subject = activeSlot.courseTitleTh || activeSlot.courseCode;
  return {
    courseTitleTh: subject,
    subject,
    strand: inferStrandFromSubject(subject),
  };
};

const hashText = (text: string): number => {
  let hash = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
};

const isUsableQuestion = (question: QuizQuestion): boolean => {
  if (
    !question.id ||
    !question.questionTh ||
    !Array.isArray(question.options) ||
    question.options.length < 2 ||
    !Number.isInteger(question.correctIndex) ||
    question.correctIndex < 0 ||
    question.correctIndex >= question.options.length
  ) {
    return false;
  }
  switch (question.response?.type) {
    case undefined:
    case 'choice':
      return true;
    case 'number':
      return Number.isFinite(question.response.answer);
    case 'ordering': {
      const { items, correctOrder } = question.response;
      return items.length >= 2 &&
        correctOrder.length === items.length &&
        new Set(correctOrder).size === items.length &&
        correctOrder.every((index) => Number.isInteger(index) && index >= 0 && index < items.length);
    }
    case 'true_false_group':
      return question.response.statements.length >= 2;
  }
};

export const selectLearningPassportQuestions = (params: {
  questions: QuizQuestion[];
  studentGradeLevel: string;
  dateKey: string;
  userId: string;
  progress: LifeTownLearningProgress;
  mode: 'daily' | 'onet' | 'supplemental';
  preferredStrand?: LearningStrandId;
  requiredStrand?: LearningStrandId;
  limit?: number;
}): QuizQuestion[] => {
  const defaultLimit = params.mode === 'daily' ? 5 : 10;
  const limit = Math.max(1, Math.min(60, Math.floor(params.limit ?? defaultLimit)));
  const uniqueQuestions = Array.from(
    new Map(params.questions.filter(isUsableQuestion).map((question) => [question.id, question])).values()
  );
  const matchingGrade = uniqueQuestions.filter((question) =>
    isQuestionSuitableForGrade(question, params.studentGradeLevel)
  );
  const modeQuestions = matchingGrade.filter((question) => {
    const strand = question.strand || inferStrandFromSubject(question.subject);
    if (params.requiredStrand && strand !== params.requiredStrand) return false;
    if (params.mode === 'onet') {
      return question.category === 'onet' &&
        ['thai', 'math', 'science_tech', 'foreign_lang'].includes(strand);
    }
    if (params.mode === 'supplemental') {
      return question.category === 'standard_exam' &&
        ['social', 'health_pe', 'arts', 'career_tech'].includes(strand);
    }
    return true;
  });
  const strandQuestions = params.preferredStrand
    ? modeQuestions.filter(
        (question) =>
          (question.strand || inferStrandFromSubject(question.subject)) === params.preferredStrand
      )
    : modeQuestions;
  const availableById = new Map(modeQuestions.map((question) => [question.id, question]));
  const dueReviews = Object.values(params.progress.reviewCards)
    .filter((card) => card.dueDate <= params.dateKey && availableById.has(card.questionId))
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .map((card) => availableById.get(card.questionId)!)
    .slice(0, Math.min(2, limit));
  const selectedIds = new Set(dueReviews.map((question) => question.id));
  const preferredIds = new Set(strandQuestions.map((question) => question.id));
  const remaining = modeQuestions
    .filter((question) => !selectedIds.has(question.id))
    .sort((a, b) =>
      Number(preferredIds.has(b.id)) - Number(preferredIds.has(a.id)) ||
      hashText(`${params.userId}:${params.dateKey}:${a.id}`) -
        hashText(`${params.userId}:${params.dateKey}:${b.id}`)
    );
  return [...dueReviews, ...remaining.slice(0, limit - dueReviews.length)];
};

const addDays = (dateKey: string, days: number): string => {
  const date = new Date(`${dateKey}T12:00:00`);
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
};

export const updateLearningReviewProgress = (
  progress: LifeTownLearningProgress,
  answers: LearningAnswerRecord[],
  dateKey: string
): LifeTownLearningProgress => {
  const reviewCards = { ...progress.reviewCards };
  for (const answer of answers) {
    const previous = reviewCards[answer.questionId];
    const correctStreak = answer.correct ? (previous?.correctStreak || 0) + 1 : 0;
    const intervalDays = answer.correct
      ? [3, 7, 14, 30][Math.min(correctStreak - 1, 3)]
      : 1;
    reviewCards[answer.questionId] = {
      questionId: answer.questionId,
      correctStreak,
      intervalDays,
      dueDate: addDays(dateKey, intervalDays),
    };
  }
  return { ...progress, reviewCards };
};

export const markLearningRewarded = (
  progress: LifeTownLearningProgress,
  dateKey: string
): LifeTownLearningProgress => ({
  ...progress,
  rewardedDates: Array.from(new Set([...progress.rewardedDates, dateKey])).slice(-60),
});
