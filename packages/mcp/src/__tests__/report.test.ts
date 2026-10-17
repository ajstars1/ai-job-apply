import { mkdtemp, readFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildReport, nextStep, updatedOn, writeReport } from '../report.js';
import type { Application } from '../tracker.js';

const app = (over: Partial<Application>): Application => ({
  id: 'x',
  company: 'Acme',
  role: 'Engineer',
  url: 'https://jobs.example.com/acme/1',
  status: 'applied',
  appliedAt: '2026-10-07',
  resume: null,
  notes: '',
  updatedAt: new Date('2026-10-07T09:00:00').toISOString(),
  ...over,
});

describe('report', () => {
  const apps = [
    app({ notes: 'confirmed: Your application was successfully submitted.', resume: 'acme-1/resume.pdf' }),
    app({ company: 'Beta', status: 'needs_you', appliedAt: null, notes: 'needs_you: captcha', resume: 'beta-2/resume.pdf', url: 'https://jobs.example.com/beta/2' }),
    app({ company: 'Gamma', status: 'needs_you', appliedAt: null, notes: 'needs_you: required question not answerable from profile: Are you a US citizen?' }),
    app({ company: 'Delta', status: 'skipped', appliedAt: null, notes: 'skipped: AI policy forbids AI-assisted applications' }),
  ];

  it('should group outcomes and give each needs_you job a concrete next step', () => {
    const md = buildReport({ date: '2026-10-07', applications: apps, remaining: 3 });
    expect(md).toContain('Applied 1 · needs you 2 · skipped 1 · still queued 3');
    expect(md).toContain('**Acme**, Engineer (2026-10-07): confirmed: Your application was successfully submitted.');
    expect(md).toContain('Next: Open https://jobs.example.com/beta/2, fill the form, solve the CAPTCHA and submit. The tailored resume is ready: `beta-2/resume.pdf`.');
    expect(md).toContain('Add a sourced answer for that question');
    expect(md).toContain('**Delta**, Engineer: skipped: AI policy forbids AI-assisted applications');
  });

  it('should never suggest re-submitting an unconfirmed submission', () => {
    expect(nextStep(app({ status: 'needs_you', notes: 'needs_you: submission unconfirmed after a submit timeout' }))).toContain('Never re-submit blindly');
  });

  it('should select applications by local day and write reports/<date>.md', async () => {
    const other = app({ company: 'Old', updatedAt: new Date('2026-10-05T09:00:00').toISOString() });
    expect(updatedOn([...apps, other], '2026-10-07')).toHaveLength(4);
    const dir = await mkdtemp(path.join(os.tmpdir(), 'ai-job-apply-report-'));
    const file = await writeReport(dir, { date: '2026-10-07', applications: apps });
    expect(file).toBe(path.join(dir, 'reports', '2026-10-07.md'));
    expect(await readFile(file, 'utf8')).toContain('# ai-job-apply report: 2026-10-07');
  });
});
