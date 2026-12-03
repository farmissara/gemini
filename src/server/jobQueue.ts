import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { logStructured } from './observability.ts';

export type ServerJobStatus = 'queued' | 'running' | 'completed' | 'dead_letter';

export interface ServerJobRecord {
  id: string;
  name: string;
  attempts: number;
  maxAttempts: number;
  status: ServerJobStatus;
  runAt: number;
  lastError?: string;
}

export interface ServerJobQueueOptions {
  snapshotPath?: string | null;
}

interface InternalJob {
  record: ServerJobRecord;
  handler: () => Promise<void>;
  timer?: ReturnType<typeof setTimeout>;
  baseBackoffMs: number;
}

export class ServerJobQueue {
  private readonly jobs = new Map<string, InternalJob>();
  private readonly deadLetters: ServerJobRecord[] = [];
  private readonly maxDeadLetters = 50;
  private readonly snapshotPath: string | null;

  constructor(options?: ServerJobQueueOptions) {
    this.snapshotPath = options?.snapshotPath ?? null;
    this.restoreSnapshot();
  }

  private restoreSnapshot(): void {
    if (!this.snapshotPath) return;
    try {
      if (!fs.existsSync(this.snapshotPath)) return;
      const raw = fs.readFileSync(this.snapshotPath, 'utf8');
      const parsed = JSON.parse(raw) as { deadLetters?: ServerJobRecord[] };
      if (Array.isArray(parsed.deadLetters)) {
        this.deadLetters.push(...parsed.deadLetters.slice(0, this.maxDeadLetters));
      }
    } catch {
      // Ignore corrupt or inaccessible snapshot files
    }
  }

  private persistSnapshot(): void {
    if (!this.snapshotPath) return;
    try {
      fs.mkdirSync(path.dirname(this.snapshotPath), { recursive: true });
      const payload = {
        updatedAt: new Date().toISOString(),
        pending: Array.from(this.jobs.values()).map((entry) => ({ ...entry.record })),
        deadLetters: this.deadLetters.slice(0, this.maxDeadLetters),
      };
      fs.writeFileSync(this.snapshotPath, JSON.stringify(payload), 'utf8');
    } catch {
      // Snapshot persistence must never crash job execution
    }
  }

  enqueue(params: {
    name: string;
    delayMs?: number;
    maxAttempts?: number;
    baseBackoffMs?: number;
    handler: () => Promise<void>;
  }): ServerJobRecord {
    const id = `job-${randomUUID().slice(0, 12)}`;
    const delayMs = Math.max(0, params.delayMs ?? 0);
    const maxAttempts = Math.max(1, Math.min(5, params.maxAttempts ?? 3));
    const baseBackoffMs = Math.max(250, params.baseBackoffMs ?? 1000);

    const record: ServerJobRecord = {
      id,
      name: params.name,
      attempts: 0,
      maxAttempts,
      status: 'queued',
      runAt: Date.now() + delayMs,
    };

    const internal: InternalJob = {
      record,
      handler: params.handler,
      baseBackoffMs,
    };

    this.jobs.set(id, internal);
    this.schedule(internal, delayMs);
    this.persistSnapshot();
    return { ...record };
  }

  private schedule(job: InternalJob, delayMs: number): void {
    if (job.timer) clearTimeout(job.timer);
    job.record.runAt = Date.now() + delayMs;
    job.timer = setTimeout(() => {
      void this.execute(job);
    }, delayMs);
    job.timer.unref?.();
  }

  private async execute(job: InternalJob): Promise<void> {
    job.record.status = 'running';
    job.record.attempts += 1;
    try {
      await job.handler();
      job.record.status = 'completed';
      this.jobs.delete(job.record.id);
      this.persistSnapshot();
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      job.record.lastError = message.slice(0, 300);
      if (job.record.attempts < job.record.maxAttempts) {
        const nextDelay = job.baseBackoffMs * Math.pow(2, job.record.attempts - 1);
        job.record.status = 'queued';
        logStructured('warn', 'background_job_retry', {
          message: `Job ${job.record.name} retry #${job.record.attempts}: ${job.record.lastError}`,
          meta: { jobId: job.record.id, nextDelayMs: nextDelay },
        });
        this.schedule(job, nextDelay);
        this.persistSnapshot();
      } else {
        job.record.status = 'dead_letter';
        this.jobs.delete(job.record.id);
        this.deadLetters.unshift({ ...job.record });
        if (this.deadLetters.length > this.maxDeadLetters) {
          this.deadLetters.length = this.maxDeadLetters;
        }
        this.persistSnapshot();
        logStructured('error', 'background_job_dead_letter', {
          message: `Job ${job.record.name} exhausted ${job.record.maxAttempts} attempts: ${job.record.lastError}`,
          meta: { jobId: job.record.id },
        });
      }
    }
  }

  getStats(): {
    pendingCount: number;
    deadLetterCount: number;
    recentDeadLetters: ServerJobRecord[];
    snapshotEnabled: boolean;
  } {
    return {
      pendingCount: this.jobs.size,
      deadLetterCount: this.deadLetters.length,
      recentDeadLetters: this.deadLetters.slice(0, 10),
      snapshotEnabled: Boolean(this.snapshotPath),
    };
  }

  shutdown(): void {
    this.persistSnapshot();
    for (const job of this.jobs.values()) {
      if (job.timer) clearTimeout(job.timer);
    }
    this.jobs.clear();
  }
}

const defaultSnapshotPath =
  process.env.JOB_QUEUE_SNAPSHOT_PATH ||
  path.join(os.tmpdir(), 'baanpakkru-server-job-queue.json');

export const serverJobQueue = new ServerJobQueue({ snapshotPath: defaultSnapshotPath });
