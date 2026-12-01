import { ConsentForm, ConsentResponse, RiskInterventionRecord } from '../types';
import { getSupabaseClient } from './supabase';
import { recordGameTelemetry } from './gameTelemetry';

const isMissingTableError = (error: { code?: string; message?: string } | null | undefined): boolean => {
  if (!error) return false;
  if (error.code === '42P01' || error.code === 'PGRST205') return true;
  const msg = (error.message || '').toLowerCase();
  return msg.includes('does not exist') || msg.includes('could not find the table');
};

const INTERVENTION_PREFIX = 'eduverse_interventions_v1_';
const CONSENT_FORMS_PREFIX = 'eduverse_consent_forms_v1_';
const CONSENT_RESPONSES_PREFIX = 'eduverse_consent_responses_v1_';
const LAB_COMPLETION_PREFIX = 'eduverse_completed_lab_quests_v1_';
const STUDY_STREAK_PREFIX = 'baanpakkru_study_streak_pass_v1_';
const SCHOOL_FARM_PREFIX = 'baanpakkru_school_farm_v1_';
const LIFE_CITY_PREFIX = 'baanpakkru_life_city_v1_';
const LIFE_CITY_ACTION_QUEUE_PREFIX = 'baanpakkru_life_city_action_queue_v1_';
const CITY_P2P_PREFIX = 'baanpakkru_city_p2p_v1_';
const CITY_COOP_PREFIX = 'baanpakkru_city_coop_v1_';
const CITY_GOVERNANCE_PREFIX = 'baanpakkru_city_gov_v1_';
const DREAM_TOWN_PREFIX = 'baanpakkru_dream_town_v1_';
const DREAM_PLOT_PREFIX = 'baanpakkru_dream_plot_v1_';
const CAREER_QUEST_PREFIX = 'baanpakkru_career_quest_v1_';

export const CAMPUS_DATA_UPDATED_EVENT = 'baanpakkru:campus-data-updated';
const lastHydratedAtBySchool = new Map<string, number>();

const emitCampusDataUpdated = (schoolId: string) => {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(CAMPUS_DATA_UPDATED_EVENT, { detail: { schoolId } }));
};

const safeRead = <T>(key: string, fallback: T): T => {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
};

const safeWrite = <T>(key: string, value: T): void => {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage errors
  }
};

export type CampusRecordKind =
  | 'consent_form'
  | 'consent_response'
  | 'risk_intervention'
  | 'lab_completion'
  | 'study_streak_pass'
  | 'school_farm'
  | 'life_city'
  | 'city_p2p'
  | 'city_coop'
  | 'dream_town'
  | 'dream_plot';

async function upsertCampusRecordToSupabase(params: {
  schoolId: string;
  recordKind: CampusRecordKind;
  recordId: string;
  studentId?: string | null;
  payload: unknown;
}): Promise<void> {
  if (typeof window === 'undefined' || !params.schoolId || params.schoolId === 'default-school') return;
  const client = getSupabaseClient();
  if (!client) return;
  const { data: sessionData } = await client.auth.getSession();
  const userId = sessionData.session?.user?.id;
  if (!userId) return;

  // Prevent overwriting another classmate's personal farm/city/dream row during local neighbor actions
  if (
    (params.recordKind === 'school_farm' ||
      params.recordKind === 'life_city' ||
      params.recordKind === 'dream_town' ||
      params.recordKind === 'dream_plot') &&
    params.recordId !== userId
  ) {
    return;
  }

  const { error } = await client.from('school_campus_records').upsert(
    {
      school_id: params.schoolId,
      record_kind: params.recordKind,
      record_id: params.recordId,
      student_id: params.studentId || null,
      owner_user_id: userId,
      payload: params.payload,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'school_id,record_kind,record_id' }
  );
  if (error && !isMissingTableError(error)) {
    console.warn(`[CampusStore] Could not sync ${params.recordKind} to Supabase:`, error.message);
    recordGameTelemetry('supabase_sync_failed', {
      recordKind: params.recordKind,
      code: error.code,
      message: error.message,
    });
  }
}

async function deleteStudentCampusRecordsFromSupabase(schoolId: string, studentId: string): Promise<void> {
  if (typeof window === 'undefined' || !schoolId || schoolId === 'default-school' || !studentId) return;
  const client = getSupabaseClient();
  if (!client) return;
  const { error } = await client
    .from('school_campus_records')
    .delete()
    .eq('school_id', schoolId)
    .eq('student_id', studentId);
  if (error && !isMissingTableError(error)) {
    console.warn('[CampusStore] Could not cleanup student campus records from Supabase:', error.message);
  }
}

export async function hydrateCampusDataFromSupabase(
  schoolId: string,
  options?: { force?: boolean }
): Promise<void> {
  if (typeof window === 'undefined' || !schoolId || schoolId === 'default-school') return;
  const now = Date.now();
  const lastAt = lastHydratedAtBySchool.get(schoolId) || 0;
  if (!options?.force && now - lastAt < 4000) return;
  lastHydratedAtBySchool.set(schoolId, now);

  const client = getSupabaseClient();
  if (!client) return;

  const { data, error } = await client
    .from('school_campus_records')
    .select('record_kind, record_id, payload')
    .eq('school_id', schoolId);

  if (error) {
    if (!isMissingTableError(error)) {
      console.warn('[CampusStore] Failed to hydrate campus records:', error.message);
    }
    return;
  }

  const interventions: RiskInterventionRecord[] = [];
  const consentForms: ConsentForm[] = [];
  const consentResponses: ConsentResponse[] = [];
  const labCompletedIds: string[] = [];
  const activeP2PListings: Array<Record<string, unknown>> = [];
  let sawAnyP2PRow = false;

  for (const row of data || []) {
    const payload = row.payload as Record<string, unknown> | null;
    if (!payload) continue;
    if (row.record_kind === 'risk_intervention') {
      interventions.push(payload as unknown as RiskInterventionRecord);
    } else if (row.record_kind === 'consent_form') {
      consentForms.push(payload as unknown as ConsentForm);
    } else if (row.record_kind === 'consent_response') {
      consentResponses.push(payload as unknown as ConsentResponse);
    } else if (row.record_kind === 'lab_completion' && Array.isArray(payload.completedQuestIds)) {
      for (const qId of payload.completedQuestIds) {
        if (typeof qId === 'string') labCompletedIds.push(qId);
      }
    } else if (row.record_kind === 'study_streak_pass' && typeof row.record_id === 'string') {
      safeWrite(`${STUDY_STREAK_PREFIX}${schoolId}_${row.record_id}`, payload);
    } else if (row.record_kind === 'school_farm' && typeof row.record_id === 'string') {
      safeWrite(`${SCHOOL_FARM_PREFIX}${schoolId}_${row.record_id}`, payload);
    } else if (row.record_kind === 'life_city' && typeof row.record_id === 'string') {
      const key = `${LIFE_CITY_PREFIX}${schoolId}_${row.record_id}`;
      const existing = safeRead<Partial<{ revision?: number; updatedAt?: string }> | null>(key, null);
      const incoming = payload as Partial<{ revision?: number; updatedAt?: string }>;
      const incomingRevision = Number(incoming.revision || 0);
      const existingRevision = Number(existing?.revision || 0);
      const incomingTime = Date.parse(incoming.updatedAt || '');
      const existingTime = Date.parse(existing?.updatedAt || '');
      if (
        !existing ||
        incomingRevision > existingRevision ||
        (incomingRevision === existingRevision &&
          (!Number.isFinite(existingTime) || (Number.isFinite(incomingTime) && incomingTime >= existingTime)))
      ) {
        const merged =
          existing && typeof existing === 'object'
            ? mergeLifeCityFields(
                existing as unknown as Record<string, unknown>,
                payload as unknown as Record<string, unknown>
              )
            : payload;
        safeWrite(key, merged);
      } else {
        recordGameTelemetry('save_conflict', {
          source: 'supabase_hydration',
          incomingRevision,
          existingRevision,
        });
      }
    } else if (row.record_kind === 'city_p2p') {
      sawAnyP2PRow = true;
      if (!payload.sold) {
        activeP2PListings.push(payload);
      }
    } else if (row.record_kind === 'city_coop') {
      if (row.record_id === 'governance_v1') {
        safeWrite(`${CITY_GOVERNANCE_PREFIX}${schoolId}`, payload);
      } else {
        safeWrite(`${CITY_COOP_PREFIX}${schoolId}`, payload);
      }
    } else if (row.record_kind === 'dream_town' && typeof row.record_id === 'string') {
      safeWrite(`${DREAM_TOWN_PREFIX}${schoolId}_${row.record_id}`, payload);
    } else if (row.record_kind === 'dream_plot' && typeof row.record_id === 'string') {
      safeWrite(`${DREAM_PLOT_PREFIX}${schoolId}_${row.record_id}`, payload);
    }
  }

  if (interventions.length > 0) {
    safeWrite(`${INTERVENTION_PREFIX}${schoolId}`, interventions);
  }
  if (consentForms.length > 0) {
    safeWrite(`${CONSENT_FORMS_PREFIX}${schoolId}`, consentForms);
  }
  if (consentResponses.length > 0) {
    safeWrite(`${CONSENT_RESPONSES_PREFIX}${schoolId}`, consentResponses);
  }
  if (labCompletedIds.length > 0) {
    const existing = safeRead<string[]>(`${LAB_COMPLETION_PREFIX}${schoolId}`, []);
    safeWrite(`${LAB_COMPLETION_PREFIX}${schoolId}`, Array.from(new Set([...existing, ...labCompletedIds])));
  }
  if (sawAnyP2PRow) {
    activeP2PListings.sort((a, b) =>
      String(b.createdAt || '').localeCompare(String(a.createdAt || ''))
    );
    safeWrite(`${CITY_P2P_PREFIX}${schoolId}`, activeP2PListings.slice(0, 30));
  }

  // Also ensure current user's Career Quest state is cached locally for Farm & LifeCity bonuses
  try {
    const { data: sessionData } = await client.auth.getSession();
    const authUserId = sessionData.session?.user?.id;
    if (authUserId) {
      const { data: cqData } = await client
        .from('student_career_quests')
        .select('*')
        .eq('school_id', schoolId)
        .eq('user_id', authUserId)
        .maybeSingle();
      if (cqData && cqData.active_career_id) {
        safeWrite(`${CAREER_QUEST_PREFIX}${schoolId}_${authUserId}`, {
          schoolId: cqData.school_id,
          userId: cqData.user_id,
          studentId: cqData.student_id || undefined,
          studentName: cqData.student_name || 'นักเรียน',
          gradeLevel: cqData.grade_level || undefined,
          activeCareerId: cqData.active_career_id || null,
          pinnedCareers: Array.isArray(cqData.pinned_careers) ? cqData.pinned_careers : [],
          vibeQuizAnswers: Array.isArray(cqData.vibe_quiz_answers) ? cqData.vibe_quiz_answers : [],
          vibeMatches: Array.isArray(cqData.vibe_matches) ? cqData.vibe_matches : [],
          completedQuestIds: Array.isArray(cqData.completed_quest_ids) ? cqData.completed_quest_ids : [],
          roleplayRunsCount: Number(cqData.roleplay_runs_count) || 0,
          latestRoleplaySkills: cqData.latest_roleplay_skills || undefined,
          coachMessages: Array.isArray(cqData.coach_messages) ? cqData.coach_messages : [],
          careerExp: Number(cqData.career_exp) || 0,
          unlockedTitles: Array.isArray(cqData.unlocked_titles) ? cqData.unlocked_titles : [],
          equippedCareerTitle: cqData.equipped_career_title || undefined,
          shareWithTeachersAndParents: cqData.share_with_teachers_parents !== false,
          lastReadinessPercent: Number(cqData.last_readiness_percent) || 0,
          lastReadinessLevel: cqData.last_readiness_level || 'Lv.1 นักสำรวจ',
          updatedAt: cqData.updated_at || new Date().toISOString(),
        });
      }
    }
  } catch {
    // ignore optional career quest cache warmup errors
  }

  try {
    const { data: sessionData } = await client.auth.getSession();
    if (sessionData.session?.user?.id) {
      await flushLifeCityActionQueue(schoolId, sessionData.session.user.id);
    }
  } catch {
    // offline queue remains for the next hydration
  }
  emitCampusDataUpdated(schoolId);
}

// Risk Interventions (Persistent per school: local cache + Supabase sync)
export const getSchoolInterventions = (schoolId: string): RiskInterventionRecord[] => {
  return safeRead<RiskInterventionRecord[]>(`${INTERVENTION_PREFIX}${schoolId}`, []);
};

export const addSchoolIntervention = (
  schoolId: string,
  record: Omit<RiskInterventionRecord, 'id' | 'schoolId' | 'createdAt'>
): RiskInterventionRecord => {
  const newItem: RiskInterventionRecord = {
    ...record,
    id: `intv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    schoolId,
    createdAt: new Date().toISOString(),
  };
  const existing = getSchoolInterventions(schoolId);
  safeWrite(`${INTERVENTION_PREFIX}${schoolId}`, [newItem, ...existing]);
  void upsertCampusRecordToSupabase({
    schoolId,
    recordKind: 'risk_intervention',
    recordId: newItem.id,
    studentId: newItem.studentId,
    payload: newItem,
  });
  return newItem;
};

export const updateSchoolInterventionStatus = (
  schoolId: string,
  interventionId: string,
  status: RiskInterventionRecord['status']
): RiskInterventionRecord[] => {
  const existing = getSchoolInterventions(schoolId);
  const target = existing.find((item) => item.id === interventionId);
  const updatedItem: RiskInterventionRecord | null = target ? { ...target, status } : null;
  const updated = existing.map((item) => (item.id === interventionId && updatedItem ? updatedItem : item));
  safeWrite(`${INTERVENTION_PREFIX}${schoolId}`, updated);
  if (updatedItem) {
    void upsertCampusRecordToSupabase({
      schoolId,
      recordKind: 'risk_intervention',
      recordId: updatedItem.id,
      studentId: updatedItem.studentId,
      payload: updatedItem,
    });
  }
  return updated;
};

// Digital Permission Slips (Consent Forms & Parent Responses)
export const getConsentForms = (schoolId: string): ConsentForm[] => {
  const existing = safeRead<ConsentForm[]>(`${CONSENT_FORMS_PREFIX}${schoolId}`, []);
  if (existing.length > 0) return existing;
  const seed: ConsentForm[] = [
    {
      id: `consent-${schoolId}-1`,
      schoolId,
      titleTh: 'หนังสือขออนุญาตทัศนศึกษาแหล่งเรียนรู้วิทยาศาสตร์',
      descriptionTh:
        'ขอความอนุเคราะห์ผู้ปกครองพิจารณาอนุญาตให้นักเรียนเข้าร่วมกิจกรรมทัศนศึกษา ณ ศูนย์วิทยาศาสตร์เพื่อการศึกษา เวลา 08:30 - 15:30 น. โดยมีรถบัสปรับอากาศของโรงเรียนและครูที่ปรึกษาดูแลตลอดกิจกรรม',
      eventDate: new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0],
      dueDate: new Date(Date.now() + 4 * 86400000).toISOString().split('T')[0],
      targetRoom: 'all',
      createdBy: 'ฝ่ายกิจการนักเรียน',
      createdAt: new Date().toISOString(),
    },
  ];
  safeWrite(`${CONSENT_FORMS_PREFIX}${schoolId}`, seed);
  return seed;
};

export const addConsentForm = (
  schoolId: string,
  form: Omit<ConsentForm, 'id' | 'schoolId' | 'createdAt'>
): ConsentForm[] => {
  const newForm: ConsentForm = {
    ...form,
    id: `consent-${Date.now()}`,
    schoolId,
    createdAt: new Date().toISOString(),
  };
  const updated = [newForm, ...getConsentForms(schoolId)];
  safeWrite(`${CONSENT_FORMS_PREFIX}${schoolId}`, updated);
  void upsertCampusRecordToSupabase({
    schoolId,
    recordKind: 'consent_form',
    recordId: newForm.id,
    payload: newForm,
  });
  return updated;
};

export const getConsentResponses = (schoolId: string): ConsentResponse[] => {
  return safeRead<ConsentResponse[]>(`${CONSENT_RESPONSES_PREFIX}${schoolId}`, []);
};

export const upsertConsentResponse = (
  schoolId: string,
  response: Omit<ConsentResponse, 'id' | 'schoolId' | 'respondedAt'>
): ConsentResponse[] => {
  const existing = getConsentResponses(schoolId).filter(
    (r) => !(r.formId === response.formId && r.studentId === response.studentId)
  );
  const newResp: ConsentResponse = {
    ...response,
    id: `cresp-${Date.now()}`,
    schoolId,
    respondedAt: new Date().toISOString(),
  };
  const updated = [newResp, ...existing];
  safeWrite(`${CONSENT_RESPONSES_PREFIX}${schoolId}`, updated);
  void upsertCampusRecordToSupabase({
    schoolId,
    recordKind: 'consent_response',
    recordId: `${newResp.formId}_${newResp.studentId}`,
    studentId: newResp.studentId,
    payload: newResp,
  });
  return updated;
};

// Lab Quest Completions (synced across devices)
export const loadCompletedLabQuests = (schoolId: string, userId?: string): string[] => {
  const scopedKey = userId ? `${LAB_COMPLETION_PREFIX}${schoolId}_${userId}` : `${LAB_COMPLETION_PREFIX}${schoolId}`;
  const legacy = safeRead<string[]>('eduverse_completed_lab_quests', []);
  const scoped = safeRead<string[]>(scopedKey, []);
  return Array.from(new Set([...scoped, ...legacy]));
};

export const saveCompletedLabQuests = (
  schoolId: string,
  userId: string | undefined,
  completedQuestIds: string[],
  studentId?: string
): void => {
  const scopedKey = userId ? `${LAB_COMPLETION_PREFIX}${schoolId}_${userId}` : `${LAB_COMPLETION_PREFIX}${schoolId}`;
  const deduped = Array.from(new Set(completedQuestIds));
  safeWrite(scopedKey, deduped);
  if (userId) {
    void upsertCampusRecordToSupabase({
      schoolId,
      recordKind: 'lab_completion',
      recordId: userId,
      studentId: studentId || null,
      payload: { completedQuestIds: deduped, updatedAt: new Date().toISOString() },
    });
  }
};

// Study Streak Quest Pass State (synced per user & school)
export interface StudyStreakPassPersistence {
  streakCount: number;
  lastQuestDate: string;
  bonusTokens: number;
  bonusXp: number;
  claimedTierLevels: number[];
  redeemedPerkCounts: Record<string, number>;
}

export const loadStudyStreakPassState = (
  schoolId: string,
  userId: string
): StudyStreakPassPersistence | null => {
  if (!schoolId || !userId) return null;
  return safeRead<StudyStreakPassPersistence | null>(`${STUDY_STREAK_PREFIX}${schoolId}_${userId}`, null);
};

export const saveStudyStreakPassState = (
  schoolId: string,
  userId: string,
  state: StudyStreakPassPersistence,
  studentId?: string
): void => {
  if (!schoolId || !userId) return;
  safeWrite(`${STUDY_STREAK_PREFIX}${schoolId}_${userId}`, state);
  void upsertCampusRecordToSupabase({
    schoolId,
    recordKind: 'study_streak_pass',
    recordId: userId,
    studentId: studentId || null,
    payload: state,
  });
};

// School Farm & Town State (synced per user & school, plus school neighbor roster)
export const loadSchoolFarmState = <T>(schoolId: string, userId: string): T | null => {
  if (!schoolId || !userId) return null;
  return safeRead<T | null>(`${SCHOOL_FARM_PREFIX}${schoolId}_${userId}`, null);
};

export const saveSchoolFarmState = <T>(
  schoolId: string,
  userId: string,
  state: T,
  studentId?: string
): void => {
  if (!schoolId || !userId) return;
  safeWrite(`${SCHOOL_FARM_PREFIX}${schoolId}_${userId}`, state);
  void upsertCampusRecordToSupabase({
    schoolId,
    recordKind: 'school_farm',
    recordId: userId,
    studentId: studentId || null,
    payload: state,
  });
};

export const listSchoolFarmSnapshots = <T>(schoolId: string): T[] => {
  if (typeof window === 'undefined' || !schoolId) return [];
  const prefix = `${SCHOOL_FARM_PREFIX}${schoolId}_`;
  const results: T[] = [];
  try {
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (!key || !key.startsWith(prefix)) continue;
      const parsed = safeRead<T | null>(key, null);
      if (parsed) results.push(parsed);
    }
  } catch {
    // ignore storage iteration errors
  }
  return results;
};

// Life City State (synced per user & school, plus school leaderboard & social feed)
export const loadLifeCityStateFromStore = <T>(schoolId: string, userId: string): T | null => {
  if (!schoolId || !userId) return null;
  return safeRead<T | null>(`${LIFE_CITY_PREFIX}${schoolId}_${userId}`, null);
};

export const saveLifeCityStateToStore = <T>(
  schoolId: string,
  userId: string,
  state: T,
  studentId?: string
): void => {
  if (!schoolId || !userId) return;
  const key = `${LIFE_CITY_PREFIX}${schoolId}_${userId}`;
  const incoming = state as Partial<{ revision?: number; updatedAt?: string }>;
  const existing = safeRead<Partial<{ revision?: number; updatedAt?: string }> | null>(key, null);
  const incomingRevision = Number(incoming?.revision || 0);
  const existingRevision = Number(existing?.revision || 0);
  const incomingTime = Date.parse(incoming?.updatedAt || '');
  const existingTime = Date.parse(existing?.updatedAt || '');
  const shouldReplace =
    !existing ||
    incomingRevision > existingRevision ||
    (incomingRevision === existingRevision &&
      (!Number.isFinite(existingTime) || (Number.isFinite(incomingTime) && incomingTime >= existingTime)));
  if (shouldReplace) {
    const merged =
      existing &&
      typeof existing === 'object' &&
      typeof state === 'object'
        ? mergeLifeCityFields(
            existing as unknown as Record<string, unknown>,
            state as unknown as Record<string, unknown>
          )
        : state;
    safeWrite(key, merged);
  } else {
    recordGameTelemetry('save_conflict', {
      incomingRevision,
      existingRevision,
      incomingTime,
      existingTime,
    });
  }
  void upsertCampusRecordToSupabase({
    schoolId,
    recordKind: 'life_city',
    recordId: userId,
    studentId: studentId || null,
    payload: state,
  });
};

export type LifeCityEconomyActionType =
  | 'bank_deposit'
  | 'bank_withdraw'
  | 'buy_home'
  | 'buy_vehicle'
  | 'buy_shop_item'
  | 'take_loan'
  | 'repay_loan';

export interface LifeCityEconomyActionRequest {
  schoolId: string;
  actionType: LifeCityEconomyActionType;
  payload: Record<string, unknown>;
  expectedRevision?: number;
  actionId?: string;
}

export interface LifeCityEconomyActionResponse {
  ok: boolean;
  actionId: string;
  actionType: LifeCityEconomyActionType;
  coinDelta: number;
  cityState: Record<string, unknown>;
  farmState: Record<string, unknown>;
  revision: number;
}

export const mergeLifeCityFields = <T extends Record<string, unknown>>(base: T, incoming: T): T => {
  const mergeValue = (existing: unknown, next: unknown): unknown => {
    if (Array.isArray(existing) && Array.isArray(next)) {
      return next;
    }
    if (
      existing &&
      next &&
      typeof existing === 'object' &&
      typeof next === 'object' &&
      !Array.isArray(existing) &&
      !Array.isArray(next)
    ) {
      const result: Record<string, unknown> = { ...(existing as Record<string, unknown>) };
      Object.entries(next as Record<string, unknown>).forEach(([key, value]) => {
        result[key] = mergeValue(result[key], value);
      });
      return result;
    }
    return next;
  };
  return mergeValue(base, incoming) as T;
};

const createLifeCityActionId = (): string => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
};

const queueLifeCityAction = (schoolId: string, userId: string, request: LifeCityEconomyActionRequest & { actionId: string }) => {
  if (typeof window === 'undefined') return;
  const key = `${LIFE_CITY_ACTION_QUEUE_PREFIX}${schoolId}_${userId}`;
  const queue = safeRead<Array<LifeCityEconomyActionRequest & { actionId: string }>>(key, []);
  if (!queue.some((item) => item.actionId === request.actionId)) {
    safeWrite(key, [...queue, request].slice(-100));
  }
};

export const executeLifeCityEconomyAction = async (
  schoolId: string,
  userId: string,
  request: LifeCityEconomyActionRequest
): Promise<LifeCityEconomyActionResponse> => {
  const actionId = request.actionId || createLifeCityActionId();
  const queuedRequest = { ...request, actionId };
  const client = getSupabaseClient();
  if (!client) {
    queueLifeCityAction(schoolId, userId, queuedRequest);
    throw new Error('ออฟไลน์: บันทึกคำสั่งไว้ส่งเมื่อเชื่อมต่อเครือข่ายกลับมา');
  }
  try {
    const { data, error } = await client.rpc('apply_life_city_economy_action', {
      p_school_id: schoolId,
      p_action_id: actionId,
      p_action_type: request.actionType,
      p_payload: request.payload,
      p_expected_revision: request.expectedRevision ?? null,
    });
    if (error) throw error;
    if (!data || typeof data !== 'object') throw new Error('server returned no economy result');
    return data as LifeCityEconomyActionResponse;
  } catch (error) {
    queueLifeCityAction(schoolId, userId, queuedRequest);
    recordGameTelemetry('economy_action_failed', {
      actionType: request.actionType,
      actionId,
      error: String(error),
    });
    throw error;
  }
};

export const flushLifeCityActionQueue = async (schoolId: string, userId: string): Promise<number> => {
  if (typeof window === 'undefined') return 0;
  const key = `${LIFE_CITY_ACTION_QUEUE_PREFIX}${schoolId}_${userId}`;
  const queue = safeRead<Array<LifeCityEconomyActionRequest & { actionId: string }>>(key, []);
  if (queue.length === 0) return 0;
  let completed = 0;
  for (const request of queue) {
    try {
      await executeLifeCityEconomyAction(schoolId, userId, {
        ...request,
        expectedRevision: undefined,
      });
      completed += 1;
    } catch {
      break;
    }
  }
  if (completed > 0) {
    safeWrite(key, queue.slice(completed));
  }
  return completed;
};

export const listLifeCitySnapshotsFromStore = <T>(schoolId: string): T[] => {
  if (typeof window === 'undefined' || !schoolId) return [];
  const prefix = `${LIFE_CITY_PREFIX}${schoolId}_`;
  const results: T[] = [];
  try {
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (!key || !key.startsWith(prefix)) continue;
      const parsed = safeRead<T | null>(key, null);
      if (parsed) results.push(parsed);
    }
  } catch {
    // ignore storage iteration errors
  }
  return results;
};

// Life City P2P Market (school-wide listings synced via school_campus_records)
export const loadCityP2PListingsFromStore = <T>(schoolId: string): T[] => {
  if (!schoolId) return [];
  const parsed = safeRead<T[]>(`${CITY_P2P_PREFIX}${schoolId}`, []);
  return Array.isArray(parsed) ? parsed : [];
};

export const saveCityP2PListingsToStore = <T>(schoolId: string, listings: T[]): void => {
  if (!schoolId) return;
  safeWrite(`${CITY_P2P_PREFIX}${schoolId}`, listings);
};

export const syncCityP2PListingToSupabase = (
  schoolId: string,
  listing: { id: string } & Record<string, unknown>,
  sold = false
): void => {
  if (!schoolId || !listing.id) return;
  void upsertCampusRecordToSupabase({
    schoolId,
    recordKind: 'city_p2p',
    recordId: listing.id,
    payload: {
      ...listing,
      sold,
      ...(sold ? { soldAt: new Date().toISOString() } : {}),
    },
  });
};

// Life City Co-op School Goal (school-wide shared goal synced via school_campus_records)
export const loadCityCoopGoalFromStore = <T>(schoolId: string): T | null => {
  if (!schoolId) return null;
  return safeRead<T | null>(`${CITY_COOP_PREFIX}${schoolId}`, null);
};

export const saveCityCoopGoalToStore = <T>(schoolId: string, goal: T): void => {
  if (!schoolId) return;
  safeWrite(`${CITY_COOP_PREFIX}${schoolId}`, goal);
  void upsertCampusRecordToSupabase({
    schoolId,
    recordKind: 'city_coop',
    recordId: 'active_goal',
    payload: goal,
  });
};

// Life City Shared Governance (Mayor Elections, Auctions, P2P Disputes, Co-op Guild Missions, Spy Reports)
const cityGovMemoryFallback = new Map<string, unknown>();

export const loadCityGovernanceFromStore = <T>(schoolId: string): T | null => {
  if (!schoolId) return null;
  if (typeof window === 'undefined') {
    return (cityGovMemoryFallback.get(schoolId) as T | undefined) ?? null;
  }
  return safeRead<T | null>(`${CITY_GOVERNANCE_PREFIX}${schoolId}`, null);
};

export const saveCityGovernanceToStore = <T>(schoolId: string, governance: T): void => {
  if (!schoolId) return;
  if (typeof window === 'undefined') {
    cityGovMemoryFallback.set(schoolId, governance);
  }
  safeWrite(`${CITY_GOVERNANCE_PREFIX}${schoolId}`, governance);
  void upsertCampusRecordToSupabase({
    schoolId,
    recordKind: 'city_coop',
    recordId: 'governance_v1',
    payload: governance,
  });
};

// Dream Town Personal Profile (Wardrobe, Room Decor, Likes, Player Shop)
export const loadDreamTownFromStore = <T>(schoolId: string, userId: string): T | null => {
  if (!schoolId || !userId) return null;
  return safeRead<T | null>(`${DREAM_TOWN_PREFIX}${schoolId}_${userId}`, null);
};

export const saveDreamTownToStore = <T>(
  schoolId: string,
  userId: string,
  state: T,
  studentId?: string
): void => {
  if (!schoolId || !userId) return;
  safeWrite(`${DREAM_TOWN_PREFIX}${schoolId}_${userId}`, state);
  void upsertCampusRecordToSupabase({
    schoolId,
    recordKind: 'dream_town',
    recordId: userId,
    studentId: studentId || null,
    payload: state,
  });
};

export const listDreamTownSnapshotsFromStore = <T>(schoolId: string): T[] => {
  if (typeof window === 'undefined' || !schoolId) return [];
  const prefix = `${DREAM_TOWN_PREFIX}${schoolId}_`;
  const results: T[] = [];
  try {
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (!key || !key.startsWith(prefix)) continue;
      const parsed = safeRead<T | null>(key, null);
      if (parsed) results.push(parsed);
    }
  } catch {
    // ignore storage iteration errors
  }
  return results;
};

// Personal Voxel Dream Plot (16x16 per student/teacher)
export const loadDreamPlotFromStore = <T>(schoolId: string, userId: string): T | null => {
  if (!schoolId || !userId) return null;
  return safeRead<T | null>(`${DREAM_PLOT_PREFIX}${schoolId}_${userId}`, null);
};

export const saveDreamPlotToStore = <T>(
  schoolId: string,
  userId: string,
  blocks: T,
  studentId?: string
): void => {
  if (!schoolId || !userId) return;
  safeWrite(`${DREAM_PLOT_PREFIX}${schoolId}_${userId}`, blocks);
  void upsertCampusRecordToSupabase({
    schoolId,
    recordKind: 'dream_plot',
    recordId: userId,
    studentId: studentId || null,
    payload: blocks,
  });
};

export const cleanupStudentCampusData = (schoolId: string, studentId: string): void => {
  const nextInterventions = getSchoolInterventions(schoolId).filter(
    (item) => item.studentId !== studentId
  );
  safeWrite(`${INTERVENTION_PREFIX}${schoolId}`, nextInterventions);

  const nextResponses = getConsentResponses(schoolId).filter(
    (item) => item.studentId !== studentId
  );
  safeWrite(`${CONSENT_RESPONSES_PREFIX}${schoolId}`, nextResponses);

  void deleteStudentCampusRecordsFromSupabase(schoolId, studentId);
};
