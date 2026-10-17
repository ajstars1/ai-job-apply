import { readFileSync } from 'node:fs';
import { parseProfile, type Profile } from 'ai-job-apply-core';
import { describe, expect, it } from 'vitest';
import { displayUrl, formatRange, resumeFromProfile, type ResumeDocument } from '../document.js';
import { checkResume, renderChecked } from '../render.js';

const load = (yaml: string): Profile => {
  const r = parseProfile(yaml);
  if (!r.ok) throw new Error(r.errors.join('\n'));
  return r.profile;
};
const profile = load(readFileSync(new URL('../../../../examples/alex-rivera/profile.yaml', import.meta.url), 'utf8'));
const isPdf = (b: Buffer | null): boolean => b !== null && b.subarray(0, 5).toString() === '%PDF-';

describe('document helpers', () => {
  it('should format dates and links for humans', () => {
    expect(formatRange('2025-05', undefined)).toBe('May 2025 – Present');
    expect(formatRange('2020-06', '2023-01')).toBe('Jun 2020 – Jan 2023');
    expect(formatRange('2023', '2025-04')).toBe('2023 – Apr 2025');
    expect(displayUrl('https://www.linkedin.com/in/alex-rivera/')).toBe('linkedin.com/in/alex-rivera');
  });

  it('should build a resume where every bullet cites its fact', () => {
    const doc = resumeFromProfile(profile);
    expect(doc.experience[0]?.bullets[0]).toEqual({ text: expect.stringContaining('14 tools'), facts: ['acme-dispatch-agent'] });
    expect(checkResume(profile, doc)).toEqual([]);
  });
});

describe('renderChecked', () => {
  it('should render a truthful resume to a one-page PDF', async () => {
    const result = await renderChecked(profile, resumeFromProfile(profile));
    expect(result.issues).toEqual([]);
    expect(result.pages).toBe(1);
    expect(isPdf(result.pdf)).toBe(true);
  });

  it('should refuse to render anything the profile does not support', async () => {
    const base = resumeFromProfile(profile);
    const inflated: ResumeDocument = {
      ...base,
      experience: [{ ...base.experience[0]!, bullets: [{ text: 'Single-handedly built a 40-tool dispatch agent.', facts: ['acme-dispatch-agent'] }] }],
    };
    const result = await renderChecked(profile, inflated);
    expect(result.pdf).toBeNull();
    expect(result.issues.map((i) => i.code)).toEqual(['number', 'scope']);
  });

  it('should refuse a wrong name, link or email in the header', async () => {
    const base = resumeFromProfile(profile);
    const wrong: ResumeDocument = {
      ...base,
      name: 'Alex Riviera',
      contact: ['alex.r@gmail.com'],
      links: [{ label: 'linkedin.com/in/someone-else', url: 'https://www.linkedin.com/in/someone-else/' }],
    };
    const result = await renderChecked(profile, wrong);
    expect(result.pdf).toBeNull();
    expect(result.issues.map((i) => i.code).sort()).toEqual(['contact', 'contact', 'link']);
  });

  it('should warn when the resume runs past the page limit', async () => {
    const base = resumeFromProfile(profile);
    const bullet = base.experience[0]!.bullets[0]!;
    const long: ResumeDocument = { ...base, experience: [{ ...base.experience[0]!, bullets: Array.from({ length: 60 }, () => bullet) }] };
    const result = await renderChecked(profile, long);
    expect(result.pages).toBeGreaterThan(1);
    expect(result.issues).toEqual([expect.objectContaining({ code: 'too_long', severity: 'warning' })]);
    expect(isPdf(result.pdf)).toBe(true);
  });

  it('should treat resume text as text, never as Typst markup or code', async () => {
    const tricky = load(`
basics: { name: "Sam #panic(\\"pwned\\")", email: sam@example.com }
work:
  - id: w
    company: "C *bold* _it_ $x$ <lbl> @ref"
    position: "#set page(width: 1pt)"
    start: "2024"
    facts: [{ id: f, text: "Wrote #panic(\\"boom\\") and ]) [ } { \\\\ backslashes", source: test }]
`);
    const result = await renderChecked(tricky, resumeFromProfile(tricky));
    expect(result.issues).toEqual([]);
    expect(result.pages).toBe(1);
    expect(isPdf(result.pdf)).toBe(true);
  });
});
