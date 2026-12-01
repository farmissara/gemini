import type {
  CurriculumMission,
  CurriculumMissionProgress,
  LearningStrandId,
} from '../types';
import { getSupabaseClient } from './supabase';

const LOCAL_PREFIX = 'eduverse_curriculum_missions_v1_';
const PROGRESS_PREFIX = 'eduverse_curriculum_progress_v1_';

export const BUILT_IN_CURRICULUM_MISSIONS: CurriculumMission[] = [
  {
    id: '10000000-0000-4000-8000-000000000001',
    titleTh: 'อ่านให้เข้าใจ 1 เรื่องราว',
    descriptionTh: 'อ่านข้อความสั้นและตอบคำถามอ้างเหตุผลอย่างน้อย 80% เพื่อพัฒนาความเข้าใจภาษาไทย',
    gradeLevel: 'ประถม',
    subject: 'ภาษาไทย',
    learningStrandId: 'thai',
    missionType: 'quiz',
    targetAppTab: 'games',
    targetScore: 80,
    expReward: 80,
    gemsReward: 20,
    skillTags: ['การอ่านจับใจความ', 'การใช้เหตุผล'],
    isPublished: true,
  },
  {
    id: '10000000-0000-4000-8000-000000000002',
    titleTh: 'วางแผนงบในเมืองจำลอง',
    descriptionTh: 'แก้โจทย์คณิตและจัดงบรายวันโดยไม่เกินพลังงานหรือยอดเงินที่กำหนด',
    gradeLevel: 'ประถม',
    subject: 'คณิตศาสตร์',
    learningStrandId: 'math',
    missionType: 'lab',
    targetAppTab: 'school_farm',
    targetScore: 80,
    expReward: 90,
    gemsReward: 25,
    skillTags: ['การคำนวณ', 'การวางแผน'],
    isPublished: true,
  },
  {
    id: '10000000-0000-4000-8000-000000000003',
    titleTh: 'สื่อสารเชิงวิเคราะห์กับ AI Tutor',
    descriptionTh: 'ตั้งคำถามต้นเรื่อง เจาะคำถามต่อและสรุปสิ่งที่เรียนรู้ 1 หัวข้อ',
    gradeLevel: 'มัธยมต้น',
    subject: 'ทักษะการเรียนรู้',
    missionType: 'ai_tutor',
    targetAppTab: 'socratic_tutor',
    targetScore: 75,
    expReward: 100,
    gemsReward: 30,
    skillTags: ['การตั้งคำถาม', 'การสรุปสาระ'],
    isPublished: true,
  },
  {
    id: '10000000-0000-4000-8000-000000000004',
    titleTh: 'ร่วมทีมพิชิต Boss Raid',
    descriptionTh: 'ทำงานร่วมกับเพื่อนและส่งคำตอบที่มีเหตุผลในภารกิจทีม',
    gradeLevel: 'มัธยมต้น',
    subject: 'วิทยาศาสตร์และเทคโนโลยี',
    learningStrandId: 'science_tech',
    missionType: 'cooperative',
    targetAppTab: 'boss_raid',
    targetScore: 70,
    expReward: 120,
    gemsReward: 35,
    skillTags: ['การทำงานเป็นทีม', 'การแก้ปัญหา'],
    isPublished: true,
  },
  {
    id: '10000000-0000-4000-8000-000000000005',
    titleTh: 'จัดทำผลงานเพื่อสื่อสาร',
    descriptionTh: 'สร้างผลงานวิชาหลักพร้อมคำอธิบายกระบวนการคิดและอัปโหลดเข้าสู่แฟ้มผลงาน',
    gradeLevel: 'มัธยมปลาย',
    subject: 'ทุกกลุ่มสาระ',
    missionType: 'portfolio',
    targetAppTab: 'portfolio',
    targetScore: 80,
    expReward: 150,
    gemsReward: 40,
    skillTags: ['Portfolio', 'การสื่อสาร'],
    isPublished: true,
  },
];

const readLocal = <T>(key: string, fallback: T): T => {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) as T : fallback;
  } catch {
    return fallback;
  }
};

const writeLocal = (key: string, value: unknown) => {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore local quota
  }
};

export async function loadCurriculumMissions(schoolId: string): Promise<CurriculumMission[]> {
  const local = readLocal<CurriculumMission[]>(`${LOCAL_PREFIX}${schoolId}`, []);
  const client = getSupabaseClient();
  if (!client) return local.length ? local : BUILT_IN_CURRICULUM_MISSIONS;

  const { data, error } = await client
    .from('game_curriculum_missions')
    .select('*')
    .eq('school_id', schoolId)
    .eq('is_published', true)
    .order('created_at', { ascending: false });

  if (error) return local.length ? local : BUILT_IN_CURRICULUM_MISSIONS;

  const missions = (data || []).map((row): CurriculumMission => ({
    id: row.id,
    schoolId: row.school_id,
    titleTh: row.title_th,
    descriptionTh: row.description_th,
    gradeLevel: row.grade_level,
    subject: row.subject,
    learningStrandId: row.learning_strand_id as LearningStrandId | undefined,
    missionType: row.mission_type,
    targetAppTab: row.target_app_tab || undefined,
    targetScore: Number(row.target_score || 80),
    expReward: Number(row.exp_reward || 50),
    gemsReward: Number(row.gems_reward || 10),
    skillTags: Array.isArray(row.skill_tags) ? row.skill_tags : [],
    isPublished: Boolean(row.is_published),
    startsAt: row.starts_at || undefined,
    endsAt: row.ends_at || undefined,
  }));
  const merged = missions.length ? missions : BUILT_IN_CURRICULUM_MISSIONS;
  writeLocal(`${LOCAL_PREFIX}${schoolId}`, merged);
  return merged;
}

export async function loadMissionProgress(
  schoolId: string,
  userId: string
): Promise<CurriculumMissionProgress[]> {
  const key = `${PROGRESS_PREFIX}${schoolId}_${userId}`;
  const local = readLocal<CurriculumMissionProgress[]>(key, []);
  const client = getSupabaseClient();
  if (!client) return local;

  const { data, error } = await client
    .from('game_mission_progress')
    .select('*')
    .eq('school_id', schoolId)
    .eq('user_id', userId);

  if (error) return local;
  const progress = (data || []).map((row): CurriculumMissionProgress => ({
    missionId: row.mission_id,
    userId: row.user_id,
    studentId: row.student_id || undefined,
    status: row.status,
    score: Number(row.score || 0),
    attempts: Number(row.attempts || 0),
    completedAt: row.completed_at || undefined,
    submittedAt: row.submitted_at || undefined,
    submissionNote: row.submission_note || undefined,
    reviewedBy: row.reviewed_by || undefined,
    rewardClaimedAt: row.reward_claimed_at || undefined,
    evidenceUrls: Array.isArray(row.evidence_urls) ? row.evidence_urls : [],
    teacherComment: row.teacher_comment || undefined,
  }));
  writeLocal(key, progress);
  return progress;
}

export async function loadMissionReviewQueue(
  schoolId: string
): Promise<CurriculumMissionProgress[]> {
  const client = getSupabaseClient();
  if (!client) throw new Error('ไม่สามารถเชื่อมต่อ Supabase');
  const { data, error } = await client
    .from('game_mission_progress')
    .select('mission_id,user_id,student_id,status,score,attempts,completed_at,submitted_at,submission_note,reviewed_by,reward_claimed_at,evidence_urls,teacher_comment')
    .eq('school_id', schoolId)
    .eq('status', 'pending_review')
    .order('submitted_at', { ascending: true });
  if (error) throw new Error(`โหลดรายการรอตรวจไม่สำเร็จ: ${error.message}`);

  const progress = (data || []).map((row): CurriculumMissionProgress => ({
    missionId: row.mission_id,
    userId: row.user_id,
    studentId: row.student_id || undefined,
    status: row.status,
    score: Number(row.score || 0),
    attempts: Number(row.attempts || 0),
    completedAt: row.completed_at || undefined,
    submittedAt: row.submitted_at || undefined,
    submissionNote: row.submission_note || undefined,
    reviewedBy: row.reviewed_by || undefined,
    rewardClaimedAt: row.reward_claimed_at || undefined,
    evidenceUrls: Array.isArray(row.evidence_urls) ? row.evidence_urls : [],
    teacherComment: row.teacher_comment || undefined,
  }));
  const userIds = [...new Set(progress.map((item) => item.userId))];
  if (userIds.length === 0) return progress;

  const { data: profiles, error: profileError } = await client
    .from('user_profiles')
    .select('id,full_name_th')
    .eq('school_id', schoolId)
    .in('id', userIds);
  if (profileError) throw new Error(`โหลดชื่อนักเรียนไม่สำเร็จ: ${profileError.message}`);
  const names = new Map((profiles || []).map((profile) => [profile.id, profile.full_name_th]));
  return progress.map((item) => ({ ...item, studentName: names.get(item.userId) || undefined }));
}

export async function submitCurriculumMissionForReview(params: {
  schoolId: string;
  missionId: string;
  submissionNote: string;
}): Promise<void> {
  const client = getSupabaseClient();
  if (!client) throw new Error('ไม่สามารถเชื่อมต่อ Supabase');
  const { error } = await client.rpc('submit_game_mission_for_review', {
    p_school_id: params.schoolId,
    p_mission_id: params.missionId,
    p_submission_note: params.submissionNote.trim(),
  });
  if (error) throw new Error(error.message);
}

export async function reviewCurriculumMission(params: {
  schoolId: string;
  missionId: string;
  userId: string;
  approved: boolean;
  comment: string;
}): Promise<void> {
  const client = getSupabaseClient();
  if (!client) throw new Error('ไม่สามารถเชื่อมต่อ Supabase');
  const { error } = await client.rpc('review_game_mission_submission', {
    p_school_id: params.schoolId,
    p_mission_id: params.missionId,
    p_user_id: params.userId,
    p_approved: params.approved,
    p_comment: params.comment.trim(),
  });
  if (error) throw new Error(error.message);
}

export async function claimCurriculumMissionReward(params: {
  schoolId: string;
  missionId: string;
}): Promise<{ claimed: boolean; expReward: number; gemsReward: number; claimedAt?: string }> {
  const client = getSupabaseClient();
  if (!client) throw new Error('ไม่สามารถเชื่อมต่อ Supabase');
  const { data, error } = await client.rpc('claim_game_mission_reward', {
    p_school_id: params.schoolId,
    p_mission_id: params.missionId,
  });
  if (error) throw new Error(error.message);
  return data as { claimed: boolean; expReward: number; gemsReward: number; claimedAt?: string };
}
