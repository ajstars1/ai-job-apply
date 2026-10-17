import { mkdtemp, readFile } from 'node:fs/promises';
import { parseProfile } from 'ai-job-apply-core';
import os from 'node:os';
import path from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  belowFloor,
  Boards,
  boardsInText,
  discover,
  hasTerm,
  hnBoards,
  judgeLocation,
  listBoard,
  parseBoard,
  payCeiling,
  postingFlags,
  Seen,
  type Listing,
  type SearchPreferences,
} from '../discover.js';
import type { FetchLike } from '../jobs.js';
import { Queue } from '../queue.js';
import { Tracker } from '../tracker.js';

const fakeFetch = (routes: Record<string, unknown>): FetchLike & { calls: string[] } => {
  const calls: string[] = [];
  const fn = async (url: string) => {
    calls.push(url);
    const hit = Object.entries(routes).find(([prefix]) => url.startsWith(prefix));
    return { ok: Boolean(hit), status: hit ? 200 : 404, json: async () => hit?.[1] };
  };
  return Object.assign(fn, { calls });
};

const PREFS: SearchPreferences = {
  titles: ['engineer'],
  exclude: ['manager', 'intern'],
  prefer: ['AI', 'agent'],
  skipCompanies: ['beta corp'],
  places: ['Portugal', 'EMEA', 'global', 'anywhere', 'worldwide'],
  remoteOnly: true,
  maxAgeDays: 60,
  salaryFloor: [{ currency: 'EUR', amount: 90_000, period: 'year' }],
  needsSponsorship: false,
};

const listing = (over: Partial<Listing>): Listing => ({
  ats: 'ashby',
  board: 'acme',
  company: 'acme',
  title: 'AI Engineer',
  url: 'https://jobs.ashbyhq.com/acme/1',
  location: 'Remote',
  remote: true,
  publishedAt: '2026-10-01T00:00:00Z',
  compensation: null,
  description: null,
  ...over,
});

describe('parseBoard', () => {
  it('should read short forms and board or job URLs from all three ATSs', () => {
    expect(parseBoard('ashby:acme')).toEqual({ ats: 'ashby', board: 'acme' });
    expect(parseBoard('https://jobs.ashbyhq.com/acme/5ca9dc53-e801-4891-81ad-6f7b863fed1b/application')).toEqual({ ats: 'ashby', board: 'acme' });
    expect(parseBoard('job-boards.greenhouse.io/beta/jobs/123')).toEqual({ ats: 'greenhouse', board: 'beta' });
    expect(parseBoard('https://boards.greenhouse.io/embed/job_board?for=gamma')).toEqual({ ats: 'greenhouse', board: 'gamma' });
    expect(parseBoard('https://jobs.lever.co/delta/abc')).toEqual({ ats: 'lever', board: 'delta' });
  });

  it('should reject other sites and look-alike hosts', () => {
    for (const s of ['https://linkedin.com/jobs/1', 'https://jobs.ashbyhq.com.evil.example/acme', 'workday:acme', 'https://jobs.ashbyhq.com/']) {
      expect(parseBoard(s), s).toBeNull();
    }
  });
});

describe('hasTerm', () => {
  it('should match whole words only, case-insensitively, with spaces and hyphens interchangeable', () => {
    expect(hasTerm('Senior AI Engineer', 'ai')).toBe(true);
    expect(hasTerm('Email Marketing Lead', 'ai')).toBe(false);
    expect(hasTerm('Engineering Manager', 'engineer')).toBe(false);
    expect(hasTerm('Full-Stack Engineer', 'full stack')).toBe(true);
    expect(hasTerm('Remote - Portugal', 'portugal')).toBe(true);
  });
});

describe('judgeLocation', () => {
  it('should accept remote jobs limited to a place you can work from', () => {
    expect(judgeLocation(listing({ location: 'Remote - Portugal' }), PREFS).verdict).toBe('eligible');
    expect(judgeLocation(listing({ location: 'Remote (Worldwide)' }), PREFS).verdict).toBe('eligible');
    expect(judgeLocation(listing({ location: 'Remote · EMEA' }), PREFS).verdict).toBe('eligible');
  });

  it('should not trust a bare remote flag when the location lists offices', () => {
    expect(judgeLocation(listing({ location: 'Lisbon, Portugal · Porto, Portugal', remote: true }), PREFS).verdict).toBe('check');
    expect(judgeLocation(listing({ location: 'Portugal', remote: true }), PREFS).verdict).toBe('eligible');
    expect(judgeLocation(listing({ location: 'Remote - Portugal · Portugal', remote: true }), PREFS).verdict).toBe('eligible');
  });

  it('should send unclear cases to check instead of dropping them', () => {
    expect(judgeLocation(listing({ location: 'Remote' }), PREFS)).toEqual({ verdict: 'check', reason: 'remote; region not stated' });
    expect(judgeLocation(listing({ location: 'Portugal', remote: null }), PREFS).verdict).toBe('check');
  });

  it('should drop on-site, hybrid and remote-elsewhere jobs', () => {
    expect(judgeLocation(listing({ location: 'Lisbon', remote: false }), PREFS).verdict).toBe('no');
    expect(judgeLocation(listing({ location: 'Portugal (Hybrid)', remote: null }), PREFS).verdict).toBe('no');
    expect(judgeLocation(listing({ location: 'Remote - United States' }), PREFS)).toEqual({ verdict: 'no', reason: 'remote only in Remote - United States' });
    // One copy per country: a generic "remote" description doesn't rescue the other countries' copies.
    expect(judgeLocation(listing({ location: 'Sydney, Australia', remote: true }), PREFS).verdict).toBe('no');
  });

  it('should only need a named place when remote is not required', () => {
    const anyWorkplace = { ...PREFS, remoteOnly: false };
    expect(judgeLocation(listing({ location: 'Portugal', remote: false }), anyWorkplace).verdict).toBe('eligible');
    expect(judgeLocation(listing({ location: 'Berlin', remote: false }), anyWorkplace).verdict).toBe('no');
  });
});

describe('pay', () => {
  it('should read the top of a yearly range in common formats', () => {
    expect(payCeiling('$150K – $250K • Offers Bonus')).toEqual({ currency: 'USD', amount: 250_000 });
    expect(payCeiling('₹40L – ₹1Cr • 0.06% – 0.25%')).toEqual({ currency: 'INR', amount: 10_000_000 });
    expect(payCeiling('€70K – €85K')).toEqual({ currency: 'EUR', amount: 85_000 });
    expect(payCeiling('USD 120000–150000 per-year-salary')).toEqual({ currency: 'USD', amount: 150_000 });
    expect(payCeiling('$40 – $60 per hour')).toBeNull();
    expect(payCeiling('Competitive')).toBeNull();
  });

  it('should drop only ranges that top out under the floor in the same currency', () => {
    expect(belowFloor('€70K – €85K', PREFS)).toBe('pay tops out at €70K – €85K');
    expect(belowFloor('€80K – €95K', PREFS)).toBeNull();
    expect(belowFloor('$50K – $60K', PREFS)).toBeNull(); // no USD floor: can't judge
    expect(belowFloor(null, PREFS)).toBeNull();
  });
});

describe('listBoard', () => {
  it('should normalise Ashby, Greenhouse and Lever listings', async () => {
    const f = fakeFetch({
      'https://api.ashbyhq.com/posting-api/job-board/acme': {
        jobs: [
          { title: 'AI Engineer', jobUrl: 'https://jobs.ashbyhq.com/acme/1', location: 'Remote - Portugal', secondaryLocations: [{ location: 'Spain' }], isRemote: true, publishedAt: '2026-10-01T00:00:00Z', compensation: { compensationTierSummary: '€80K – €95K' }, descriptionPlain: 'Build agents.' },
          { title: 'Hidden', jobUrl: 'https://jobs.ashbyhq.com/acme/2', isListed: false },
        ],
      },
      'https://boards-api.greenhouse.io/v1/boards/beta/jobs': {
        jobs: [{ title: 'Backend Engineer ', absolute_url: 'https://job-boards.greenhouse.io/beta/jobs/9', location: { name: 'Remote, EMEA' }, company_name: 'Beta Inc', first_published: '2026-09-20T10:00:00-04:00' }],
      },
      'https://api.lever.co/v0/postings/delta': [
        { text: 'Agent Engineer', hostedUrl: 'https://jobs.lever.co/delta/x', categories: { location: 'Remote - Portugal', allLocations: ['Remote - Portugal'] }, country: 'PT', workplaceType: 'remote', createdAt: 1_790_000_000_000 },
      ],
    });
    const [ashby, greenhouse, lever] = await Promise.all([
      listBoard({ ats: 'ashby', board: 'acme' }, f),
      listBoard({ ats: 'greenhouse', board: 'beta' }, f),
      listBoard({ ats: 'lever', board: 'delta' }, f),
    ]);
    expect(ashby).toEqual([
      { ats: 'ashby', board: 'acme', company: 'acme', title: 'AI Engineer', url: 'https://jobs.ashbyhq.com/acme/1', location: 'Remote - Portugal · Spain', remote: true, publishedAt: '2026-10-01T00:00:00Z', compensation: '€80K – €95K', description: 'Build agents.' },
    ]);
    expect(greenhouse[0]).toMatchObject({ company: 'Beta Inc', title: 'Backend Engineer', location: 'Remote, EMEA', remote: null });
    expect(lever[0]).toMatchObject({ title: 'Agent Engineer', location: 'Remote - Portugal · PT', remote: true, publishedAt: new Date(1_790_000_000_000).toISOString() });
  });
});

describe('discover', () => {
  let dir: string;
  let tracker: Tracker;
  let queue: Queue;

  beforeEach(async () => {
    dir = await mkdtemp(path.join(os.tmpdir(), 'ai-job-apply-discover-'));
    tracker = Tracker.in(dir);
    queue = Queue.in(dir);
  });

  const board = (jobs: unknown[]): FetchLike => fakeFetch({ 'https://api.ashbyhq.com/posting-api/job-board/acme': { jobs } });
  const job = (n: number, over: Record<string, unknown> = {}): Record<string, unknown> => ({
    title: 'Software Engineer',
    jobUrl: `https://jobs.ashbyhq.com/acme/${n}`,
    location: 'Remote - Portugal',
    isRemote: true,
    publishedAt: '2026-10-01T00:00:00Z',
    ...over,
  });

  it('should keep fitting jobs, rank preferred titles first, and count what it dropped', async () => {
    const result = await discover({
      boards: [{ ats: 'ashby', board: 'acme' }],
      prefs: PREFS,
      tracker,
      queue,
      seen: {},
      now: new Date('2026-10-07T00:00:00Z'),
      fetch: board([
        job(1),
        job(2, { title: 'AI Agent Engineer' }),
        job(3, { title: 'Engineering Manager' }),
        job(4, { location: 'Remote - United States' }),
        job(5, { publishedAt: '2026-01-01T00:00:00Z' }),
        job(6, { compensation: { compensationTierSummary: '€50K – €60K' } }),
        job(7, { location: 'Remote' }),
      ]),
    });
    expect(result.matches.map((m) => [m.listing.url.slice(-1), m.verdict])).toEqual([
      ['2', 'eligible'],
      ['1', 'eligible'],
      ['7', 'check'],
    ]);
    expect(result.matches[0]!.reasons).toContain('title mentions AI, agent');
    expect(result.matches[0]!.preferred).toEqual(['AI', 'agent']);
    expect(result.matches[1]!.preferred).toEqual([]);
    expect(result.dropped).toEqual({ company: 0, title: 1, location: 1, age: 1, pay: 1, tracked: 0 });
  });

  it('should rank equally eligible jobs by how much of their posting the profile covers', async () => {
    const loaded = parseProfile(await readFile(new URL('../../../../examples/alex-rivera/profile.yaml', import.meta.url), 'utf8'));
    if (!loaded.ok) throw new Error(loaded.errors.join('\n'));
    const result = await discover({
      boards: [{ ats: 'ashby', board: 'acme' }],
      prefs: PREFS,
      tracker,
      queue,
      seen: {},
      profile: loaded.profile,
      now: new Date('2026-10-07T00:00:00Z'),
      fetch: board([
        job(1, { descriptionPlain: 'Kotlin, Kubernetes, Terraform and Golang.' }),
        job(2, { descriptionPlain: 'TypeScript, Python, RAG and evals. Some Kubernetes.' }),
        job(3, { descriptionPlain: 'Python. You must be located in the United States.' }),
      ]),
    });
    expect(result.matches.map((m) => [m.listing.url.slice(-1), m.verdict, m.fit])).toEqual([
      ['2', 'eligible', expect.any(Number)],
      ['1', 'eligible', 0],
      ['3', 'check', 100],
    ]);
    expect(result.matches[0]!.fit).toBeGreaterThan(50);
    expect(result.matches[0]!.gaps).toEqual(['Kubernetes']);
    expect(result.matches[2]!.reasons).toContain('must be based in United States');
  });

  it('should skip jobs already tracked or queued, flag ones seen before, and report failing boards', async () => {
    await tracker.record({ company: 'acme', role: 'SE', url: 'https://jobs.ashbyhq.com/acme/1/application', status: 'applied' });
    await queue.add(['https://jobs.ashbyhq.com/acme/2'], tracker);
    const seen = Seen.in(dir);
    await seen.mark(['https://jobs.ashbyhq.com/acme/3']);
    const result = await discover({
      boards: [{ ats: 'ashby', board: 'acme' }, { ats: 'lever', board: 'gone' }],
      prefs: PREFS,
      tracker,
      queue,
      seen: await seen.load(),
      now: new Date('2026-10-07T00:00:00Z'),
      fetch: board([job(1), job(2), job(3), job(4)]),
    });
    expect(result.matches.map((m) => [m.listing.url.slice(-1), m.isNew])).toEqual([
      ['3', false],
      ['4', true],
    ]);
    expect(result.dropped.tracked).toBe(2);
    expect(result.errors).toEqual([{ board: 'lever:gone', message: 'HTTP 404' }]);
  });
});

describe('skipCompanies', () => {
  it('should drop every posting from a skipped company, by board slug or company name', async () => {
    const dir = await mkdtemp(path.join(os.tmpdir(), 'ai-job-apply-skip-'));
    const f = fakeFetch({
      'https://boards-api.greenhouse.io/v1/boards/beta/jobs': { jobs: [{ title: 'AI Engineer', absolute_url: 'https://job-boards.greenhouse.io/beta/jobs/1', location: { name: 'Remote, EMEA' }, company_name: 'Beta Corp' }] },
      'https://api.ashbyhq.com/posting-api/job-board/gamma': { jobs: [{ title: 'AI Engineer', jobUrl: 'https://jobs.ashbyhq.com/gamma/1', location: 'Remote - Portugal', isRemote: true }] },
    });
    const result = await discover({
      boards: [{ ats: 'greenhouse', board: 'beta' }, { ats: 'ashby', board: 'gamma' }],
      prefs: { ...PREFS, skipCompanies: ['beta corp', 'GAMMA'] },
      tracker: Tracker.in(dir),
      queue: Queue.in(dir),
      seen: {},
      fetch: f,
    });
    expect(result.matches).toEqual([]);
    expect(result.dropped.company).toBe(2);
  });
});

describe('Boards', () => {
  it('should watch each board once and remove it again', async () => {
    const boards = Boards.in(await mkdtemp(path.join(os.tmpdir(), 'ai-job-apply-boards-')));
    expect(await boards.add([{ ats: 'ashby', board: 'Acme' }, { ats: 'ashby', board: 'acme' }], 'manual')).toHaveLength(1);
    expect(await boards.add([{ ats: 'ashby', board: 'ACME' }], 'hn:1')).toHaveLength(0);
    expect(await boards.remove({ ats: 'ashby', board: 'acme' })).toBe(true);
    expect(await boards.list()).toEqual([]);
  });
});

describe('board sources', () => {
  it('should find ATS boards in HN comment HTML', () => {
    const html = 'Apply: <a href="https:&#x2F;&#x2F;jobs.ashbyhq.com&#x2F;acme">here</a> or https://job-boards.greenhouse.io/beta/jobs/1 and jobs.lever.co/delta. Not https://example.com/jobs';
    expect(boardsInText(html)).toEqual([
      { ats: 'ashby', board: 'acme' },
      { ats: 'greenhouse', board: 'beta' },
      { ats: 'lever', board: 'delta' },
    ]);
  });

  it('should read the latest Who is hiring threads, not Who wants to be hired', async () => {
    const f = fakeFetch({
      'https://hn.algolia.com/api/v1/search_by_date': {
        hits: [
          { objectID: '2', title: 'Ask HN: Who wants to be hired? (October 2026)' },
          { objectID: '1', title: 'Ask HN: Who is hiring? (October 2026)' },
          { objectID: '0', title: 'Ask HN: Who is hiring? (September 2026)' },
        ],
      },
      'https://hn.algolia.com/api/v1/items/1': { children: [{ text: 'jobs.ashbyhq.com/acme' }, { text: null }] },
    });
    expect(await hnBoards(1, f)).toEqual([{ thread: '1', title: 'Ask HN: Who is hiring? (October 2026)', boards: [{ ats: 'ashby', board: 'acme' }] }]);
    expect(f.calls.some((c) => c.endsWith('/items/2'))).toBe(false);
  });
});

describe('postingFlags', () => {
  it('should surface deal-breakers written in the description', () => {
    const text = 'Remote-friendly, but you must be located in the United States. Hybrid: 3 days a week in the office. US citizens only. Active security clearance.';
    expect(postingFlags(text, PREFS)).toEqual([
      'office days: "Hybrid: 3 days"',
      'must be based in United States',
      'US citizenship required',
      'security clearance',
    ]);
    expect(postingFlags('Fully remote across EMEA.', PREFS)).toEqual([]);
  });
});
