import { describe, expect, it } from 'vitest';
import { classify, inboxQuery, propose, type InboxMessage } from '../inbox.js';
import type { Application } from '../tracker.js';

const app = (over: Partial<Application>): Application => ({
  id: 'a',
  company: 'Acme Labs',
  role: 'AI Engineer',
  url: 'https://jobs.ashbyhq.com/acme/1',
  status: 'applied',
  appliedAt: '2026-10-01',
  resume: null,
  notes: '',
  updatedAt: '2026-10-01T10:00:00Z',
  ...over,
});
const mail = (subject: string, snippet = '', from = 'Acme <jobs@acme.com>'): InboxMessage => ({ id: subject, from, subject, snippet });

describe('classify', () => {
  it('should read outcomes, putting rejections before interview words', () => {
    expect(classify(mail('Update on your application', 'Unfortunately we will not be moving forward after the interview.'))).toBe('rejected');
    expect(classify(mail('Next steps', 'Please share your availability for a 30 minute call.'))).toBe('interview');
    expect(classify(mail('Acme coding challenge', 'Your HackerRank link is ready.'))).toBe('assessment');
    expect(classify(mail('Offer letter', 'We are pleased to offer you the role.'))).toBe('offer');
    expect(classify(mail('Thank you for applying to Acme'))).toBe('received');
    expect(classify(mail('Your security code', 'Enter this code to submit'))).toBeNull();
  });
});

describe('propose', () => {
  it('should match by company, never move backwards, and confirm unverified submissions', () => {
    const applications = [app({ id: 'acme' }), app({ id: 'beta', company: 'Beta', status: 'interview', url: 'b' }), app({ id: 'gamma', company: 'Gamma', status: 'needs_you', url: 'g' })];
    const { proposals, unmatched } = propose(
      [
        mail('Acme Labs: next steps', 'Book a time with our team'),
        mail('Beta application update', 'Thanks! Next steps soon', 'Beta <x@beta.io>'),
        mail('Thank you for applying', 'We have received your application to Gamma.', 'Gamma <no-reply@ashbyhq.com>'),
        mail('Unfortunately', 'We went with other candidates.', 'Zeta <z@zeta.io>'),
      ],
      applications,
    );
    expect(proposals.map((p) => [p.application.id, p.status])).toEqual([
      ['acme', 'interview'],
      ['gamma', 'applied'],
    ]);
    expect(unmatched.map((m) => m.from)).toEqual(['Zeta <z@zeta.io>']);
  });
});

describe('inboxQuery', () => {
  it('should search from the first open application, by ATS sender and company', () => {
    const q = inboxQuery([app({ appliedAt: '2026-10-03' }), app({ company: 'Old Co', status: 'rejected', appliedAt: '2026-01-01' })], null);
    expect(q.startsWith('after:2026/10/03 (from:greenhouse.io')).toBe(true);
    expect(q).toContain(' OR Acme) -in:sent');
    expect(q).not.toContain('Old Co');
  });
});

describe('inbox edge cases', () => {
  it('should match short company names only by sender, and let an offer follow a rejection', () => {
    const apps = [app({ id: 'go', company: 'Go', url: 'go' }), app({ id: 'acme', status: 'rejected' })];
    const { proposals } = propose(
      [mail('Next steps', "Let's go with a call: share your availability", 'Recruiter <r@other.io>'), mail('Offer letter', 'We are pleased to offer you the role at Acme Labs.')],
      apps,
    );
    expect(proposals.map((p) => [p.application.id, p.status])).toEqual([['acme', 'offer']]);
  });
});
