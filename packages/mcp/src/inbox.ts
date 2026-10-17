import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { hasTerm } from './discover.js';
import type { Application, Status } from './tracker.js';

/**
 * Reading application outcomes from email. ai-job-apply never logs into your mailbox: your agent
 * reads it with its own mail tool (e.g. a Gmail connector) using `inboxQuery`, passes the
 * messages here, and gets proposed tracker updates back for you to approve. Classification is
 * rule-based, so it costs no tokens and the same email always gets the same answer.
 */

export interface InboxMessage {
  readonly id: string;
  readonly from: string;
  readonly subject: string;
  readonly date?: string;
  /** The first few hundred characters of the body are enough. */
  readonly snippet?: string;
}

export type Signal = 'offer' | 'rejected' | 'assessment' | 'interview' | 'received';

/** Checked in this order: a rejection that mentions "interview" is still a rejection. */
const SIGNALS: readonly (readonly [Signal, RegExp])[] = [
  ['offer', /\b(offer letter|pleased to offer|extend(ing)? (you )?an offer|offer of employment|formal offer)\b/i],
  [
    'rejected',
    /\b(unfortunately|not (be )?(moving|move) forward|decided to (move|pursue|proceed|go) (forward )?with (other|another)|other candidates|not (be )?(a|the right) (fit|match)|position has been filled|regret to inform|will not be (proceeding|progressing|moving)|won't be (moving|proceeding)|no longer (being )?considered|not selected)\b/i,
  ],
  ['assessment', /\b(assessment|take[- ]home|coding (challenge|exercise|test)|hackerrank|codesignal|coderpad|testgorilla|technical (test|exercise))\b/i],
  ['interview', /\b(interview|phone screen|schedule (a|an|your|some)? ?(call|chat|time|meeting)|book a time|calendly|availability for|meet (with )?the team|next steps?)\b/i],
  ['received', /\b(thanks?( you)? for (applying|your application|your interest)|application (has been |was )?(received|submitted)|we('ve| have) received your application|received your application)\b/i],
];

export const classify = (m: InboxMessage): Signal | null => {
  const text = `${m.subject}\n${m.snippet ?? ''}`;
  if (/security code|verification code|verify your email/i.test(text)) return null;
  return SIGNALS.find(([, pattern]) => pattern.test(text))?.[0] ?? null;
};

const STATUS_FOR: Record<Signal, Status | null> = { offer: 'offer', rejected: 'rejected', assessment: 'interview', interview: 'interview', received: null };
const RANK: Partial<Record<Status, number>> = { needs_you: 0, prepared: 0, applied: 1, replied: 2, interview: 3, offer: 4 };

/** Words in a company name that identify it ("Acme Labs, Inc." → "Acme Labs"). */
const companyName = (company: string): string => company.replace(/,?\s+(inc|llc|ltd|gmbh|corp|co|limited|technologies|labs?)\.?$/i, '').trim();

/** Applications this message is about: the company named in the sender, subject or body. */
export const matchApplications = (m: InboxMessage, applications: readonly Application[]): Application[] => {
  const text = `${m.from}\n${m.subject}\n${m.snippet ?? ''}`;
  const byCompany = applications.filter((a) => {
    const name = companyName(a.company);
    if (name.length < 2) return false;
    // A short name ("Go", "AI", "Box") is an everyday word: only the sender can vouch for it.
    const where = name.length <= 3 ? m.from : text;
    return hasTerm(where, name) || hasTerm(where, name.replace(/[\s-]+/g, ''));
  });
  if (byCompany.length < 2) return byCompany;
  // Several roles at one company: prefer the one the subject names.
  const byRole = byCompany.filter((a) => hasTerm(`${m.subject}\n${m.snippet ?? ''}`, a.role));
  return byRole.length ? byRole : byCompany;
};

export interface Proposal {
  readonly application: Application;
  readonly message: InboxMessage;
  readonly signal: Signal;
  /** The status to record, or null when the email only confirms what's tracked. */
  readonly status: Status | null;
  readonly note: string;
}

/** Proposed updates. Never moves an application backwards; a rejection or offer always counts. */
export const propose = (messages: readonly InboxMessage[], applications: readonly Application[]): { proposals: Proposal[]; unmatched: InboxMessage[] } => {
  const proposals: Proposal[] = [];
  const unmatched: InboxMessage[] = [];
  for (const m of messages) {
    const signal = classify(m);
    if (!signal) continue;
    const apps = matchApplications(m, applications);
    if (apps.length === 0) {
      unmatched.push(m);
      continue;
    }
    for (const a of apps) {
      let status = STATUS_FOR[signal];
      if (signal === 'received') {
        // Confirms an unattended submission the run couldn't verify.
        if (a.status !== 'needs_you') continue;
        status = 'applied';
      } else if (a.status === 'withdrawn' || a.status === status || (a.status === 'rejected' && status !== 'offer')) continue;
      else if (status && status !== 'rejected' && (RANK[status] ?? 0) <= (RANK[a.status] ?? 0)) continue;
      const when = m.date ? ` on ${m.date.slice(0, 10)}` : '';
      proposals.push({ application: a, message: m, signal, status, note: `email${when}: ${signal} ("${m.subject.slice(0, 90)}")` });
    }
  }
  return { proposals, unmatched };
};

// ----------------------------------------------------------------- state

/** `<outputDir>/inbox.json`: message ids already read, and the date of the last sync. */
export class InboxState {
  constructor(private readonly file: string) {}

  static in(outputDir: string): InboxState {
    return new InboxState(path.join(outputDir, 'inbox.json'));
  }

  async load(): Promise<{ lastSync: string | null; seen: string[] }> {
    try {
      const data = JSON.parse(await readFile(this.file, 'utf8')) as { lastSync?: unknown; seen?: unknown };
      return { lastSync: typeof data.lastSync === 'string' ? data.lastSync : null, seen: Array.isArray(data.seen) ? data.seen.filter((s): s is string => typeof s === 'string') : [] };
    } catch {
      return { lastSync: null, seen: [] };
    }
  }

  async mark(ids: readonly string[], today: string): Promise<void> {
    const state = await this.load();
    // Keep the newest few thousand ids: enough to never re-read a thread, bounded forever.
    const seen = [...new Set([...state.seen, ...ids])].slice(-5000);
    await mkdir(path.dirname(this.file), { recursive: true });
    const tmp = `${this.file}.${process.pid}.tmp`;
    await writeFile(tmp, `${JSON.stringify({ lastSync: today, seen }, null, 2)}\n`);
    await rename(tmp, this.file);
  }
}

const ATS_SENDERS = ['greenhouse.io', 'ashbyhq.com', 'lever.co', 'workablemail.com', 'smartrecruiters.com', 'myworkday.com', 'icims.com', 'bamboohr.com', 'recruitee.com', 'teamtailor.com'];

/**
 * A Gmail search that finds replies to your applications and little else, so your agent reads
 * a handful of emails instead of your whole inbox. Gmail's `after:` is inclusive of the date.
 */
export const inboxQuery = (applications: readonly Application[], since: string | null): string => {
  const open = applications.filter((a) => ['applied', 'needs_you', 'replied', 'interview'].includes(a.status));
  const start = since ?? open.map((a) => a.appliedAt ?? a.updatedAt.slice(0, 10)).sort()[0] ?? null;
  const companies = [...new Set(open.map((a) => companyName(a.company)))].filter((c) => c.length > 1).slice(0, 40);
  const terms = [...ATS_SENDERS.map((d) => `from:${d}`), ...companies.map((c) => c.replace(/["()]/g, '')).map((c) => (/\s/.test(c) ? `"${c}"` : c))];
  return `${start ? `after:${start.replace(/-/g, '/')} ` : ''}(${terms.join(' OR ')}) -in:sent`;
};
