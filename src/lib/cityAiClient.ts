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

  try {
    const client = getSupabaseClient();
    if (client) {
      const { data } = await client.auth.getSession();
      const token = data.session?.access_token;
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
    }
  } catch {
    // Proceed without bearer token; server checks env key fallback
  }

  const response = await fetch('/api/city-ai/scam-chat', {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });

  const data = (await response.json().catch(() => null)) as
    | { result?: CityAiScamTurnResponse; message?: string; error?: string }
    | null;

  if (!response.ok || !data?.result) {
    throw new Error(data?.message || `AI Scam Simulator error (${response.status})`);
  }

  return data.result;
}
