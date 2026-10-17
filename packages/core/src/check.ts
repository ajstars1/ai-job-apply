import { allFacts, ANSWER_PREFIX, type Profile } from './profile.js';

/**
 * The claim checker. A resume or answer may only say what the profile's facts support.
 * It is deliberately mechanical: numbers, scope words and identity details are where
 * inflation and copy-paste mistakes hide, and those can be checked without judgement.
 */

export type IssueCode = 'untraced' | 'unknown_fact' | 'number' | 'scope' | 'link' | 'contact';

export interface Issue {
  readonly severity: 'error' | 'warning';
  readonly code: IssueCode;
  readonly message: string;
  /** The words in the resume that triggered it. */
  readonly excerpt: string;
}

/** A tailored bullet: what it says, and which facts it is allowed to rest on. */
export interface Bullet {
  readonly text: string;
  /** Fact ids, or `answer:<id>` for a standard answer. */
  readonly facts: readonly string[];
}

// ---------------------------------------------------------------- numbers

const NUMBER = /(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)(\s*[+%x×]|k\b)?(?:[\s-]+([a-z][a-z-]*))?/gi;

interface NumberClaim {
  readonly value: string;
  /** The word the number counts, if any: "14-tool" → "tool". */
  readonly unit: string | null;
  readonly excerpt: string;
}

const stem = (word: string): string => word.toLowerCase().replace(/[^a-z]/g, '').replace(/(ies)$/, 'y').replace(/(es|s)$/, '');

/** Words after a number that aren't what it counts. */
const NOT_UNITS = new Set(['and', 'or', 'to', 'of', 'in', 'on', 'at', 'the', 'a', 'an', 'with', 'for', 'from', 'by', 'per', 'than', 'more', 'over', 'plus']);

export const numberClaims = (text: string): NumberClaim[] => {
  const claims: NumberClaim[] = [];
  for (const m of text.matchAll(NUMBER)) {
    const value = (m[1] ?? '').replace(/,/g, '').replace(/^0+(?=\d)/, '');
    const word = m[3] ? stem(m[3]) : '';
    claims.push({ value, unit: word && !NOT_UNITS.has(word) ? word : null, excerpt: m[0].trim().replace(/\s+/g, ' ') });
  }
  return claims;
};

const numberSupported = (claim: NumberClaim, corpus: readonly string[]): boolean =>
  corpus.some((doc) => {
    const values = numberClaims(doc).map((c) => c.value);
    if (!values.includes(claim.value)) return false;
    if (!claim.unit) return true;
    // The same fact must talk about the same thing: "14-tool" doesn't support "20-tool".
    // Tokenize the same way units are read (hyphens kept), so "real-claim" matches "real-claim".
    return doc.toLowerCase().split(/[^a-z-]+/).some((w) => w && stem(w) === claim.unit);
  });

// ------------------------------------------------------------ scope words

/** Words that change how much credit a claim takes. They need explicit support. */
const SCOPE = /\b(solo|single[- ]?handed(?:ly)?|alone|by myself|sole|singlehandedly|from scratch|entirely|all by myself|led|lead|leading|managed|managing|founded|co-?founded|founder|head of|headed|owned|spearheaded|architected|100%)\b/gi;

/** Whole-word match ("led" must not match "handled"); spaces and hyphens are interchangeable. */
const scopeSupported = (word: string, corpus: readonly string[]): boolean => {
  const parts = word.toLowerCase().split(/[\s-]+/).map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const pattern = new RegExp(`(^|[^a-z])${parts.join('[\\s-]*')}($|[^a-z])`, 'i');
  return corpus.some((doc) => pattern.test(doc));
};

// ----------------------------------------------------- identity / contact

const normalizeUrl = (url: string): string =>
  url
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .replace(/[/?#]+$/, '');

const PROFILE_URL = /\b(?:https?:\/\/)?(?:www\.)?(linkedin\.com\/in\/[\w-]+|github\.com\/[\w-]+|x\.com\/[\w]+|twitter\.com\/[\w]+)\/?/gi;
const EMAIL = /[\w.+-]+@[\w-]+\.[\w.-]+/g;
const digits = (s: string): string => s.replace(/\D/g, '');

const identityIssues = (profile: Profile, text: string): Issue[] => {
  const issues: Issue[] = [];
  const known = new Set(profile.basics.links.map((l) => normalizeUrl(l.url)));
  for (const p of profile.projects) if (p.url) known.add(normalizeUrl(p.url));
  for (const m of text.matchAll(PROFILE_URL)) {
    const url = normalizeUrl(m[1] ?? m[0]);
    if (!known.has(url)) {
      issues.push({ severity: 'error', code: 'link', message: `${url} is not one of your profile links`, excerpt: m[0] });
    }
  }
  for (const m of text.matchAll(EMAIL)) {
    if (m[0].toLowerCase() !== profile.basics.email.toLowerCase()) {
      issues.push({ severity: 'error', code: 'contact', message: `${m[0]} is not your profile email`, excerpt: m[0] });
    }
  }
  return issues;
};

/** Remove contact details and links so their digits aren't read as claims. */
const stripIdentity = (profile: Profile, text: string): string => {
  let out = text.replace(EMAIL, ' ').replace(/\bhttps?:\/\/\S+/g, ' ').replace(PROFILE_URL, ' ').replace(/\b[\w-]+\.(?:in|com|dev|io|ai|org)\b\S*/g, ' ');
  const phone = profile.basics.phone ? digits(profile.basics.phone) : '';
  if (phone.length >= 7) {
    out = out.replace(/\+?[\d][\d\s().-]{6,}\d/g, (m) => (phone.endsWith(digits(m)) || digits(m).endsWith(phone.slice(-7)) ? ' ' : m));
  }
  return out;
};

// ----------------------------------------------------------------- corpus

/** Everything in the profile that a claim could legitimately rest on. */
const profileCorpus = (profile: Profile): string[] => [
  profile.basics.label ?? '',
  ...profile.work.flatMap((w) => [`${w.position} ${w.company} ${w.start} ${w.end ?? ''} ${w.summary ?? ''}`, ...w.facts.map((f) => f.text)]),
  ...profile.projects.flatMap((p) => [p.name, ...p.facts.map((f) => f.text)]),
  ...profile.education.flatMap((e) => [`${e.studyType ?? ''} ${e.area ?? ''} ${e.institution} ${e.start ?? ''} ${e.end ?? ''} ${e.note ?? ''}`, ...e.facts.map((f) => f.text)]),
  ...profile.skills.map((s) => `${s.name} ${s.keywords.join(' ')}`),
  ...Object.values(profile.answers).map((a) => a.text),
];

const claimIssues = (text: string, corpus: readonly string[], scopeLabel: string): Issue[] => {
  const issues: Issue[] = [];
  for (const claim of numberClaims(text)) {
    if (!numberSupported(claim, corpus)) {
      issues.push({
        severity: 'error',
        code: 'number',
        message: `"${claim.excerpt}" isn't supported by ${scopeLabel}`,
        excerpt: claim.excerpt,
      });
    }
  }
  for (const m of text.matchAll(SCOPE)) {
    if (!scopeSupported(m[0], corpus)) {
      issues.push({ severity: 'error', code: 'scope', message: `"${m[0]}" claims more credit than ${scopeLabel} supports`, excerpt: m[0] });
    }
  }
  return issues;
};

/**
 * Check a tailored resume or answer where every bullet names the facts it rests on.
 * Strict: a bullet's numbers and scope words must appear in *its own* facts.
 */
export const checkBullets = (profile: Profile, bullets: readonly Bullet[]): Issue[] => {
  const byId = new Map<string, { readonly text: string }>([
    ...allFacts(profile).map((f) => [f.id, f] as const),
    ...Object.entries(profile.answers).map(([id, a]) => [`${ANSWER_PREFIX}${id}`, a] as const),
  ]);
  const issues: Issue[] = [];
  for (const bullet of bullets) {
    const excerpt = bullet.text.slice(0, 80);
    if (bullet.facts.length === 0) {
      issues.push({ severity: 'error', code: 'untraced', message: 'bullet cites no facts', excerpt });
      continue;
    }
    const facts = bullet.facts.map((id) => byId.get(id));
    const missing = bullet.facts.filter((_, i) => !facts[i]);
    for (const id of missing) issues.push({ severity: 'error', code: 'unknown_fact', message: `no fact with id "${id}"`, excerpt });
    const corpus = facts.filter((f): f is { readonly text: string } => f !== undefined).map((f) => f.text);
    if (corpus.length > 0) issues.push(...claimIssues(stripIdentity(profile, bullet.text), corpus, `facts ${bullet.facts.join(', ')}`));
    issues.push(...identityIssues(profile, bullet.text));
  }
  return issues;
};

/**
 * Check free text (e.g. an existing resume PDF's extracted text) against the whole profile.
 * Weaker than checkBullets, since it can't know which fact a sentence rests on, but it still
 * catches inflated numbers, unsupported scope words and wrong links or contact details.
 */
export const checkText = (profile: Profile, text: string): Issue[] => {
  const corpus = profileCorpus(profile);
  const issues = [...identityIssues(profile, text), ...claimIssues(stripIdentity(profile, text), corpus, 'your profile')];
  // Report each distinct problem once.
  const seen = new Set<string>();
  return issues.filter((i) => {
    const key = `${i.code}:${i.excerpt.toLowerCase()}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};
