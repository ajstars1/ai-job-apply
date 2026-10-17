import { readFileSync } from 'node:fs';
import { parseProfile, type Profile } from 'ai-job-apply-core';
import { describe, expect, it } from 'vitest';
import { atsCheck, formatAts } from '../ats.js';
import { resumeFromProfile } from '../document.js';
import { renderUnchecked } from '../render.js';

const loaded = parseProfile(readFileSync(new URL('../../../../examples/alex-rivera/profile.yaml', import.meta.url), 'utf8'));
if (!loaded.ok) throw new Error(loaded.errors.join('\n'));
const profile: Profile = loaded.profile;

describe('atsCheck', () => {
  it('should read contact details, order and keywords from the rendered text layer', async () => {
    const document = resumeFromProfile(profile);
    const { pdf } = await renderUnchecked(document);
    const report = await atsCheck(pdf, { document, profile, job: 'TypeScript and Python engineer. RAG, evals, Kubernetes. Postgres a plus.' });
    expect(report.issues).toEqual([]);
    expect(report.text).toContain('alex@example.com');
    expect(report.coverage?.covered).toEqual(expect.arrayContaining(['TypeScript', 'Python', 'RAG']));
    expect(report.coverage?.gaps).toEqual(['Kubernetes']);
    expect(formatAts(report)).toContain("Gaps (not in your profile, don't claim): Kubernetes");
  });

  it('should flag a contact detail that is not in the text', async () => {
    const document = resumeFromProfile(profile);
    const { pdf } = await renderUnchecked(document);
    const report = await atsCheck(pdf, { document: { ...document, contact: [...document.contact, 'someone@else.dev'] } });
    expect(report.issues.map((i) => i.code)).toContain('ats_contact');
  });
});

describe('orderForJob', () => {
  it('should put the bullets and skills a posting asks about first, and trim to a budget', async () => {
    const { orderForJob } = await import('../document.js');
    const doc = orderForJob(resumeFromProfile(profile), 'LLM evals and prompt changes; we use Python.', profile, 3);
    expect(doc.experience[0]?.bullets[0]?.facts).toEqual(['acme-evals']);
    expect(doc.experience.every((e) => e.bullets.length >= 1)).toBe(true);
    expect(doc.experience.flatMap((e) => e.bullets).length + (doc.projects ?? []).flatMap((p) => p.bullets).length).toBe(3);
    expect(doc.skills?.[0]?.keywords[0]).toBe('Python');
  });
});
