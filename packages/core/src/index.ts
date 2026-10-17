export { allFacts, ANSWER_PREFIX, loadProfile, parseProfile, ProfileSchema } from './profile.js';
export type { AnswerRecord, FactRecord, Profile, ProfileResult } from './profile.js';
export { checkBullets, checkText, numberClaims } from './check.js';
export type { Bullet, Issue, IssueCode } from './check.js';
export { bm25, indexText, LEXICON, parseTerm, termCount, termKey, termsIn, tokenize, vocabulary } from './terms.js';
export type { Term, TextIndex, WeightedTerm } from './terms.js';
export { jobQuery, keywordCoverage, matchedTerms, profileQuery, profileText, profileVocabulary, relevance } from './match.js';
export type { Coverage } from './match.js';
