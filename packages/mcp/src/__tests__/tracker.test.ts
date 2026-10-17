import { mkdtemp } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { localDate, normalizeJobUrl, sameJob, STATUSES, Tracker } from '../tracker.js';

describe('Tracker', () => {
  let tracker: Tracker;
  const tz = process.env.TZ;

  beforeEach(async () => {
    tracker = Tracker.in(await mkdtemp(path.join(os.tmpdir(), 'ai-job-apply-tracker-')));
  });
  afterEach(() => {
    if (tz === undefined) delete process.env.TZ;
    else process.env.TZ = tz;
  });

  it('should date an application in local time, not UTC', async () => {
    process.env.TZ = 'Asia/Kolkata';
    // 01:30 on 7 October in India is still 6 October in UTC.
    const saved = await tracker.record({ company: 'Acme', role: 'Engineer', url: 'https://jobs.example.com/acme/1', status: 'applied' }, new Date('2026-10-06T20:00:00Z'));
    expect(saved.appliedAt).toBe('2026-10-07');
    expect(localDate(new Date('2026-10-06T20:00:00Z'))).toBe('2026-10-07');
  });

  it('should support skipped and needs_you, which never set an applied date', async () => {
    expect(STATUSES).toEqual(expect.arrayContaining(['skipped', 'needs_you']));
    const skipped = await tracker.record({ company: 'Acme', role: 'Engineer', url: 'https://jobs.example.com/acme/2', status: 'skipped', notes: 'skipped: posting closed' });
    const needs = await tracker.record({ company: 'Beta', role: 'Engineer', url: 'https://jobs.example.com/beta/3', status: 'needs_you', notes: 'needs_you: captcha' });
    expect(skipped.appliedAt).toBeNull();
    expect(needs).toMatchObject({ status: 'needs_you', appliedAt: null, notes: 'needs_you: captcha' });
  });

  it('should treat the posting and its /application page as one job', async () => {
    await tracker.record({ company: 'Acme', role: 'Engineer', url: 'https://jobs.ashbyhq.com/acme/0b6e2f1c-1111-4222-8333-944445555666', status: 'needs_you', notes: 'needs_you: captcha' });
    const again = await tracker.record({ company: 'Acme', role: 'Engineer', url: 'https://jobs.ashbyhq.com/acme/0b6e2f1c-1111-4222-8333-944445555666/application?src=x', status: 'applied', notes: 'confirmed: thanks' });
    expect(await tracker.list()).toHaveLength(1);
    expect(again.notes).toBe('needs_you: captcha\nconfirmed: thanks');
    expect(normalizeJobUrl('https://Jobs.Lever.co/acme/abc/apply/')).toBe('https://jobs.lever.co/acme/abc');
    expect(sameJob('https://a.example/x', 'https://a.example/y')).toBe(false);
  });
});
