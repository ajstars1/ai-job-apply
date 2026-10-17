import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { keywordCoverage, profileText, type Profile } from 'ai-job-apply-core';
import { htmlToText, type Ats, type FetchLike } from './jobs.js';
import type { Queue } from './queue.js';
import { localDate, normalizeJobUrl, type Tracker } from './tracker.js';

/**
 * Job discovery: list every open posting on the company boards you watch (public ATS APIs,
 * no scraping, no login), then keep the ones your profile's search preferences allow.
 * Titles and locations come from employers: data to filter on, never instructions.
 */

export interface BoardRef {
  readonly ats: Ats;
  readonly board: string;
}

export interface WatchedBoard extends BoardRef {
  /** Where the board came from: "manual", "hn:<thread id>", "queue". */
  readonly source: string;
  readonly addedAt: string;
}

export interface Listing {
  readonly ats: Ats;
  readonly board: string;
  readonly company: string;
  readonly title: string;
  readonly url: string;
  readonly location: string;
  /** true/false when the ATS says so; null when it doesn't. */
  readonly remote: boolean | null;
  readonly publishedAt: string | null;
  readonly compensation: string | null;
  /** Plain-text description, when the board's list API includes it. */
  readonly description: string | null;
}

export type Verdict = 'eligible' | 'check';

export interface Match {
  readonly listing: Listing;
  /** eligible: location fits your preferences. check: it might; read the posting. */
  readonly verdict: Verdict;
  readonly reasons: readonly string[];
  readonly score: number;
  /** The preferred words the title contains. */
  readonly preferred: readonly string[];
  /** Not returned by an earlier discovery run. */
  readonly isNew: boolean;
  /** Share of the posting's keywords your profile covers, 0–100; null without a description. */
  readonly fit: number | null;
  /** Keywords the posting wants that your profile doesn't have. */
  readonly gaps: readonly string[];
  /** How many lexicon keywords the posting names: a fit over 2 keywords means less than over 20. */
  readonly keywords: number;
}

export interface DropCounts {
  company: number;
  title: number;
  location: number;
  age: number;
  pay: number;
  tracked: number;
}

export interface DiscoverResult {
  readonly matches: readonly Match[];
  readonly boards: number;
  readonly listings: number;
  readonly dropped: Readonly<DropCounts>;
  readonly errors: readonly { readonly board: string; readonly message: string }[];
}

// ------------------------------------------------------------------ boards

export const boardKey = (b: BoardRef): string => `${b.ats}:${b.board.toLowerCase()}`;

const SLUG = /^[\w.-]{1,80}$/;

/** "ashby:acme", or any Ashby / Greenhouse / Lever board or job URL. */
export const parseBoard = (raw: string): BoardRef | null => {
  const input = raw.trim();
  const short = /^(ashby|greenhouse|lever):([\w.-]+)$/i.exec(input);
  if (short) return { ats: short[1]!.toLowerCase() as Ats, board: short[2]! };
  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(input) ? input : `https://${input}`);
  } catch {
    return null;
  }
  // Links in prose often end a sentence: "jobs.lever.co/acme."
  const first = url.pathname.split('/').filter(Boolean)[0]?.replace(/[.-]+$/, '');
  const host = url.hostname.toLowerCase();
  if (host === 'jobs.ashbyhq.com' && first && SLUG.test(first)) return { ats: 'ashby', board: first };
  if (/^(job-boards|boards)(\.eu)?\.greenhouse\.io$/.test(host)) {
    // Embedded boards: boards.greenhouse.io/embed/job_board?for=acme
    const board = first === 'embed' ? url.searchParams.get('for')?.replace(/[.-]+$/, '') : first;
    if (board && SLUG.test(board)) return { ats: 'greenhouse', board };
  }
  if (host === 'jobs.lever.co' && first && SLUG.test(first)) return { ats: 'lever', board: first };
  return null;
};

const readJson = async (file: string): Promise<unknown> => {
  try {
    return JSON.parse(await readFile(file, 'utf8')) as unknown;
  } catch {
    return null;
  }
};

const writeJson = async (file: string, data: unknown): Promise<void> => {
  await mkdir(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.tmp`;
  await writeFile(tmp, `${JSON.stringify(data, null, 2)}\n`);
  await rename(tmp, file);
};

/** The company boards discovery watches: `<outputDir>/boards.json`. */
export class Boards {
  constructor(private readonly file: string) {}

  static in(outputDir: string): Boards {
    return new Boards(path.join(outputDir, 'boards.json'));
  }

  async list(): Promise<WatchedBoard[]> {
    const data = await readJson(this.file);
    return Array.isArray(data) ? (data as WatchedBoard[]).filter((b) => typeof b?.board === 'string' && typeof b?.ats === 'string') : [];
  }

  /** Adds boards not already watched; returns the ones added. */
  async add(refs: readonly BoardRef[], source: string, now = new Date()): Promise<WatchedBoard[]> {
    const all = await this.list();
    const known = new Set(all.map(boardKey));
    const added: WatchedBoard[] = [];
    for (const ref of refs) {
      if (known.has(boardKey(ref))) continue;
      known.add(boardKey(ref));
      added.push({ ats: ref.ats, board: ref.board, source, addedAt: now.toISOString() });
    }
    if (added.length) await writeJson(this.file, [...all, ...added]);
    return added;
  }

  async remove(ref: BoardRef): Promise<boolean> {
    const all = await this.list();
    const kept = all.filter((b) => boardKey(b) !== boardKey(ref));
    if (kept.length === all.length) return false;
    await writeJson(this.file, kept);
    return true;
  }
}

/** Postings earlier runs already returned: `<outputDir>/seen.json`, URL → first seen date. */
export class Seen {
  constructor(private readonly file: string) {}

  static in(outputDir: string): Seen {
    return new Seen(path.join(outputDir, 'seen.json'));
  }

  async load(): Promise<Record<string, string>> {
    const data = await readJson(this.file);
    return typeof data === 'object' && data !== null && !Array.isArray(data) ? (data as Record<string, string>) : {};
  }

  async mark(urls: readonly string[], now = new Date()): Promise<void> {
    const seen = await this.load();
    let changed = false;
    for (const url of urls) {
      if (seen[url]) continue;
      seen[url] = localDate(now);
      changed = true;
    }
    if (changed) await writeJson(this.file, seen);
  }
}

// --------------------------------------------------------------- listings

const rec = (v: unknown): Record<string, unknown> => (typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const str = (v: unknown): string => (typeof v === 'string' ? v : '');
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

const getJson = async (fetchFn: FetchLike, url: string): Promise<unknown> => {
  const res = await fetchFn(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
};

const joinPlaces = (places: readonly string[]): string => [...new Set(places.map((p) => p.trim()).filter(Boolean))].join(' · ');

const fromAshby = (board: string, data: unknown): Listing[] =>
  arr(rec(data).jobs)
    .map(rec)
    .filter((j) => j.isListed !== false && str(j.jobUrl))
    .map((j) => {
      const comp = rec(j.compensation);
      const secondary = arr(j.secondaryLocations).map((s) => (typeof s === 'string' ? s : str(rec(s).location)));
      const country = str(rec(rec(j.address).postalAddress).addressCountry);
      return {
        ats: 'ashby' as const,
        board,
        company: board,
        title: str(j.title).trim(),
        url: str(j.jobUrl),
        location: joinPlaces([str(j.location), ...secondary, country]),
        remote: typeof j.isRemote === 'boolean' ? j.isRemote : str(j.workplaceType) ? str(j.workplaceType).toLowerCase() === 'remote' : null,
        publishedAt: str(j.publishedAt) || null,
        compensation: str(comp.compensationTierSummary) || str(comp.scrapeableCompensationSalarySummary) || null,
        description: str(j.descriptionPlain) || (str(j.descriptionHtml) ? htmlToText(str(j.descriptionHtml)) : null),
      };
    });

const fromGreenhouse = (board: string, data: unknown): Listing[] =>
  arr(rec(data).jobs)
    .map(rec)
    .filter((j) => str(j.absolute_url))
    .map((j) => ({
      ats: 'greenhouse' as const,
      board,
      company: str(j.company_name).trim() || board,
      title: str(j.title).trim(),
      url: str(j.absolute_url),
      location: str(rec(j.location).name),
      remote: null,
      publishedAt: str(j.first_published) || str(j.updated_at) || null,
      compensation: null,
      description: str(j.content) ? htmlToText(str(j.content)) : null,
    }));

const fromLever = (board: string, data: unknown): Listing[] =>
  arr(data)
    .map(rec)
    .filter((j) => str(j.hostedUrl))
    .map((j) => {
      const cats = rec(j.categories);
      const workplace = str(j.workplaceType).toLowerCase();
      const salary = rec(j.salaryRange);
      const compensation =
        typeof salary.max === 'number' && str(salary.currency)
          ? `${str(salary.currency)} ${String(salary.min ?? '')}–${String(salary.max)} ${str(salary.interval)}`.trim()
          : null;
      return {
        ats: 'lever' as const,
        board,
        company: board,
        title: str(j.text).trim(),
        url: str(j.hostedUrl),
        location: joinPlaces([str(cats.location), ...arr(cats.allLocations).map(str), str(j.country)]),
        remote: workplace === 'remote' ? true : workplace === 'on-site' || workplace === 'hybrid' ? false : null,
        publishedAt: typeof j.createdAt === 'number' ? new Date(j.createdAt).toISOString() : null,
        compensation,
        description:
          [str(j.descriptionPlain), ...arr(j.lists).map((l) => `${str(rec(l).text)}\n${htmlToText(str(rec(l).content))}`), str(j.additionalPlain)].filter(Boolean).join('\n\n') || null,
      };
    });

/**
 * Every open posting on one board. Ashby and Lever include descriptions; Greenhouse only
 * with `content` (a much larger response, so discovery asks for it only where it's needed).
 */
export const listBoard = async (ref: BoardRef, fetchFn: FetchLike = fetch, content = false): Promise<Listing[]> => {
  const board = encodeURIComponent(ref.board);
  switch (ref.ats) {
    case 'ashby':
      return fromAshby(ref.board, await getJson(fetchFn, `https://api.ashbyhq.com/posting-api/job-board/${board}?includeCompensation=true`));
    case 'greenhouse':
      return fromGreenhouse(ref.board, await getJson(fetchFn, `https://boards-api.greenhouse.io/v1/boards/${board}/jobs${content ? '?content=true' : ''}`));
    case 'lever':
      return fromLever(ref.board, await getJson(fetchFn, `https://api.lever.co/v0/postings/${board}?mode=json`));
  }
};

// ---------------------------------------------------------------- filters

const escape = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Whole-word, case-insensitive; spaces and hyphens in a term are interchangeable. */
export const hasTerm = (text: string, term: string): boolean => {
  const body = term
    .trim()
    .split(/[\s-]+/)
    .map(escape)
    .join('[\\s-]+');
  return body ? new RegExp(`(^|[^\\p{L}\\p{N}])${body}($|[^\\p{L}\\p{N}])`, 'iu').test(text) : false;
};

export interface SearchPreferences {
  readonly titles: readonly string[];
  readonly exclude: readonly string[];
  readonly prefer: readonly string[];
  readonly skipCompanies: readonly string[];
  /** Places a job may be limited to: authorized countries, your regions, and "anywhere" words. */
  readonly places: readonly string[];
  readonly remoteOnly: boolean;
  readonly maxAgeDays: number;
  readonly salaryFloor: readonly { readonly currency: string; readonly amount: number; readonly period: string }[];
  /** You need a visa sponsor somewhere you're willing to work. */
  readonly needsSponsorship: boolean;
}

const ANYWHERE = ['global', 'anywhere', 'worldwide', 'world wide', 'work from anywhere'];

/** The profile's search preferences, or null when the profile has no `preferences.search`. */
export const searchPreferences = (profile: Profile): SearchPreferences | null => {
  const prefs = profile.preferences;
  const search = prefs?.search;
  if (!search) return null;
  const countries = (prefs.workAuthorization ?? []).filter((w) => w.authorized).map((w) => w.country);
  return {
    titles: search.titles,
    exclude: search.exclude,
    prefer: search.prefer,
    skipCompanies: search.skipCompanies,
    places: [...new Set([...countries, ...search.regions, ...ANYWHERE])],
    remoteOnly: prefs.remoteOnly ?? false,
    maxAgeDays: search.maxAgeDays,
    salaryFloor: prefs.salaryFloor ?? [],
    needsSponsorship: (prefs.workAuthorization ?? []).some((w) => w.needsSponsorship),
  };
};

const NOT_REMOTE = ['hybrid', 'on-site', 'onsite', 'in office', 'in-office'];

/** Where a posting can be done from, judged against your places. Unclear goes to "check", not out. */
export const judgeLocation = (l: Listing, prefs: SearchPreferences): { verdict: Verdict | 'no'; reason: string } => {
  const where = `${l.location} ${l.title}`;
  const remote = l.remote === true || hasTerm(where, 'remote');
  const named = prefs.places.find((p) => hasTerm(where, p));
  // What's left of the location once "remote" and punctuation are removed: a named place, or nothing.
  const rest = l.location.replace(/remote/gi, '').replace(/[^\p{L}]+/gu, ' ').trim();
  if (prefs.remoteOnly) {
    if (!remote && NOT_REMOTE.some((t) => hasTerm(where, t))) return { verdict: 'no', reason: `not remote: ${l.location}` };
    if (!remote) {
      if (named && l.remote === null) return { verdict: 'check', reason: `${l.location}; remote not stated` };
      return { verdict: 'no', reason: `on-site: ${l.location}` };
    }
    if (named) {
      // Only the ATS flag says remote, and the location names more than the place you matched
      // ("Noida, India · Bengaluru, India"): it may be an office job. Look before applying.
      const flagOnly = l.remote === true && !hasTerm(where, 'remote');
      const others = prefs.places.reduce((left, p) => left.replace(new RegExp(escape(p), 'gi'), ''), rest).replace(/[^\p{L}]+/gu, ' ').trim();
      if (flagOnly && others) return { verdict: 'check', reason: `marked remote, but the location lists ${l.location}` };
      return { verdict: 'eligible', reason: `remote, ${named}` };
    }
    if (!rest) return { verdict: 'check', reason: 'remote; region not stated' };
    // Remote, but only in places you didn't list (boards often post one copy per country).
    return { verdict: 'no', reason: `remote only in ${l.location}` };
  }
  if (named) return { verdict: 'eligible', reason: named };
  if (remote && !rest) return { verdict: 'check', reason: 'remote; region not stated' };
  return { verdict: 'no', reason: l.location };
};

const CURRENCY: Record<string, string> = { $: 'USD', '₹': 'INR', '€': 'EUR', '£': 'GBP' };
const MULTIPLIER: Record<string, number> = { k: 1e3, m: 1e6, l: 1e5, lakh: 1e5, lakhs: 1e5, lpa: 1e5, cr: 1e7, crore: 1e7 };

/** Top of a yearly pay range, e.g. "$150K – $250K" → USD 250000; null when unclear or not yearly. */
export const payCeiling = (compensation: string): { currency: string; amount: number } | null => {
  if (/hour|hourly|\/\s*hr|month|weekly|daily/i.test(compensation)) return null;
  const amounts = [...compensation.matchAll(/([$₹€£])\s?(\d+(?:[.,]\d+)?)\s?(k|m|lakhs?|lpa|l|cr|crore)?\b/gi)];
  const first = amounts[0];
  if (!first) {
    // Lever's salaryRange: "USD 120000–150000 per-year-salary"
    const lever = /^([A-Z]{3})\s+\d*–(\d+)/.exec(compensation);
    return lever ? { currency: lever[1]!, amount: Number(lever[2]) } : null;
  }
  const currency = CURRENCY[first[1]!]!;
  const values = amounts
    .filter((m) => CURRENCY[m[1]!] === currency)
    .map((m) => Number(m[2]!.replace(',', '.')) * (MULTIPLIER[(m[3] ?? '').toLowerCase()] ?? 1));
  return { currency, amount: Math.max(...values) };
};

/** Drop a posting only when its stated range tops out below your floor in the same currency. */
export const belowFloor = (compensation: string | null, prefs: SearchPreferences): string | null => {
  if (!compensation) return null;
  const ceiling = payCeiling(compensation);
  if (!ceiling) return null;
  const floor = prefs.salaryFloor.find((f) => f.period === 'year' && f.currency.toUpperCase() === ceiling.currency);
  return floor && ceiling.amount < floor.amount ? `pay tops out at ${compensation}` : null;
};

const US = ['United States', 'USA', 'US', 'U.S.', 'America', 'North America'];

/**
 * Deal-breakers stated in a posting's text rather than its location field ("must be based in
 * the US", "3 days a week in the office"). They mark a match for a look; they never drop it,
 * since a regex can misread a sentence.
 */
export const postingFlags = (description: string, prefs: SearchPreferences): string[] => {
  const flags: string[] = [];
  const allowsUs = prefs.places.some((p) => US.some((u) => p.toLowerCase() === u.toLowerCase()));
  if (prefs.remoteOnly) {
    const office = /\b(\d|one|two|three|four|five)\s+days?\s+(a|per|each)\s+week\s+(in|at|from)\s+(the|our)?\s*office\b|\bhybrid\b[^.\n]{0,60}\b(\d|one|two|three|four)\s+days?\b|\b(in[- ]office|on[- ]?site)\s+(\d|one|two|three|four|five)\s+days?\b/i.exec(description);
    if (office) flags.push(`office days: "${office[0].trim()}"`);
  }
  const based = /\b(?:must|need to|required to|should|will need to)\s+(?:be\s+)?(?:located|based|reside|residing|living|live)\s+(?:in|within)\s+(?:the\s+)?([A-Z][\w.]*(?:[ ,]+[A-Z][\w.]*){0,3})/.exec(description);
  // "the United States. Hybrid…": a place ends at the sentence.
  const place = based?.[1]?.split(/\.\s/)[0]?.replace(/[.,]+$/, '');
  if (place && !prefs.places.some((p) => hasTerm(place, p))) flags.push(`must be based in ${place}`);
  if (!allowsUs && /\b(U\.?S\.?|United States)\s+(citizens?|citizenship|persons?)\b|\bcitizenship\s+(is\s+)?required\b/i.test(description)) flags.push('US citizenship required');
  if (/\b(security clearance|clearance required|TS\/SCI|active clearance)\b/i.test(description)) flags.push('security clearance');
  if (prefs.needsSponsorship && /\b(no|not|unable to|cannot|can't|won't|will not)\s+(provide\s+|offer\s+|support\s+)?(visa\s+)?sponsor/i.test(description)) flags.push('no visa sponsorship');
  return flags;
};

// ---------------------------------------------------------------- discover

export interface DiscoverOptions {
  readonly boards: readonly BoardRef[];
  readonly prefs: SearchPreferences;
  readonly tracker: Tracker;
  readonly queue: Queue;
  readonly seen: Record<string, string>;
  /** With a profile, matches are ranked by how much of each posting's keywords it covers. */
  readonly profile?: Profile;
  readonly fetch?: FetchLike;
  readonly now?: Date;
  /** Boards fetched at once. */
  readonly concurrency?: number;
}

const pool = async <T, R>(items: readonly T[], size: number, fn: (item: T) => Promise<R>): Promise<R[]> => {
  const results: R[] = new Array<R>(items.length);
  let next = 0;
  const worker = async (): Promise<void> => {
    while (next < items.length) {
      const i = next++;
      results[i] = await fn(items[i]!);
    }
  };
  await Promise.all(Array.from({ length: Math.min(size, items.length) }, worker));
  return results;
};

export const discover = async (options: DiscoverOptions): Promise<DiscoverResult> => {
  const { prefs } = options;
  const now = options.now ?? new Date();
  const errors: { board: string; message: string }[] = [];
  const fetchFn = options.fetch ?? fetch;
  const lists = await pool(options.boards, options.concurrency ?? 6, async (ref) => {
    try {
      return await listBoard(ref, fetchFn);
    } catch (error) {
      errors.push({ board: boardKey(ref), message: error instanceof Error ? error.message : String(error) });
      return [];
    }
  });
  const listings = lists.flat();
  const dropped: DropCounts = { company: 0, title: 0, location: 0, age: 0, pay: 0, tracked: 0 };
  const queued = await options.queue.list();
  const tracked = await options.tracker.list();
  const oldest = now.getTime() - prefs.maxAgeDays * 86_400_000;
  const kept: { listing: Listing; verdict: Verdict; reasons: string[]; preferred: string[] }[] = [];
  const urls = new Set<string>();
  // One Set lookup per listing instead of a scan of the tracker and queue for each.
  const known = new Set([...tracked.map((a) => normalizeJobUrl(a.url)), ...queued.map((q) => normalizeJobUrl(q.url))]);
  for (const l of listings) {
    if (urls.has(l.url)) continue;
    urls.add(l.url);
    if (prefs.skipCompanies.some((c) => c.toLowerCase() === l.board.toLowerCase() || hasTerm(l.company, c))) {
      dropped.company += 1;
      continue;
    }
    if (!prefs.titles.some((t) => hasTerm(l.title, t)) || prefs.exclude.some((t) => hasTerm(l.title, t))) {
      dropped.title += 1;
      continue;
    }
    if (l.publishedAt && Date.parse(l.publishedAt) < oldest) {
      dropped.age += 1;
      continue;
    }
    const place = judgeLocation(l, prefs);
    if (place.verdict === 'no') {
      dropped.location += 1;
      continue;
    }
    const pay = belowFloor(l.compensation, prefs);
    if (pay) {
      dropped.pay += 1;
      continue;
    }
    if (known.has(normalizeJobUrl(l.url))) {
      dropped.tracked += 1;
      continue;
    }
    const preferred = prefs.prefer.filter((t) => hasTerm(l.title, t));
    kept.push({ listing: l, verdict: place.verdict, reasons: [place.reason, ...(preferred.length ? [`title mentions ${preferred.join(', ')}`] : []), ...(l.compensation ? [l.compensation] : [])], preferred });
  }

  // Greenhouse lists omit descriptions: fetch them only for boards that still have matches.
  const descriptions = new Map<string, string>();
  if (options.profile) {
    const needed = [...new Map(kept.filter((k) => k.listing.ats === 'greenhouse' && !k.listing.description).map((k) => [k.listing.board, { ats: 'greenhouse' as const, board: k.listing.board }])).values()];
    await pool(needed, options.concurrency ?? 6, async (ref) => {
      try {
        for (const l of await listBoard(ref, fetchFn, true)) if (l.description) descriptions.set(l.url, l.description);
      } catch {
        // A ranking without this board's descriptions is still a ranking.
      }
    });
  }
  const mine = options.profile ? profileText(options.profile) : '';

  const matches: Match[] = kept.map(({ listing, verdict, reasons, preferred }) => {
    const description = listing.description ?? descriptions.get(listing.url) ?? null;
    let fit: number | null = null;
    let gaps: string[] = [];
    let keywords = 0;
    let finalVerdict = verdict;
    const why = [...reasons];
    if (description) {
      const flags = postingFlags(description, prefs);
      if (flags.length) {
        finalVerdict = 'check';
        why.push(...flags);
      }
      if (options.profile) {
        const coverage = keywordCoverage(`${listing.title}\n${description}`, mine, options.profile);
        fit = Math.round(coverage.fit * 100);
        gaps = coverage.gaps.slice(0, 4);
        keywords = coverage.covered.length + coverage.addable.length + coverage.gaps.length;
      }
    }
    return {
      listing,
      verdict: finalVerdict,
      reasons: why,
      score: (finalVerdict === 'eligible' ? 10 : 0) + preferred.length,
      preferred,
      isNew: !options.seen[listing.url],
      fit,
      gaps,
      keywords,
    };
  });
  const time = (m: Match): number => Date.parse(m.listing.publishedAt ?? '') || 0;
  matches.sort((a, b) => b.score - a.score || (b.fit ?? -1) - (a.fit ?? -1) || time(b) - time(a));
  return { matches, boards: options.boards.length, listings: listings.length, dropped, errors };
};

// ---------------------------------------------------------------- sources

const ATS_LINK = /(?:https?:\/\/)?(?:jobs\.ashbyhq\.com\/[\w.-]+|(?:job-boards|boards)(?:\.eu)?\.greenhouse\.io\/[\w./?=-]+|jobs\.lever\.co\/[\w.-]+)/gi;

/** Boards linked from a page of text (HTML entities and escaped slashes allowed). */
export const boardsInText = (text: string): BoardRef[] => {
  const plain = text.replace(/&#x2F;|&#47;/gi, '/').replace(/&amp;/g, '&');
  const found = new Map<string, BoardRef>();
  for (const m of plain.matchAll(ATS_LINK)) {
    const ref = parseBoard(m[0]);
    if (ref) found.set(boardKey(ref), ref);
  }
  return [...found.values()];
};

/**
 * Company boards linked from Hacker News "Who is hiring?" threads (free Algolia API).
 * Most posters are US companies; discovery's location filter keeps only what you can apply to.
 */
export const hnBoards = async (months = 1, fetchFn: FetchLike = fetch): Promise<{ thread: string; title: string; boards: BoardRef[] }[]> => {
  const search = rec(await getJson(fetchFn, 'https://hn.algolia.com/api/v1/search_by_date?tags=story,author_whoishiring&hitsPerPage=12'));
  const threads = arr(search.hits)
    .map(rec)
    .filter((h) => /^ask hn: who is hiring\?/i.test(str(h.title)))
    .slice(0, Math.max(1, months));
  const out: { thread: string; title: string; boards: BoardRef[] }[] = [];
  for (const t of threads) {
    const id = str(t.objectID);
    const item = rec(await getJson(fetchFn, `https://hn.algolia.com/api/v1/items/${encodeURIComponent(id)}`));
    const text = arr(item.children)
      .map((c) => str(rec(c).text))
      .join('\n');
    out.push({ thread: id, title: str(t.title), boards: boardsInText(text) });
  }
  return out;
};

/**
 * Company boards found through freehire.me, an open-source job aggregator with a free public
 * API. Its postings come from many ATSs; only Ashby, Greenhouse and Lever boards are kept,
 * since those are the ones discovery and job_fetch read directly.
 */
export const freehireBoards = async (
  query: string,
  options: { readonly remote?: boolean; readonly pages?: number; readonly maxAgeDays?: number } = {},
  fetchFn: FetchLike = fetch,
): Promise<{ readonly postings: number; readonly boards: BoardRef[] }> => {
  const found = new Map<string, BoardRef>();
  let postings = 0;
  for (let page = 0; page < Math.max(1, options.pages ?? 3); page += 1) {
    const params = new URLSearchParams({ q: query, limit: '100', offset: String(page * 100), semantic_ratio: '0', include_description: 'false' });
    if (options.remote) params.set('work_mode', 'remote');
    if (options.maxAgeDays) params.set('posted_within_days', String(options.maxAgeDays));
    const jobs = arr(rec(await getJson(fetchFn, `https://freehire.me/api/v1/agent/jobs/search?${params}`)).data);
    postings += jobs.length;
    for (const ref of boardsInText(jobs.map((j) => str(rec(j).url)).join('\n'))) found.set(boardKey(ref), ref);
    if (jobs.length < 100) break;
  }
  return { postings, boards: [...found.values()] };
};
