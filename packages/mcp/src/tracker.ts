import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';

/**
 * `skipped`: deliberately not applied (AI policy, posting closed, outside your preferences).
 * `needs_you`: an unattended run stopped and a person has to finish it (CAPTCHA, a question
 * the profile can't answer truthfully, a submission it couldn't confirm).
 */
export const STATUSES = ['prepared', 'applied', 'needs_you', 'skipped', 'replied', 'interview', 'offer', 'rejected', 'withdrawn'] as const;
export type Status = (typeof STATUSES)[number];

export interface Application {
  readonly id: string;
  readonly company: string;
  readonly role: string;
  readonly url: string;
  readonly status: Status;
  /** Local date (YYYY-MM-DD) the application was confirmed submitted. */
  readonly appliedAt: string | null;
  readonly resume: string | null;
  readonly notes: string;
  readonly updatedAt: string;
  /** Local dates you followed up on, oldest first. */
  readonly followUps?: readonly string[];
}

export interface ApplicationInput {
  readonly company: string;
  readonly role: string;
  readonly url: string;
  readonly status: Status;
  readonly resume?: string;
  readonly notes?: string;
  /** You followed up today (an email or a message to the recruiter). */
  readonly followedUp?: boolean;
}

/** The calendar date where the user is, not in UTC: an evening in India is still "today". */
export const localDate = (date: Date): string => {
  const pad = (n: number): string => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

/**
 * One job, however it was written: host lowercased, no query, hash or trailing slash, and
 * without the `/application` suffix Ashby and Lever add to the apply page.
 */
export const normalizeJobUrl = (raw: string): string => {
  try {
    const url = new URL(raw);
    const pathname = url.pathname.replace(/\/+$/, '').replace(/\/(application|apply)$/i, '');
    return `${url.protocol}//${url.hostname.toLowerCase()}${pathname}`;
  } catch {
    return raw.trim();
  }
};

const followUps = (previous: readonly string[] | undefined, today: string | null): { followUps?: readonly string[] } => {
  const all = [...(previous ?? []), ...(today && !previous?.includes(today) ? [today] : [])];
  return all.length ? { followUps: all } : {};
};

export const sameJob = (a: string, b: string): boolean => normalizeJobUrl(a) === normalizeJobUrl(b);

/**
 * A plain JSON tracker in the output folder: readable, diffable, easy to back up.
 * One record per job URL; recording again updates it.
 */
export class Tracker {
  constructor(private readonly file: string) {}

  static in(outputDir: string): Tracker {
    return new Tracker(path.join(outputDir, 'applications.json'));
  }

  async list(): Promise<Application[]> {
    try {
      const data: unknown = JSON.parse(await readFile(this.file, 'utf8'));
      return Array.isArray(data) ? (data as Application[]) : [];
    } catch {
      return [];
    }
  }

  async find(url: string): Promise<Application | undefined> {
    return (await this.list()).find((a) => sameJob(a.url, url));
  }

  async record(input: ApplicationInput, now = new Date()): Promise<Application> {
    const all = await this.list();
    const existing = all.find((a) => sameJob(a.url, input.url));
    const today = localDate(now);
    const next: Application = {
      id: existing?.id ?? `${input.company}-${input.role}`.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60),
      company: input.company,
      role: input.role,
      url: existing?.url ?? input.url,
      status: input.status,
      appliedAt: input.status === 'applied' ? (existing?.appliedAt ?? today) : (existing?.appliedAt ?? null),
      resume: input.resume ?? existing?.resume ?? null,
      notes: [existing?.notes, input.notes].filter(Boolean).join('\n'),
      updatedAt: now.toISOString(),
      ...followUps(existing?.followUps, input.followedUp ? today : null),
    };
    const updated = existing ? all.map((a) => (a === existing ? next : a)) : [...all, next];
    await mkdir(path.dirname(this.file), { recursive: true });
    // Write-then-rename so a crash never leaves a half-written tracker.
    const tmp = `${this.file}.${process.pid}.tmp`;
    await writeFile(tmp, `${JSON.stringify(updated, null, 2)}\n`);
    await rename(tmp, this.file);
    return next;
  }
}
