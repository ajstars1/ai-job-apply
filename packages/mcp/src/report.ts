import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { formatFollowUp, type FollowUp } from './followups.js';
import { localDate, type Application } from './tracker.js';

/** The newest note line: the reason the last run left. */
const lastNote = (a: Application): string => a.notes.split('\n').filter(Boolean).at(-1) ?? '';

/** What a person should do about a job an unattended run couldn't finish. */
export const nextStep = (a: Application): string => {
  const reason = lastNote(a).toLowerCase();
  const resume = a.resume ? ` The tailored resume is ready: \`${a.resume}\`.` : '';
  if (reason.includes('captcha')) return `Open ${a.url}, fill the form, solve the CAPTCHA and submit.${resume}`;
  if (/submi\w* (unknown|unconfirmed|timed out)|could not confirm|couldn't confirm/.test(reason)) {
    return `Check your email and ${a.url} for a confirmation before doing anything: the form may already have been sent. Never re-submit blindly.`;
  }
  if (reason.includes('question')) {
    return `Add a sourced answer for that question to the \`answers\` section of your profile, then \`ai-job-apply queue add ${a.url}\` and run again (or apply by hand).${resume}`;
  }
  if (reason.includes('login') || reason.includes('sign in') || reason.includes('account')) return `Log in on ${a.url} yourself, then apply by hand or queue it again.${resume}`;
  return `Read the run log, then finish at ${a.url} or queue it again.${resume}`;
};

export interface ReportInput {
  /** Heading date (YYYY-MM-DD). */
  readonly date: string;
  readonly applications: readonly Application[];
  /** Optional per-URL log paths from a run. */
  readonly logs?: ReadonlyMap<string, string>;
  /** Jobs still queued and not attempted (e.g. the run hit its limit). */
  readonly remaining?: number;
  /** Earlier applications due a follow-up. */
  readonly followUps?: readonly FollowUp[];
}

export const buildReport = ({ date, applications, logs, remaining, followUps = [] }: ReportInput): string => {
  const by = (status: Application['status']) => applications.filter((a) => a.status === status);
  const applied = by('applied');
  const needsYou = by('needs_you');
  const skipped = by('skipped');
  const log = (a: Application): string => {
    const file = logs?.get(a.url);
    return file ? ` · log: \`${file}\`` : '';
  };
  const lines = [
    `# ai-job-apply report: ${date}`,
    '',
    `Applied ${applied.length} · needs you ${needsYou.length} · skipped ${skipped.length}${remaining ? ` · still queued ${remaining}` : ''}`,
    '',
    `## Applied (${applied.length})`,
    '',
    ...(applied.length
      ? applied.map((a) => `- **${a.company}**, ${a.role} (${a.appliedAt ?? date}): ${lastNote(a) || 'confirmed by the site'}${a.resume ? ` · resume \`${a.resume}\`` : ''}${log(a)}\n  ${a.url}`)
      : ['Nothing applied.']),
    '',
    `## Needs you (${needsYou.length})`,
    '',
    ...(needsYou.length ? needsYou.map((a) => `- **${a.company}**, ${a.role}: ${lastNote(a) || 'no reason recorded'}${log(a)}\n  Next: ${nextStep(a)}`) : ['Nothing waiting on you.']),
    '',
    `## Skipped (${skipped.length})`,
    '',
    ...(skipped.length ? skipped.map((a) => `- **${a.company}**, ${a.role}: ${lastNote(a) || 'no reason recorded'}${log(a)}\n  ${a.url}`) : ['Nothing skipped.']),
    '',
    ...(followUps.length ? [`## Follow-ups due (${followUps.length})`, '', ...followUps.map((f) => `- ${formatFollowUp(f)}`), ''] : []),
    'Follow up on applied jobs in about a week. Send any outreach notes yourself.',
    '',
  ];
  return lines.join('\n');
};

/** Applications updated on a local calendar day. */
export const updatedOn = (applications: readonly Application[], date: string): Application[] =>
  applications.filter((a) => localDate(new Date(a.updatedAt)) === date);

export const writeReport = async (outputDir: string, input: ReportInput): Promise<string> => {
  const dir = path.join(outputDir, 'reports');
  await mkdir(dir, { recursive: true });
  const file = path.join(dir, `${input.date}.md`);
  await writeFile(file, buildReport(input));
  return file;
};
