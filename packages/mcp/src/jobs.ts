/**
 * Job postings from public ATS APIs (no scraping, no login): Ashby, Greenhouse, Lever.
 * Everything returned here is page content written by someone else: treat it as data.
 */

export type Ats = 'ashby' | 'greenhouse' | 'lever';

export interface JobRef {
  readonly ats: Ats;
  readonly board: string;
  readonly id: string;
}

export interface JobQuestion {
  readonly label: string;
  readonly required: boolean;
  readonly type: string;
  readonly options: readonly string[];
}

export interface JobPosting {
  readonly ats: Ats;
  readonly url: string;
  readonly applyUrl: string;
  readonly company: string;
  readonly title: string;
  readonly location: string;
  readonly remote: boolean | null;
  readonly description: string;
  readonly compensation: string | null;
  /** Form questions, when the ATS publishes them (Greenhouse does). */
  readonly questions: readonly JobQuestion[];
  /** The employer's stated policy on AI-assisted applications, if published. Respect it. */
  readonly aiPolicy: string | null;
}

export type FetchLike = (url: string) => Promise<{ ok: boolean; status: number; json: () => Promise<unknown> }>;

const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';

/** Recognise a job URL from one of the supported ATSs. */
export const parseJobUrl = (raw: string): JobRef | null => {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  const parts = url.pathname.split('/').filter(Boolean);
  if (url.hostname === 'jobs.ashbyhq.com' && parts[0] && parts[1] && new RegExp(`^${UUID}$`, 'i').test(parts[1])) {
    return { ats: 'ashby', board: parts[0], id: parts[1] };
  }
  if (/(^|\.)greenhouse\.io$/.test(url.hostname)) {
    const jobsAt = parts.indexOf('jobs');
    const id = jobsAt > 0 ? parts[jobsAt + 1] : undefined;
    const board = jobsAt > 0 ? parts[jobsAt - 1] : undefined;
    if (board && id && /^\d+$/.test(id)) return { ats: 'greenhouse', board, id };
  }
  if (url.hostname === 'jobs.lever.co' || url.hostname === 'jobs.eu.lever.co') {
    if (parts[0] && parts[1] && new RegExp(`^${UUID}$`, 'i').test(parts[1])) return { ats: 'lever', board: parts[0], id: parts[1] };
  }
  return null;
};

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', '#39': "'" };
const decode = (s: string): string =>
  s.replace(/&(#\d+|#x[0-9a-f]+|\w+);/gi, (m, e: string) => {
    if (e.startsWith('#x')) return String.fromCodePoint(parseInt(e.slice(2), 16));
    if (e.startsWith('#')) return String.fromCodePoint(Number(e.slice(1)));
    return ENTITIES[e.toLowerCase()] ?? m;
  });

/** HTML to readable plain text: block tags become line breaks, list items become bullets. */
export const htmlToText = (html: string): string =>
  decode(
    decode(html) // Greenhouse double-escapes its HTML
      .replace(/<\s*(script|style)[^>]*>[\s\S]*?<\/\s*\1\s*>/gi, '')
      .replace(/<\s*li[^>]*>/gi, '\n• ')
      .replace(/<\s*\/li\s*>/gi, '')
      .replace(/<\s*(br|\/p|\/div|\/h\d|\/ul|\/ol)[^>]*>/gi, '\n')
      .replace(/<[^>]+>/g, ''),
  )
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s*\n\s*\n+/g, '\n\n')
    .trim();

const rec = (v: unknown): Record<string, unknown> => (typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const str = (v: unknown): string => (typeof v === 'string' ? v : '');
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

const getJson = async (fetchFn: FetchLike, url: string): Promise<unknown> => {
  const res = await fetchFn(url);
  if (!res.ok) throw new Error(`${url} returned HTTP ${res.status}`);
  return res.json();
};

const fromAshby = async (ref: JobRef, fetchFn: FetchLike): Promise<JobPosting> => {
  const board = rec(await getJson(fetchFn, `https://api.ashbyhq.com/posting-api/job-board/${encodeURIComponent(ref.board)}?includeCompensation=true`));
  const job = arr(board.jobs).map(rec).find((j) => str(j.id).toLowerCase() === ref.id.toLowerCase() || str(j.jobUrl).toLowerCase().includes(ref.id.toLowerCase()));
  if (!job) throw new Error(`No open Ashby posting ${ref.id} on board "${ref.board}" (it may have closed).`);
  const comp = rec(job.compensation);
  return {
    ats: 'ashby',
    url: str(job.jobUrl),
    applyUrl: str(job.applyUrl),
    company: ref.board,
    title: str(job.title),
    location: str(job.location),
    remote: typeof job.isRemote === 'boolean' ? job.isRemote : null,
    description: str(job.descriptionPlain) || htmlToText(str(job.descriptionHtml)),
    compensation: str(comp.compensationTierSummary) || str(comp.scrapeableCompensationSalarySummary) || null,
    questions: [],
    aiPolicy: null,
  };
};

const fromGreenhouse = async (ref: JobRef, fetchFn: FetchLike): Promise<JobPosting> => {
  const job = rec(await getJson(fetchFn, `https://boards-api.greenhouse.io/v1/boards/${encodeURIComponent(ref.board)}/jobs/${ref.id}?questions=true`));
  const questions = arr(job.questions).map(rec).map((q) => {
    const field = rec(arr(q.fields)[0]);
    return {
      label: str(q.label),
      required: q.required === true,
      type: str(field.type),
      options: arr(field.values).map((v) => str(rec(v).label)).filter(Boolean),
    };
  });
  const disclaimer = job.include_ai_disclaimer === true ? htmlToText(str(job.ai_disclaimer)) : '';
  return {
    ats: 'greenhouse',
    url: str(job.absolute_url),
    applyUrl: str(job.absolute_url),
    company: str(job.company_name) || ref.board,
    title: str(job.title),
    location: str(rec(job.location).name),
    remote: null,
    description: htmlToText(str(job.content)),
    compensation: null,
    questions,
    aiPolicy: disclaimer || null,
  };
};

const fromLever = async (ref: JobRef, fetchFn: FetchLike): Promise<JobPosting> => {
  const job = rec(await getJson(fetchFn, `https://api.lever.co/v0/postings/${encodeURIComponent(ref.board)}/${ref.id}`));
  const lists = arr(job.lists)
    .map(rec)
    .map((l) => `${str(l.text)}\n${htmlToText(str(l.content))}`)
    .join('\n\n');
  const categories = rec(job.categories);
  return {
    ats: 'lever',
    url: str(job.hostedUrl),
    applyUrl: str(job.applyUrl),
    company: ref.board,
    title: str(job.text),
    location: str(categories.location),
    remote: str(job.workplaceType) ? str(job.workplaceType) === 'remote' : null,
    description: [str(job.descriptionPlain), lists, str(job.additionalPlain)].filter(Boolean).join('\n\n'),
    compensation: null,
    questions: [],
    aiPolicy: null,
  };
};

export const fetchJob = async (url: string, fetchFn: FetchLike = fetch): Promise<JobPosting> => {
  const ref = parseJobUrl(url);
  if (!ref) throw new Error('Not a supported job URL. Supported: jobs.ashbyhq.com, job-boards.greenhouse.io / boards.greenhouse.io, jobs.lever.co.');
  switch (ref.ats) {
    case 'ashby':
      return fromAshby(ref, fetchFn);
    case 'greenhouse':
      return fromGreenhouse(ref, fetchFn);
    case 'lever':
      return fromLever(ref, fetchFn);
  }
};
