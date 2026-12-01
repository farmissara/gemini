import { getSupabaseClient } from './supabase';

export interface GameGuild {
  id: string;
  schoolId: string;
  nameTh: string;
  gradeLevel?: string;
  ownerUserId: string;
  status: 'active' | 'archived';
  memberLimit: number;
  guildXp: number;
}

export interface GameTournament {
  id: string;
  schoolId: string;
  titleTh: string;
  subject: string;
  gradeLevel?: string;
  status: 'draft' | 'lobby' | 'running' | 'finished' | 'cancelled';
  hostUserId: string;
  joinCode: string;
  questionCount: number;
}

export interface GameTournamentEntry {
  tournamentId: string;
  userId: string;
  displayName: string;
  guildId?: string;
  score: number;
  correctCount: number;
  streakBest: number;
  rankPosition?: number;
}

export interface GameLearningEvent {
  id: string;
  eventType: string;
  score?: number;
  payload: Record<string, unknown>;
  createdAt: string;
}

export async function listGameGuilds(schoolId: string): Promise<GameGuild[]> {
  const client = getSupabaseClient();
  if (!client) return [];
  const { data, error } = await client
    .from('game_guilds')
    .select('*')
    .eq('school_id', schoolId)
    .eq('status', 'active')
    .order('guild_xp', { ascending: false });
  if (error) return [];
  return (data || []).map((row) => ({
    id: row.id,
    schoolId: row.school_id,
    nameTh: row.name_th,
    gradeLevel: row.grade_level || undefined,
    ownerUserId: row.owner_user_id,
    status: row.status,
    memberLimit: row.member_limit,
    guildXp: row.guild_xp,
  }));
}

export async function createGameGuild(
  schoolId: string,
  nameTh: string,
  gradeLevel?: string
): Promise<GameGuild | null> {
  const client = getSupabaseClient();
  if (!client) return null;
  const { data: session } = await client.auth.getSession();
  const userId = session.session?.user?.id;
  if (!userId) throw new Error('กรุณาเข้าสู่ระบบ');
  const { data, error } = await client
    .from('game_guilds')
    .insert({
      school_id: schoolId,
      name_th: nameTh.trim().slice(0, 80),
      grade_level: gradeLevel || null,
      owner_user_id: userId,
    })
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return {
    id: data.id,
    schoolId: data.school_id,
    nameTh: data.name_th,
    gradeLevel: data.grade_level || undefined,
    ownerUserId: data.owner_user_id,
    status: data.status,
    memberLimit: data.member_limit,
    guildXp: data.guild_xp,
  };
}

export async function joinGameGuild(
  schoolId: string,
  guildId: string,
  studentId?: string
): Promise<boolean> {
  const client = getSupabaseClient();
  if (!client) return false;
  const { data: session } = await client.auth.getSession();
  const userId = session.session?.user?.id;
  if (!userId) return false;
  const { error } = await client.from('game_guild_members').upsert({
    guild_id: guildId,
    school_id: schoolId,
    user_id: userId,
    student_id: studentId || null,
  }, { onConflict: 'guild_id,user_id' });
  return !error;
}

export async function createGameTournament(params: {
  schoolId: string;
  titleTh: string;
  subject?: string;
  gradeLevel?: string;
  questionCount?: number;
}): Promise<{ id: string; joinCode: string; status: string }> {
  const client = getSupabaseClient();
  if (!client) throw new Error('Supabase is not configured');
  const { data, error } = await client.rpc('create_game_tournament', {
    p_school_id: params.schoolId,
    p_title: params.titleTh,
    p_subject: params.subject || 'ทุกกลุ่มสาระ',
    p_grade_level: params.gradeLevel || null,
    p_question_count: params.questionCount || 10,
  });
  if (error) throw new Error(error.message);
  return data as { id: string; joinCode: string; status: string };
}

export async function joinGameTournament(params: {
  schoolId: string;
  joinCode: string;
  displayName: string;
  guildId?: string;
}): Promise<{ id: string; title: string; status: string }> {
  const client = getSupabaseClient();
  if (!client) throw new Error('Supabase is not configured');
  const { data, error } = await client.rpc('join_game_tournament', {
    p_school_id: params.schoolId,
    p_join_code: params.joinCode,
    p_display_name: params.displayName,
    p_guild_id: params.guildId || null,
  });
  if (error) throw new Error(error.message);
  return data as { id: string; title: string; status: string };
}

export async function listTournamentEntries(tournamentId: string): Promise<GameTournamentEntry[]> {
  const client = getSupabaseClient();
  if (!client) return [];
  const { data, error } = await client
    .from('game_tournament_entries')
    .select('*')
    .eq('tournament_id', tournamentId)
    .order('score', { ascending: false })
    .order('correct_count', { ascending: false });
  if (error) return [];
  return (data || []).map((row, index) => ({
    tournamentId: row.tournament_id,
    userId: row.user_id,
    displayName: row.display_name,
    guildId: row.guild_id || undefined,
    score: row.score,
    correctCount: row.correct_count,
    streakBest: row.streak_best,
    rankPosition: index + 1,
  }));
}

export async function recordLearningEvent(params: {
  schoolId: string;
  studentId?: string;
  eventType:
    | 'mission_started'
    | 'mission_completed'
    | 'mission_failed'
    | 'ai_tutor_query'
    | 'ai_tutor_completed'
    | 'tournament_joined'
    | 'tournament_answer'
    | 'tournament_finished'
    | 'guild_joined'
    | 'guild_contributed'
    | 'offline_sync';
  missionId?: string;
  tournamentId?: string;
  guildId?: string;
  score?: number;
  payload?: Record<string, unknown>;
}): Promise<boolean> {
  const client = getSupabaseClient();
  if (!client) return false;
  const { data: session } = await client.auth.getSession();
  const userId = session.session?.user?.id;
  if (!userId) return false;
  const { error } = await client.from('game_learning_events').insert({
    school_id: params.schoolId,
    user_id: userId,
    student_id: params.studentId || null,
    event_type: params.eventType,
    mission_id: params.missionId || null,
    tournament_id: params.tournamentId || null,
    guild_id: params.guildId || null,
    score: params.score ?? null,
    payload: params.payload || {},
  });
  return !error;
}
