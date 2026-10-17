import type { Profile } from './profile.js';
import { allFacts } from './profile.js';
import { bm25, indexText, termCount, termsIn, vocabulary, type Term, type TextIndex, type WeightedTerm } from './terms.js';

/**
 * Matching a profile to a job, truthfully. A keyword the posting wants is one of three things:
 * already in the resume, supported by the profile but missing from the resume (add it), or
 * absent from the profile (a real gap: never claim it).
 */

/** Every term in the lexicon plus the profile's own skill names and keywords. */
export const profileVocabulary = (profile: Profile): Term[] =>
  vocabulary(profile.skills.flatMap((s) => [...s.keywords, ...(s.name.split(/\s+/).length <= 3 ? [s.name] : [])]));

/** Everything a claim about the user may rest on, as one text. */
export const profileText = (profile: Profile): string =>
  [
    profile.basics.label ?? '',
    ...profile.work.flatMap((w) => [w.position, w.summary ?? '']),
    ...profile.projects.map((p) => p.name),
    ...allFacts(profile).map((f) => f.text),
    ...profile.skills.map((s) => `${s.name}: ${s.keywords.join(', ')}`),
  ].join('\n');

/**
 * Skills that experience with another skill vouches for: a full-stack engineer has done
 * backend work, TypeScript is JavaScript. Used only to decide what the profile supports,
 * never to count a keyword as already present in a resume (an ATS matches words literally).
 */
const IMPLIED: Readonly<Record<string, readonly string[]>> = {
  Frontend: ['Full stack', 'React', 'Next.js', 'Vue', 'Angular', 'Svelte'],
  Backend: ['Full stack', 'Node.js', 'Django', 'FastAPI', 'Flask', 'Express', 'NestJS', 'Rails', 'Spring'],
  JavaScript: ['TypeScript', 'React', 'Node.js'],
  SQL: ['PostgreSQL', 'MySQL', 'SQLite'],
  'Machine learning': ['Deep learning', 'PyTorch', 'TensorFlow'],
  'AI agents': ['LangGraph', 'Multi-agent'],
  LLM: ['OpenAI', 'Anthropic', 'Claude', 'Gemini', 'GPT', 'RAG', 'Fine-tuning'],
  'Generative AI': ['LLM', 'OpenAI', 'Anthropic', 'Claude'],
  REST: ['FastAPI', 'Express', 'NestJS'],
  'Vector database': ['pgvector', 'Pinecone', 'Weaviate', 'Qdrant', 'Chroma', 'Milvus', 'FAISS'],
  'CI/CD': ['GitHub Actions', 'Jenkins'],
};

const supports = (index: TextIndex, term: Term, byLabel: ReadonlyMap<string, Term>): boolean =>
  termCount(index, term) > 0 ||
  (IMPLIED[term.label] ?? []).some((label) => {
    const other = byLabel.get(label);
    return other !== undefined && termCount(index, other) > 0;
  });

export interface Coverage {
  /** In the posting and in the resume. */
  readonly covered: readonly string[];
  /** In the posting and supported by the profile, but missing from the resume: worth adding. */
  readonly addable: readonly string[];
  /** In the posting, not in the profile: a real gap. Never claim these. */
  readonly gaps: readonly string[];
  /** Share of the posting's keyword weight the resume covers, 0–1. */
  readonly score: number;
  /** Share the profile supports (covered + addable), 0–1: how well you fit, whatever the resume says. */
  readonly fit: number;
}

/** A term repeated in a posting matters more, with diminishing returns. */
const weightOf = (count: number): number => 1 + Math.log(count);

/**
 * Keyword coverage of a resume against a posting. Without a profile, everything missing is
 * reported as a gap (nothing can vouch for adding it).
 */
export const keywordCoverage = (job: string, resume: string, profile?: Profile): Coverage => {
  const vocab = profile ? profileVocabulary(profile) : vocabulary();
  const wanted = termsIn(indexText(job), vocab);
  const inResume = indexText(resume);
  const inProfile = profile ? indexText(profileText(profile)) : null;
  const byLabel = new Map(vocab.map((t) => [t.label, t]));
  const covered: string[] = [];
  const addable: string[] = [];
  const gaps: string[] = [];
  let total = 0;
  let got = 0;
  let supported = 0;
  for (const { term, count } of wanted) {
    const w = weightOf(count);
    total += w;
    if (termCount(inResume, term) > 0) {
      covered.push(term.label);
      got += w;
      supported += w;
    } else if (inProfile && supports(inProfile, term, byLabel)) {
      addable.push(term.label);
      supported += w;
    } else gaps.push(term.label);
  }
  return { covered, addable, gaps, score: total ? got / total : 1, fit: total ? supported / total : 1 };
};

/** The posting's keywords as a BM25 query. */
export const jobQuery = (job: string, vocab: readonly Term[]): WeightedTerm[] =>
  termsIn(indexText(job), vocab).map(({ term, count }) => ({ term, weight: weightOf(count) }));

/**
 * How much of each text speaks to the posting (BM25). Used to order a resume's bullets so the
 * most relevant facts come first and the least relevant are the first to go.
 */
export const relevance = (texts: readonly string[], job: string, profile?: Profile): number[] => {
  const vocab = profile ? profileVocabulary(profile) : vocabulary();
  return bm25(texts.map(indexText), jobQuery(job, vocab));
};

/** The profile as a BM25 query: its terms, weighted by how often the user's record mentions them. */
export const profileQuery = (profile: Profile): WeightedTerm[] =>
  termsIn(indexText(profileText(profile)), profileVocabulary(profile)).map(({ term, count }) => ({ term, weight: weightOf(count) }));

/** Matched profile terms in a document, most relevant first (for explaining a score). */
export const matchedTerms = (doc: TextIndex, query: readonly WeightedTerm[], limit = 6): string[] =>
  query
    .filter((q) => termCount(doc, q.term) > 0)
    .sort((a, b) => b.weight - a.weight)
    .slice(0, limit)
    .map((q) => q.term.label);
