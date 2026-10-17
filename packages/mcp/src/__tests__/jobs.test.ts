import { describe, expect, it } from 'vitest';
import { fetchJob, htmlToText, parseJobUrl, type FetchLike } from '../jobs.js';

const ASHBY_ID = '75ed42df-9999-4cf1-a610-45133fe4df0e';
const LEVER_ID = '0e6b7355-330a-4d10-b8d5-c235bd555622';

/** Serves canned API responses keyed by URL prefix; records what was requested. */
const fakeFetch = (routes: Record<string, unknown>): FetchLike & { calls: string[] } => {
  const calls: string[] = [];
  const fn = async (url: string) => {
    calls.push(url);
    const hit = Object.entries(routes).find(([prefix]) => url.startsWith(prefix));
    return { ok: Boolean(hit), status: hit ? 200 : 404, json: async () => hit?.[1] };
  };
  return Object.assign(fn, { calls });
};

describe('parseJobUrl', () => {
  it('should recognise Ashby, Greenhouse and Lever URLs', () => {
    expect(parseJobUrl(`https://jobs.ashbyhq.com/northwind/${ASHBY_ID}/application`)).toEqual({ ats: 'ashby', board: 'northwind', id: ASHBY_ID });
    expect(parseJobUrl('https://job-boards.greenhouse.io/stackblitz/jobs/4005254009')).toEqual({ ats: 'greenhouse', board: 'stackblitz', id: '4005254009' });
    expect(parseJobUrl('https://boards.greenhouse.io/acme/jobs/123?gh_src=x')).toEqual({ ats: 'greenhouse', board: 'acme', id: '123' });
    expect(parseJobUrl(`https://jobs.lever.co/globex/${LEVER_ID}`)).toEqual({ ats: 'lever', board: 'globex', id: LEVER_ID });
  });

  it('should reject everything else, including look-alike hosts', () => {
    for (const url of ['https://linkedin.com/jobs/view/1', 'https://jobs.ashbyhq.com.evil.example/x/' + ASHBY_ID, 'not a url', 'https://jobs.ashbyhq.com/northwind']) {
      expect(parseJobUrl(url), url).toBeNull();
    }
  });
});

describe('htmlToText', () => {
  it('should turn (double-escaped) HTML into readable text with bullets', () => {
    expect(htmlToText('&lt;p&gt;Build &amp;amp; ship&lt;/p&gt;&lt;ul&gt;&lt;li&gt;Agents&lt;/li&gt;&lt;li&gt;Evals&lt;/li&gt;&lt;/ul&gt;')).toBe('Build & ship\n\n• Agents\n• Evals');
  });
});

describe('fetchJob', () => {
  it('should read an Ashby posting from the public board API', async () => {
    const f = fakeFetch({
      'https://api.ashbyhq.com/posting-api/job-board/northwind': {
        jobs: [
          { id: 'other', title: 'Other' },
          { id: ASHBY_ID, title: 'Software Engineer', location: 'India', isRemote: true, jobUrl: `https://jobs.ashbyhq.com/northwind/${ASHBY_ID}`, applyUrl: `https://jobs.ashbyhq.com/northwind/${ASHBY_ID}/application`, descriptionPlain: 'Build agents.', compensation: { compensationTierSummary: '₹40L – ₹60L' } },
        ],
      },
    });
    const job = await fetchJob(`https://jobs.ashbyhq.com/northwind/${ASHBY_ID}/application`, f);
    expect(job).toMatchObject({ ats: 'ashby', title: 'Software Engineer', location: 'India', remote: true, description: 'Build agents.', compensation: '₹40L – ₹60L' });
    expect(f.calls[0]).toContain('includeCompensation=true');
  });

  it('should read Greenhouse questions and surface an AI policy', async () => {
    const f = fakeFetch({
      'https://boards-api.greenhouse.io/v1/boards/stackblitz/jobs/4005254009': {
        title: 'Senior Applied AI Engineer',
        company_name: 'StackBlitz',
        location: { name: 'Remote' },
        absolute_url: 'https://job-boards.greenhouse.io/stackblitz/jobs/4005254009',
        content: '&lt;p&gt;Ship Bolt.&lt;/p&gt;',
        include_ai_disclaimer: true,
        ai_disclaimer: '&lt;p&gt;Please do not use AI to write your answers.&lt;/p&gt;',
        questions: [
          { label: 'First Name', required: true, fields: [{ type: 'input_text', values: [] }] },
          { label: 'Visa sponsorship?', required: true, fields: [{ type: 'multi_value_single_select', values: [{ label: 'Yes' }, { label: 'No' }] }] },
        ],
      },
    });
    const job = await fetchJob('https://job-boards.greenhouse.io/stackblitz/jobs/4005254009', f);
    expect(job.aiPolicy).toBe('Please do not use AI to write your answers.');
    expect(job.questions).toEqual([
      { label: 'First Name', required: true, type: 'input_text', options: [] },
      { label: 'Visa sponsorship?', required: true, type: 'multi_value_single_select', options: ['Yes', 'No'] },
    ]);
  });

  it('should read a Lever posting including its lists', async () => {
    const f = fakeFetch({
      [`https://api.lever.co/v0/postings/globex/${LEVER_ID}`]: {
        text: 'Agentic Engineer',
        hostedUrl: 'https://jobs.lever.co/globex/x',
        applyUrl: 'https://jobs.lever.co/globex/x/apply',
        categories: { location: 'Remote - India' },
        workplaceType: 'remote',
        descriptionPlain: 'Intro.',
        lists: [{ text: 'Requirements', content: '<li>4+ years</li>' }],
      },
    });
    const job = await fetchJob(`https://jobs.lever.co/globex/${LEVER_ID}`, f);
    expect(job).toMatchObject({ title: 'Agentic Engineer', location: 'Remote - India', remote: true });
    expect(job.description).toContain('Requirements\n• 4+ years');
  });

  it('should explain closed postings and unsupported URLs', async () => {
    await expect(fetchJob(`https://jobs.ashbyhq.com/northwind/${ASHBY_ID}`, fakeFetch({ 'https://api.ashbyhq.com': { jobs: [] } }))).rejects.toThrow('may have closed');
    await expect(fetchJob('https://www.linkedin.com/jobs/view/1')).rejects.toThrow('Not a supported job URL');
  });
});
