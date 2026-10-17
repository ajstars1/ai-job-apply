import { indexText, parseTerm, profileVocabulary, relevance, termCount, termKey, type Bullet, type Profile } from 'ai-job-apply-core';

/**
 * What a rendered resume contains. Produced from a profile (all facts) or by an agent that
 * tailors it for a job (selected and reworded facts). Every bullet cites the facts it rests on,
 * so the claim checker can verify it before anything is rendered.
 */
export interface ResumeDocument {
  readonly name: string;
  readonly headline?: string;
  /** Plain contact items: email, phone, location. */
  readonly contact: readonly string[];
  readonly links: readonly { readonly label: string; readonly url: string }[];
  readonly summary?: Bullet;
  readonly skills?: readonly { readonly name: string; readonly keywords: readonly string[] }[];
  readonly experience: readonly {
    readonly title: string;
    readonly org: string;
    readonly location?: string;
    readonly dates: string;
    readonly bullets: readonly Bullet[];
  }[];
  readonly projects?: readonly { readonly name: string; readonly url?: string; readonly bullets: readonly Bullet[] }[];
  readonly education?: readonly { readonly title: string; readonly org?: string; readonly dates?: string; readonly note?: string }[];
  readonly paper?: 'us-letter' | 'a4';
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "2025-05" → "May 2025", "2023" → "2023". */
export const formatDate = (value: string): string => {
  const m = /^(\d{4})-(\d{2})/.exec(value);
  if (!m) return value;
  const month = MONTHS[Number(m[2]) - 1];
  return month ? `${month} ${m[1]}` : (m[1] ?? value);
};

export const formatRange = (start: string | undefined, end: string | undefined): string =>
  [start ? formatDate(start) : '', end ? formatDate(end) : 'Present'].filter(Boolean).join(' – ');

/** "https://www.linkedin.com/in/x/" → "linkedin.com/in/x". */
export const displayUrl = (url: string): string => url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/+$/, '');

/** A complete, untailored resume: every fact in the profile, in profile order. */
export const resumeFromProfile = (profile: Profile): ResumeDocument => {
  const { basics } = profile;
  const location = [basics.location?.city, basics.location?.country].filter(Boolean).join(', ');
  return {
    name: basics.name,
    ...(basics.label ? { headline: basics.label } : {}),
    contact: [basics.email, ...(basics.phone ? [basics.phone] : []), ...(location ? [location] : [])],
    links: basics.links.map((l) => ({ label: displayUrl(l.url), url: l.url })),
    skills: profile.skills.map((s) => ({ name: s.name, keywords: s.keywords })),
    experience: profile.work.map((w) => ({
      title: w.position,
      org: w.company,
      ...(w.location ? { location: w.location } : {}),
      dates: formatRange(w.start, w.end),
      bullets: w.facts.map((f) => ({ text: f.text, facts: [f.id] })),
    })),
    projects: profile.projects.map((p) => ({
      name: p.name,
      ...(p.url ? { url: p.url } : {}),
      bullets: p.facts.map((f) => ({ text: f.text, facts: [f.id] })),
    })),
    education: profile.education.map((e) => ({
      title: [e.studyType, e.area].filter(Boolean).join(', ') || e.institution,
      org: e.institution,
      dates: [e.start, e.end].filter(Boolean).join(' – '),
      ...(e.note ? { note: e.note } : {}),
    })),
  };
};

/** Every bullet in the document, for the claim checker. */
export const bulletsOf = (doc: ResumeDocument): Bullet[] => [
  ...(doc.summary ? [doc.summary] : []),
  ...doc.experience.flatMap((e) => [...e.bullets]),
  ...(doc.projects ?? []).flatMap((p) => [...p.bullets]),
];

/**
 * A resume ordered for one posting: each role's bullets most relevant first (BM25 against the
 * posting's keywords), skills the posting names first, and, with `maxBullets`, the least
 * relevant bullets dropped. Every role keeps its best bullet. Nothing is reworded, so every
 * claim still rests on the facts it cites; the agent tailors wording from here.
 */
export const orderForJob = (doc: ResumeDocument, job: string, profile: Profile, maxBullets?: number): ResumeDocument => {
  type Slot = { readonly section: 'experience' | 'projects'; readonly entry: number; readonly bullet: Bullet; readonly order: number };
  const slots: Slot[] = [
    ...doc.experience.flatMap((e, entry) => e.bullets.map((bullet, i) => ({ section: 'experience' as const, entry, bullet, order: i }))),
    ...(doc.projects ?? []).flatMap((p, entry) => p.bullets.map((bullet, i) => ({ section: 'projects' as const, entry, bullet, order: i }))),
  ];
  const scores = relevance(
    slots.map((s) => s.bullet.text),
    job,
    profile,
  );
  const ranked = slots.map((slot, i) => ({ slot, score: scores[i] ?? 0 })).sort((a, b) => b.score - a.score || a.slot.order - b.slot.order);
  let keep = new Set(ranked.map((r) => r.slot));
  if (maxBullets !== undefined && slots.length > maxBullets) {
    // Each role's best bullet first, then the best of the rest.
    const best = new Map<number, Slot>();
    for (const { slot } of ranked) if (slot.section === 'experience' && !best.has(slot.entry)) best.set(slot.entry, slot);
    keep = new Set(best.values());
    for (const { slot } of ranked) {
      if (keep.size >= Math.max(maxBullets, best.size)) break;
      keep.add(slot);
    }
  }
  const pick = (section: Slot['section'], entry: number): Bullet[] =>
    ranked.filter((r) => r.slot.section === section && r.slot.entry === entry && keep.has(r.slot)).map((r) => r.slot.bullet);
  const wanted = indexText(job);
  const vocab = profileVocabulary(profile);
  const named = (keyword: string): boolean => vocab.some((t) => t.keys.includes(termKey(keyword)) && termCount(wanted, t) > 0) || termCount(wanted, parseTerm(keyword)) > 0;
  return {
    ...doc,
    experience: doc.experience.map((e, i) => ({ ...e, bullets: pick('experience', i) })),
    ...(doc.projects ? { projects: doc.projects.map((p, i) => ({ ...p, bullets: pick('projects', i) })).filter((p) => p.bullets.length > 0) } : {}),
    ...(doc.skills
      ? { skills: doc.skills.map((s) => ({ ...s, keywords: [...s.keywords.filter(named), ...s.keywords.filter((k) => !named(k))] })) }
      : {}),
  };
};
