import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { allFacts, parseProfile } from '../profile.js';

const example = readFileSync(new URL('../../../../examples/alex-rivera/profile.yaml', import.meta.url), 'utf8');

describe('parseProfile', () => {
  it('should load the example profile and its facts', () => {
    const result = parseProfile(example);
    expect(result.ok).toBe(true);
    if (result.ok) expect(allFacts(result.profile).map((f) => f.id)).toEqual(['acme-dispatch-agent', 'acme-platform', 'acme-evals', 'brightcart-search', 'trailmix-oss']);
  });

  it('should reject duplicate fact ids and facts without a source', () => {
    const dup = example.replace('id: acme-evals', 'id: acme-platform');
    expect(parseProfile(dup)).toMatchObject({ ok: false, errors: [expect.stringContaining('duplicate fact id "acme-platform"')] });
    const noSource = parseProfile('basics: { name: A, email: a@example.com }\nwork:\n  - { id: w, company: C, position: P, start: "2020", facts: [{ id: f, text: T }] }\n');
    expect(noSource).toMatchObject({ ok: false, errors: [expect.stringContaining('source')] });
  });

  it('should report invalid YAML plainly', () => {
    expect(parseProfile('basics: [')).toMatchObject({ ok: false, errors: [expect.stringContaining('not valid YAML')] });
  });
});

describe('profile answers', () => {
  it('should load sourced answers and treat a bare string as stated by the user', () => {
    const result = parseProfile(example);
    if (!result.ok) throw new Error(result.errors.join('\n'));
    expect(result.profile.answers['notice-period']).toEqual({ text: 'Four weeks', source: 'employment contract, clause 9' });
    expect(result.profile.answers['why-remote']?.source).toBe('stated by me');
  });

  it('should reject an answer without text or with a malformed id', () => {
    const base = 'basics: { name: A, email: a@example.com }\n';
    expect(parseProfile(`${base}answers:\n  notice: { source: me }\n`).ok).toBe(false);
    expect(parseProfile(`${base}answers:\n  "Notice Period": Now\n`)).toMatchObject({ ok: false, errors: [expect.stringContaining('answers.Notice Period')] });
  });
});
