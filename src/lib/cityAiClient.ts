import { getSupabaseClient } from './supabase';

export type CityAiScamScenarioId =
  | 'call_center_police'
  | 'crypto_roi'
  | 'parcel_cod_link'
  | 'scholarship_fee';

export interface CityAiScamTurnPayload {
  scenarioId: CityAiScamScenarioId;
  playerMessage: string;
  chatHistory: Array<{ role: 'player' | 'npc'; text: string }>;
  studentGradeLevel?: string;
}

export interface CityAiScamTurnResponse {
  npcReplyTh: string;
  scamTacticTag: string;
  hiddenRedFlagTh: string;
  playerDetectionScore: number;
  isScamExposed: boolean;
  cyberTipTh: string;
  recommendedVerdict: 'block_and_report' | 'verify_official' | 'keep_questioning';
}

export async function sendCityAiScamChatTurn(
  payload: CityAiScamTurnPayload
): Promise<CityAiScamTurnResponse> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  const client = getSupabaseClient();
  if (!client) throw new Error('กรุณาเข้าสู่ระบบก่อนใช้งาน AI');
  const { data: sessionData, error } = await client.auth.getSession();
  if (error) throw new Error(`ตรวจสอบเซสชันไม่สำเร็จ: ${error.message}`);
  const token = sessionData.session?.access_token;
  if (!token) throw new Error('กรุณาเข้าสู่ระบบก่อนใช้งาน AI');
  headers.Authorization = `Bearer ${token}`;

  const response = await fetch('/api/city-ai/scam-chat', {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });

  const responseData = (await response.json().catch(() => null)) as
    | { result?: CityAiScamTurnResponse; message?: string; error?: string }
    | null;

  if (!response.ok || !responseData?.result) {
    throw new Error(responseData?.message || `AI Scam Simulator error (${response.status})`);
  }

  return responseData.result;
}
