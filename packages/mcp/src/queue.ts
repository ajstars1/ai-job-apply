import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { sameJob, type Tracker } from './tracker.js';

export interface QueuedJob {
  readonly url: string;
  readonly note?: string;
  readonly addedAt: string;
}

export interface QueueAddResult {
  readonly added: readonly string[];
  /** URL and why it wasn't added. */
  readonly refused: readonly { readonly url: string; readonly reason: string }[];
}

/**
 * Jobs waiting for `ai-job-apply run`: `<outputDir>/queue.json`. The queue is a to-do list;
 * the tracker says what happened, so a job stays queued until the tracker has an outcome.
 */
export class Queue {
  constructor(private readonly file: string) {}

  static in(outputDir: string): Queue {
    return new Queue(path.join(outputDir, 'queue.json'));
  }

  async list(): Promise<QueuedJob[]> {
    try {
      const data: unknown = JSON.parse(await readFile(this.file, 'utf8'));
      return Array.isArray(data) ? (data as QueuedJob[]).filter((j) => typeof j?.url === 'string') : [];
    } catch {
      return [];
    }
  }

  async add(urls: readonly string[], tracker: Tracker, note?: string, now = new Date()): Promise<QueueAddResult> {
    const jobs = await this.list();
    const added: string[] = [];
    const refused: { url: string; reason: string }[] = [];
    for (const raw of urls) {
      const url = raw.trim();
      if (!/^https?:\/\//i.test(url) || !URL.canParse(url)) {
        refused.push({ url, reason: 'not an http(s) URL' });
        continue;
      }
      const tracked = await tracker.find(url);
      if (tracked?.status === 'applied') {
        refused.push({ url, reason: `already applied${tracked.appliedAt ? ` on ${tracked.appliedAt}` : ''}` });
        continue;
      }
      if (jobs.some((j) => sameJob(j.url, url))) {
        refused.push({ url, reason: 'already queued' });
        continue;
      }
      jobs.push({ url, ...(note ? { note } : {}), addedAt: now.toISOString() });
      added.push(url);
    }
    if (added.length) await this.save(jobs);
    return { added, refused };
  }

  async remove(url: string): Promise<boolean> {
    const jobs = await this.list();
    const kept = jobs.filter((j) => !sameJob(j.url, url));
    if (kept.length === jobs.length) return false;
    await this.save(kept);
    return true;
  }

  private async save(jobs: readonly QueuedJob[]): Promise<void> {
    await mkdir(path.dirname(this.file), { recursive: true });
    const tmp = `${this.file}.${process.pid}.tmp`;
    await writeFile(tmp, `${JSON.stringify(jobs, null, 2)}\n`);
    await rename(tmp, this.file);
  }
}
