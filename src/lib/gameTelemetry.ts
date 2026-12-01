export type GameTelemetryType =
  | 'economy_action_failed'
  | 'economy_action_conflict'
  | 'supabase_sync_failed'
  | 'save_conflict'
  | 'webgl_context_lost'
  | 'low_fps';

export interface GameTelemetryEvent {
  type: GameTelemetryType;
  at: string;
  detail?: Record<string, unknown>;
}

const MAX_EVENTS = 100;
let inMemoryEvents: GameTelemetryEvent[] = [];

export const recordGameTelemetry = (
  type: GameTelemetryType,
  detail?: Record<string, unknown>
): GameTelemetryEvent => {
  const event: GameTelemetryEvent = {
    type,
    at: new Date().toISOString(),
    detail,
  };
  inMemoryEvents = [...inMemoryEvents, event].slice(-MAX_EVENTS);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent<GameTelemetryEvent>('baanpakkru:game-telemetry', { detail: event })
    );
  }
  return event;
};

export const getRecentGameTelemetry = (): GameTelemetryEvent[] =>
  inMemoryEvents.map((event) => ({ ...event, detail: event.detail ? { ...event.detail } : undefined }));
