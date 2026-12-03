export interface ClientErrorPayload {
  kind: 'runtime' | 'promise' | 'boundary';
  message: string;
  viewName?: string;
  route?: string;
  stack?: string;
}

const MAX_SESSION_REPORTS = 20;
const DEDUPE_WINDOW_MS = 15_000;

let sentCount = 0;
let installed = false;
const recentFingerprints = new Map<string, number>();

export function sanitizeTelemetryText(input: string, maxLen = 600): string {
  return input
    .replace(/Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi, 'Bearer [REDACTED]')
    .replace(/AIza[0-9A-Za-z\-_]{20,}/g, '[REDACTED_KEY]')
    .replace(/\b\d{13}\b/g, '[REDACTED_NID]')
    .trim()
    .slice(0, maxLen);
}

export function resetTelemetryDedupeForTests(): void {
  sentCount = 0;
  recentFingerprints.clear();
}

export async function reportClientError(
  payload: ClientErrorPayload,
  now: number = Date.now(),
): Promise<boolean> {
  const cleanMessage = sanitizeTelemetryText(payload.message || '', 500);
  if (!cleanMessage) return false;
  if (sentCount >= MAX_SESSION_REPORTS) return false;

  const fingerprint = `${payload.kind}:${payload.viewName || ''}:${cleanMessage.slice(0, 120)}`;
  const previousAt = recentFingerprints.get(fingerprint);
  if (previousAt !== undefined && now - previousAt < DEDUPE_WINDOW_MS) {
    return false;
  }

  recentFingerprints.set(fingerprint, now);
  if (recentFingerprints.size > 50) {
    for (const [key, ts] of recentFingerprints) {
      if (now - ts >= DEDUPE_WINDOW_MS) recentFingerprints.delete(key);
    }
  }
  sentCount += 1;

  if (typeof fetch !== 'function') return false;

  const route =
    payload.route ||
    (typeof window !== 'undefined' ? `${window.location.pathname}${window.location.search}` : '/');

  try {
    await fetch('/api/telemetry/client-error', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      keepalive: true,
      body: JSON.stringify({
        kind: payload.kind,
        message: cleanMessage,
        viewName: payload.viewName ? sanitizeTelemetryText(payload.viewName, 80) : undefined,
        route: sanitizeTelemetryText(route, 160),
        stack: payload.stack ? sanitizeTelemetryText(payload.stack, 700) : undefined,
      }),
    });
    return true;
  } catch {
    return false;
  }
}

export function installGlobalErrorTelemetry(): () => void {
  if (typeof window === 'undefined' || installed) {
    return () => undefined;
  }
  installed = true;

  const handleError = (event: ErrorEvent) => {
    const message = event.message || event.error?.message || 'Uncaught runtime error';
    void reportClientError({
      kind: 'runtime',
      message: String(message),
      stack: event.error instanceof Error ? event.error.stack : undefined,
    });
  };

  const handleRejection = (event: PromiseRejectionEvent) => {
    const reason = event.reason;
    const message =
      reason instanceof Error ? reason.message : typeof reason === 'string' ? reason : 'Unhandled promise rejection';
    void reportClientError({
      kind: 'promise',
      message,
      stack: reason instanceof Error ? reason.stack : undefined,
    });
  };

  window.addEventListener('error', handleError);
  window.addEventListener('unhandledrejection', handleRejection);

  return () => {
    window.removeEventListener('error', handleError);
    window.removeEventListener('unhandledrejection', handleRejection);
    installed = false;
  };
}
