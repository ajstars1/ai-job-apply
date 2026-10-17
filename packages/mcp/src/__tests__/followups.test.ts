import { describe, expect, it } from 'vitest';
import { followUpsDue } from '../followups.js';
import type { Application } from '../tracker.js';

const app = (over: Partial<Application>): Application => ({
  id: 'a',
  company: 'Acme',
  role: 'AI Engineer',
  url: 'https://jobs.ashbyhq.com/acme/1',
  status: 'applied',
  appliedAt: '2026-10-01',
  resume: null,
  notes: '',
  updatedAt: '2026-10-01T10:00:00Z',
  ...over,
});

describe('followUpsDue', () => {
  it('should nudge after the wait, at most twice, oldest first', () => {
    const due = followUpsDue(
      [
        app({ id: 'old', appliedAt: '2026-09-20' }),
        app({ id: 'fresh', appliedAt: '2026-10-12' }),
        app({ id: 'nudged', appliedAt: '2026-09-20', followUps: ['2026-10-10'] }),
        app({ id: 'done', appliedAt: '2026-09-01', followUps: ['2026-09-08', '2026-09-15'] }),
        app({ id: 'rejected', status: 'rejected', appliedAt: '2026-09-01' }),
      ],
      '2026-10-17',
    );
    expect(due.map((d) => [d.application.id, d.waited, d.nudge])).toEqual([
      ['old', 27, 1],
      ['nudged', 7, 2],
    ]);
  });
});
