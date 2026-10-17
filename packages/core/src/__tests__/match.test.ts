import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { keywordCoverage, relevance } from '../match.js';
import { parseProfile, type Profile } from '../profile.js';
import { bm25, indexText, parseTerm, termCount, termKey, tokenize } from '../terms.js';

const loaded = parseProfile(readFileSync(new URL('../../../../examples/alex-rivera/profile.yaml', import.meta.url), 'utf8'));
if (!loaded.ok) throw new Error(loaded.errors.join('\n'));
const profile: Profile = loaded.profile;

describe('tokenize', () => {
  it('should keep tech spellings whole and fold plurals', () => {
    expect(tokenize('C++, C#, .NET and Node.js agents.')).toEqual(['c++', 'c#', 'dotnet', 'and', 'node.js', 'agent']);
    expect(termKey('CI/CD')).toBe('ci cd');
  });
});

describe('term index', () => {
  it('should count variants of a term as one', () => {
    const index = indexText('We run k8s. Kubernetes experience required; LLMs and large language models.');
    expect(termCount(index, parseTerm('Kubernetes|k8s'))).toBe(2);
    expect(termCount(index, parseTerm('LLM|large language model'))).toBe(2);
  });
});

describe('bm25', () => {
  it('should rank the document that matches rarer query terms higher', () => {
    const docs = ['python and sql', 'python and rag pipelines', 'python python python'].map(indexText);
    const scores = bm25(docs, [
      { term: parseTerm('Python'), weight: 1 },
      { term: parseTerm('RAG'), weight: 1 },
    ]);
    expect(scores[1]).toBeGreaterThan(scores[0]!);
    expect(scores[1]).toBeGreaterThan(scores[2]!);
  });
});

describe('keywordCoverage', () => {
  const job = 'We want TypeScript, Python, RAG and evals experience. Kubernetes is a plus. TypeScript daily.';

  it('should split keywords into covered, addable (profile supports it) and gaps', () => {
    const coverage = keywordCoverage(job, 'Built agents in TypeScript.', profile);
    expect(coverage.covered).toEqual(['TypeScript']);
    expect(coverage.addable).toEqual(expect.arrayContaining(['Python', 'RAG', 'Evals']));
    expect(coverage.gaps).toEqual(['Kubernetes']);
    expect(coverage.score).toBeGreaterThan(0);
    expect(coverage.score).toBeLessThan(1);
  });

  it('should report everything missing as a gap without a profile', () => {
    expect(keywordCoverage(job, 'TypeScript').addable).toEqual([]);
  });
});

describe('relevance', () => {
  it('should score bullets that speak to the posting above ones that do not', () => {
    const [search, evals] = relevance(['Rebuilt product search on Postgres full-text search.', 'Designed the evals harness for every prompt change.'], 'LLM evals and prompt engineering', profile);
    expect(evals).toBeGreaterThan(search!);
  });
});
