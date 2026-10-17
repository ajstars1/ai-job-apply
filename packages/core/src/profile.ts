import { readFile } from 'node:fs/promises';
import { parse } from 'yaml';
import { z } from 'zod';

/**
 * A fact is the only thing a resume or an application answer may say about you.
 * It carries where it comes from, so a reviewer (or you, six months later) can check it.
 */
const Fact = z.object({
  id: z.string().regex(/^[a-z0-9][a-z0-9-]*$/, 'fact ids are lowercase words joined by dashes'),
  text: z.string().min(1),
  /** Evidence: a repo path, a document, a link, or "confirmed by me". */
  source: z.string().min(1),
  /** Date you last confirmed it (YYYY-MM-DD). */
  confirmed: z.string().optional(),
});

const Link = z.object({ label: z.string(), url: z.string().url() });

const Basics = z.object({
  name: z.string().min(1),
  label: z.string().optional(),
  email: z.string().email(),
  phone: z.string().optional(),
  location: z.object({ city: z.string().optional(), region: z.string().optional(), country: z.string().optional() }).optional(),
  links: z.array(Link).default([]),
});

const Work = z.object({
  id: z.string(),
  company: z.string(),
  position: z.string(),
  start: z.string(),
  end: z.string().optional(),
  location: z.string().optional(),
  summary: z.string().optional(),
  facts: z.array(Fact).default([]),
});

const Project = z.object({
  id: z.string(),
  name: z.string(),
  url: z.string().url().optional(),
  facts: z.array(Fact).default([]),
});

const Education = z.object({
  id: z.string(),
  institution: z.string(),
  studyType: z.string().optional(),
  area: z.string().optional(),
  start: z.string().optional(),
  end: z.string().optional(),
  note: z.string().optional(),
  facts: z.array(Fact).default([]),
});

const Preferences = z
  .object({
    remoteOnly: z.boolean().optional(),
    locations: z.array(z.string()).optional(),
    salaryFloor: z.array(z.object({ currency: z.string(), amount: z.number(), period: z.enum(['year', 'month', 'hour']) })).optional(),
    startDate: z.string().optional(),
    workAuthorization: z.array(z.object({ country: z.string(), authorized: z.boolean(), needsSponsorship: z.boolean() })).optional(),
    /** What job discovery looks for. Matching is case-insensitive on whole words. */
    search: z
      .object({
        /** A title must contain one of these ("engineer", "AI engineer"). */
        titles: z.array(z.string().min(1)).min(1),
        /** A title containing any of these is dropped ("manager", "intern"). */
        exclude: z.array(z.string().min(1)).default([]),
        /** Words that rank a title higher ("AI", "agent", "LLM"). */
        prefer: z.array(z.string().min(1)).default([]),
        /** Places a remote job may be limited to, besides countries you're authorized in ("APAC", "Asia"). */
        regions: z.array(z.string().min(1)).default([]),
        /** Companies to never apply to, by board slug or company name (e.g. their policy forbids AI help). */
        skipCompanies: z.array(z.string().min(1)).default([]),
        /** Ignore postings published longer ago than this. */
        maxAgeDays: z.number().int().positive().default(60),
      })
      .optional(),
  })
  .optional();

/**
 * A standard form answer (notice period, work authorization, compensation…). Like a fact, it
 * says where it comes from. A bare string is accepted as shorthand for something you state
 * yourself, so older profiles keep working.
 */
const Answer = z.union([
  z.string().min(1).transform((text) => ({ text, source: 'stated by me' })),
  z.object({ text: z.string().min(1), source: z.string().min(1), confirmed: z.string().optional() }),
]);

export const ProfileSchema = z
  .object({
    basics: Basics,
    work: z.array(Work).default([]),
    projects: z.array(Project).default([]),
    education: z.array(Education).default([]),
    skills: z.array(z.object({ name: z.string(), keywords: z.array(z.string()) })).default([]),
    preferences: Preferences,
    /** Standard screening answers, keyed by a short slug (their id). */
    answers: z.record(z.string().regex(/^[a-z0-9][a-z0-9-]*$/, 'answer ids are lowercase words joined by dashes'), Answer).default({}),
  })
  .superRefine((profile, ctx) => {
    const seen = new Set<string>();
    for (const fact of allFacts(profile)) {
      if (seen.has(fact.id)) ctx.addIssue({ code: 'custom', message: `duplicate fact id "${fact.id}"` });
      seen.add(fact.id);
    }
  });

export type Profile = z.infer<typeof ProfileSchema>;
export type FactRecord = z.infer<typeof Fact>;
export type AnswerRecord = z.infer<typeof Answer>;

/** Answers can be cited like facts, as `answer:<id>`. */
export const ANSWER_PREFIX = 'answer:';

type FactHolder = { readonly facts: readonly FactRecord[] };
const holders = (p: { work: FactHolder[]; projects: FactHolder[]; education: FactHolder[] }): FactHolder[] => [...p.work, ...p.projects, ...p.education];

export const allFacts = (profile: { work: FactHolder[]; projects: FactHolder[]; education: FactHolder[] }): FactRecord[] =>
  holders(profile).flatMap((h) => [...h.facts]);

export type ProfileResult = { ok: true; profile: Profile } | { ok: false; errors: string[] };

export const parseProfile = (source: string): ProfileResult => {
  let data: unknown;
  try {
    data = parse(source);
  } catch (error) {
    return { ok: false, errors: [`not valid YAML: ${error instanceof Error ? error.message : String(error)}`] };
  }
  const result = ProfileSchema.safeParse(data);
  if (result.success) return { ok: true, profile: result.data };
  return { ok: false, errors: result.error.issues.map((i) => `${i.path.join('.') || '(root)'}: ${i.message}`) };
};

export const loadProfile = async (file: string): Promise<ProfileResult> => parseProfile(await readFile(file, 'utf8'));
