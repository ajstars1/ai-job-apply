import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { checkBullets, checkText, numberClaims } from '../check.js';
import { parseProfile, type Profile } from '../profile.js';

const loaded = parseProfile(readFileSync(new URL('../../../../examples/alex-rivera/profile.yaml', import.meta.url), 'utf8'));
if (!loaded.ok) throw new Error(loaded.errors.join('\n'));
const profile: Profile = loaded.profile;
const codes = (issues: { code: string; excerpt: string }[]) => issues.map((i) => `${i.code}:${i.excerpt}`);

describe('numberClaims', () => {
  it('should normalize thousands and read what the number counts', () => {
    expect(numberClaims('2,300+ shipments, a 14-tool loop and 5 pilot customers')).toEqual([
      { value: '2300', unit: 'shipment', excerpt: '2,300+ shipments' },
      { value: '14', unit: 'tool', excerpt: '14-tool' },
      { value: '5', unit: 'pilot', excerpt: '5 pilot' },
    ]);
  });
});

describe('checkBullets (tailored, every bullet cites its facts)', () => {
  it('should pass a faithful rewording', () => {
    expect(
      checkBullets(profile, [
        { text: 'Shipped a 14-tool dispatch agent that handled 2,300 shipments in its first quarter.', facts: ['acme-dispatch-agent'] },
        { text: 'Architected a four-service platform with a five-engineer team (900+ of my own commits).', facts: ['acme-platform'] },
      ]),
    ).toEqual([]);
  });

  it('should match hyphenated units exactly as written in the fact', () => {
    const custom = parseProfile(
      'basics: { name: A, email: a@example.com }\nwork:\n  - { id: w, company: C, position: P, start: "2020", facts: [{ id: f, text: "Harness runs 22 real-claim cases.", source: repo }] }\n',
    );
    if (!custom.ok) throw new Error(custom.errors.join());
    expect(checkBullets(custom.profile, [{ text: 'An eval harness with 22 real-claim cases.', facts: ['f'] }])).toEqual([]);
    expect(codes(checkBullets(custom.profile, [{ text: 'An eval harness with 22 synthetic-claim cases.', facts: ['f'] }]))).toEqual(['number:22 synthetic-claim']);
  });

  it('should catch inflated numbers, even ones that exist elsewhere in the profile', () => {
    const issues = checkBullets(profile, [
      { text: 'Built a 20-tool dispatch agent handling 5,000 shipments.', facts: ['acme-dispatch-agent'] },
      // 1,200 is real, but it's the trailmix star count, not this fact.
      { text: 'Made 1,200 commits on the shipment platform.', facts: ['acme-platform'] },
    ]);
    expect(codes(issues)).toEqual(['number:20-tool', 'number:5,000 shipments', 'number:1,200 commits']);
  });

  it('should catch scope inflation', () => {
    const issues = checkBullets(profile, [{ text: 'Single-handedly built and led the evaluation harness.', facts: ['acme-evals'] }]);
    expect(codes(issues)).toEqual(['scope:Single-handedly', 'scope:led']);
  });

  it('should match scope words as whole words only ("led" is not in "handled")', () => {
    // acme-dispatch-agent says "it handled 2,300 shipments": that must not license "led".
    expect(codes(checkBullets(profile, [{ text: 'Led the dispatch agent.', facts: ['acme-dispatch-agent'] }]))).toEqual(['scope:Led']);
    expect(codes(checkText(profile, 'I led the dispatch team.'))).toEqual(['scope:led']);
  });

  it('should require every bullet to cite real facts', () => {
    expect(codes(checkBullets(profile, [{ text: 'Passionate team player.', facts: [] }]))).toEqual(['untraced:Passionate team player.']);
    expect(codes(checkBullets(profile, [{ text: 'Built things.', facts: ['made-up'] }]))).toEqual(['unknown_fact:Built things.']);
  });
});

describe('checkText (an existing resume against the whole profile)', () => {
  const header = 'Alex Rivera · alex@example.com · +1 555 010 0199 · linkedin.com/in/alex-rivera · github.com/alex-rivera';

  it('should pass a resume that only restates the profile', () => {
    const text = `${header}
Senior Software Engineer, Acme Logistics, 2023-02 to present
Built a dispatch agent with 14 tools; 2,300 shipments in its first quarter.
Architected the four-service platform with a team of five engineers. 900+ of my own commits.
Cut search p95 latency from 1.8s to 220ms. trailmix: 1,200 GitHub stars. BSc Computer Science, 2020.`;
    expect(checkText(profile, text)).toEqual([]);
  });

  it('should catch the classic mistakes: solo, inflated counts, wrong LinkedIn, wrong email', () => {
    const text = `Alex Rivera · alex.rivera@gmail.com · linkedin.com/in/alex-rivera-77a1b2
Architected the shipment platform solo; 3,000+ commits. Built a 20-tool dispatch agent.`;
    expect(codes(checkText(profile, text))).toEqual([
      'link:linkedin.com/in/alex-rivera-77a1b2',
      'contact:alex.rivera@gmail.com',
      'number:3,000+ commits',
      'number:20-tool',
      'scope:solo',
    ]);
  });
});

describe('answers as evidence', () => {
  it('should let a form answer cite a standard answer as answer:<id>', () => {
    expect(checkBullets(profile, [{ text: 'I can start four weeks after an offer is signed.', facts: ['answer:start-date'] }])).toEqual([]);
    expect(codes(checkBullets(profile, [{ text: 'EUR 120,000 base.', facts: ['answer:compensation'] }]))).toEqual(['number:120,000 base']);
    expect(codes(checkBullets(profile, [{ text: 'Now.', facts: ['answer:nope'] }]))).toEqual(['unknown_fact:Now.']);
  });

  it('should count answers as part of the whole profile for free text', () => {
    expect(checkText(profile, 'Expecting EUR 90,000 base.')).toEqual([]);
  });
});
