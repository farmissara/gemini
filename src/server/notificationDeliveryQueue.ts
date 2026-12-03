import type { SupabaseClient } from '@supabase/supabase-js';
import type { EnvReader } from './rateLimiter.ts';
import { logStructured } from './observability.ts';

export interface FallbackEmailTarget {
  email: string;
  name?: string;
}

export async function dispatchResendFallbackEmails(params: {
  getEnv: EnvReader;
  recipients: FallbackEmailTarget[];
  subject: string;
  bodyText: string;
  html?: string;
}): Promise<{ sent: number; failed: number; skippedReason?: string }> {
  const apiKey = params.getEnv('RESEND_API_KEY');
  const fromEmail = params.getEnv('RESEND_FROM_EMAIL');
  const replyTo = params.getEnv('REPLY_TO_EMAIL');
  if (!apiKey || !fromEmail) {
    return { sent: 0, failed: 0, skippedReason: 'RESEND_NOT_CONFIGURED' };
  }

  const uniqueEmails = Array.from(
    new Map(
      params.recipients
        .filter((r) => typeof r.email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.email.trim()))
        .map((r) => [r.email.trim().toLowerCase(), { email: r.email.trim(), name: r.name }]),
    ).values(),
  ).slice(0, 50);

  if (uniqueEmails.length === 0) {
    return { sent: 0, failed: 0, skippedReason: 'NO_VALID_RECIPIENTS' };
  }

  let sent = 0;
  let failed = 0;

  await Promise.all(
    uniqueEmails.map(async (recipient) => {
      try {
        const resp = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: fromEmail,
            to: [recipient.email],
            ...(replyTo ? { reply_to: replyTo } : {}),
            subject: params.subject.slice(0, 150),
            text: params.bodyText.slice(0, 4000),
            ...(params.html ? { html: params.html.slice(0, 12000) } : {}),
          }),
          signal: AbortSignal.timeout(5000),
        });
        if (resp.ok) {
          sent += 1;
        } else {
          failed += 1;
        }
      } catch {
        failed += 1;
      }
    }),
  );

  return { sent, failed };
}

export async function recordNotificationDeliveryLog(params: {
  serviceClient: SupabaseClient;
  schoolId: string;
  channel: 'web_push' | 'email_fallback';
  category: string;
  attemptedCount: number;
  deliveredCount: number;
  failedCount: number;
  errorSummary?: string;
}): Promise<void> {
  try {
    const { error } = await params.serviceClient.from('notification_delivery_logs').insert({
      school_id: params.schoolId,
      channel: params.channel,
      category: params.category,
      attempted_count: params.attemptedCount,
      delivered_count: params.deliveredCount,
      failed_count: params.failedCount,
      error_summary: params.errorSummary ? params.errorSummary.slice(0, 300) : null,
    });
    if (error && !/does not exist|schema cache|PGRST205|42P01/i.test(error.message)) {
      logStructured('warn', 'notification_delivery_log_failed', { message: error.message });
    }
  } catch {
    // Non-blocking audit log
  }
}
