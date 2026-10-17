import type { Application } from './tracker.js';

/**
 * Follow-ups: applications still waiting on the employer once enough days have passed since
 * you last heard nothing. Two nudges at most; after that, silence is an answer.
 */

export interface FollowUp {
  readonly application: Application;
  /** Days since you applied or last followed up. */
  readonly waited: number;
  /** 1 for the first nudge, 2 for the last. */
  readonly nudge: number;
}

const DAY = 86_400_000;
const dayNumber = (date: string): number => Math.floor(Date.parse(`${date}T00:00:00Z`) / DAY);

export const followUpsDue = (applications: readonly Application[], today: string, days = 7, max = 2): FollowUp[] =>
  applications
    .filter((a) => a.status === 'applied' && a.appliedAt)
    .map((a) => {
      const sent = a.followUps ?? [];
      const last = sent.at(-1) ?? a.appliedAt!;
      return { application: a, waited: dayNumber(today) - dayNumber(last), nudge: sent.length + 1 };
    })
    .filter((f) => f.nudge <= max && f.waited >= days)
    .sort((a, b) => b.waited - a.waited);

export const formatFollowUp = (f: FollowUp): string => {
  const a = f.application;
  const kind = f.nudge === 1 ? 'first follow-up' : 'last follow-up';
  return `${a.company}, ${a.role}: ${kind}, ${f.waited} days since ${f.nudge === 1 ? `you applied (${a.appliedAt})` : 'your last one'} · ${a.url}`;
};
