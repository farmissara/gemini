import type { LearningStrandId } from '../types';
import {
  createEmptyLearningProgress,
  type LearningAnswerRecord,
  type LifeTownLearningProgress,
} from './lifeTownLearningEngine';
import { getSupabaseClient } from './supabase';

const STORAGE_PREFIX = 'lifetown_learning_progress_v1_';
export const LIFETOWN_LEARNING_SOURCE = 'lifetown_learning_passport';

export interface LifeTownLearningSessionRecord {
  sessionMode: 'daily' | 'onet' | 'supplemental';
  dateKey: string;
  gradeLevel: string;
  courseTitleTh?: string;
  answers: LearningAnswerRecord[];
  durationSeconds: number;
}

export interface LifeTownLearningEventRow {
  studentId: string | null;
  userId: string;
  score: number;
  payload: LifeTownLearningSessionRecord;
  createdAt: string;
}

const storageKey = (schoolId: string, userId: string): string =>
  `${STORAGE_PREFIX}${schoolId}_${userId}`;

export const loadLifeTownLearningProgress = (
  schoolId: string,
  userId: string
): LifeTownLearningProgress => {
  if (typeof window === 'undefined') return createEmptyLearningProgress();
  try {
    const raw = window.localStorage.getItem(storageKey(schoolId, userId));
    if (!raw) return createEmptyLearningProgress();
    const parsed = JSON.parse(raw) as Partial<LifeTownLearningProgress>;
    if (
      parsed.version !== 1 ||
      !parsed.reviewCards ||
      typeof parsed.reviewCards !== 'object' ||
      !Array.isArray(parsed.rewardedDates)
    ) {
      return createEmptyLearningProgress();
    }
    return {
      version: 1,
      reviewCards: parsed.reviewCards,
      rewardedDates: parsed.rewardedDates.filter((date): date is string => typeof date === 'string'),
    };
  } catch {
    return createEmptyLearningProgress();
  }
};

export const saveLifeTownLearningProgress = (
  schoolId: string,
  userId: string,
  progress: LifeTownLearningProgress
): void => {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(storageKey(schoolId, userId), JSON.stringify(progress));
  } catch (error) {
    throw new Error(
      error instanceof Error ? `บันทึกความคืบหน้าในอุปกรณ์ไม่สำเร็จ: ${error.message}` : 'บันทึกความคืบหน้าในอุปกรณ์ไม่สำเร็จ'
    );
  }
};

export const recordLifeTownLearningSession = async (params: {
  schoolId: string;
  studentId?: string;
  score: number;
  session: LifeTownLearningSessionRecord;
}): Promise<boolean> => {
  const client = getSupabaseClient();
  if (!client) return false;
  const { data: sessionData, error: sessionError } = await client.auth.getSession();
  if (sessionError) throw new Error(`ตรวจสอบบัญชีเพื่อบันทึกผลไม่สำเร็จ: ${sessionError.message}`);
  const userId = sessionData.session?.user?.id;
  if (!userId) return false;
  const { error } = await client.from('game_learning_events').insert({
    school_id: params.schoolId,
    user_id: userId,
    student_id: params.studentId || null,
    event_type: 'mission_completed',
    score: Math.max(0, Math.min(100, Math.round(params.score))),
    payload: {
      source: LIFETOWN_LEARNING_SOURCE,
      ...params.session,
    },
  });
  if (error) throw new Error(`บันทึกผลการเรียนให้ครูไม่สำเร็จ: ${error.message}`);
  return true;
};

export const listLifeTownLearningEventsForSchool = async (
  schoolId: string,
  days = 30
): Promise<LifeTownLearningEventRow[]> => {
  const client = getSupabaseClient();
  if (!client) throw new Error('รายงานครูต้องเชื่อมต่อระบบโรงเรียนก่อน');
  const since = new Date();
  since.setDate(since.getDate() - Math.max(1, Math.min(90, days)));
  const { data, error } = await client
    .from('game_learning_events')
    .select('student_id,user_id,score,payload,created_at')
    .eq('school_id', schoolId)
    .eq('event_type', 'mission_completed')
    .gte('created_at', since.toISOString())
    .contains('payload', { source: LIFETOWN_LEARNING_SOURCE })
    .order('created_at', { ascending: false })
    .limit(1000);
  if (error) throw new Error(`โหลดรายงานการเรียนไม่สำเร็จ: ${error.message}`);
  return (data || []).map((row) => ({
    studentId: row.student_id || null,
    userId: row.user_id,
    score: Number(row.score || 0),
    payload: row.payload as LifeTownLearningSessionRecord,
    createdAt: row.created_at,
  }));
};

export const summarizeLifeTownLearningEvents = (
  events: LifeTownLearningEventRow[]
): Map<string, { sessions: number; correct: number; answered: number; subjects: Map<string, { correct: number; answered: number }> }> => {
  const students = new Map<
    string,
    { sessions: number; correct: number; answered: number; subjects: Map<string, { correct: number; answered: number }> }
  >();
  for (const event of events) {
    if (!event.studentId) continue;
    const summary = students.get(event.studentId) || {
      sessions: 0,
      correct: 0,
      answered: 0,
      subjects: new Map<string, { correct: number; answered: number }>(),
    };
    summary.sessions += 1;
    for (const answer of event.payload?.answers || []) {
      summary.answered += 1;
      if (answer.correct) summary.correct += 1;
      const strandSummary = summary.subjects.get(answer.strand) || { correct: 0, answered: 0 };
      strandSummary.answered += 1;
      if (answer.correct) strandSummary.correct += 1;
      summary.subjects.set(answer.strand as LearningStrandId, strandSummary);
    }
    students.set(event.studentId, summary);
  }
  return students;
};
