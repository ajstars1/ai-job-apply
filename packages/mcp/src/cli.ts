import { access, copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { checkText, loadProfile, type Profile } from 'ai-job-apply-core';
import { atsCheck, formatAts, pdfText, renderChecked, resumeFromProfile } from 'ai-job-apply-render';
import { boardKey, Boards, discover, freehireBoards, hnBoards, parseBoard, searchPreferences, Seen, type BoardRef, type Match } from './discover.js';
import { followUpsDue, formatFollowUp } from './followups.js';
import { fetchJob, parseJobUrl } from './jobs.js';
import { Queue } from './queue.js';
import { updatedOn, writeReport } from './report.js';
import { configPath, loadSettings, saveSetting, SETTING_KEYS, type SettingKey } from './settings.js';
import { localDate, Tracker } from './tracker.js';

const out = (line = ''): void => {
  process.stdout.write(`${line}\n`);
};
const err = (line: string): void => {
  process.stderr.write(`${line}\n`);
};

const USAGE = `ai-job-apply: the AI that applies to jobs for you while you sleep

  ai-job-apply                     run the MCP server (stdio), for Claude Code, Cursor, …
  ai-job-apply ats <resume.pdf> [--job <url|file.txt>]
                                   read your resume the way an ATS does: text layer, contact
                                   details, headings, and keyword coverage against a posting
                                   (no profile needed)
  ai-job-apply init                create your profile (fact ledger) from a starter
  ai-job-apply check <resume.pdf|.txt|.md>
                                   check an existing resume or text against your profile
  ai-job-apply render [out.pdf]      render a resume from every fact in your profile
  ai-job-apply list                  show tracked applications
  ai-job-apply queue add <url...> [--note <text>]
                                   queue jobs to apply to (refuses ones already applied)
  ai-job-apply queue list            show queued jobs and their tracker status
  ai-job-apply queue remove <url>    drop a job from the queue
  ai-job-apply boards add <board|url...>
                                   watch company boards (ashby:acme, greenhouse:acme, lever:acme, or any board/job URL)
  ai-job-apply boards import-hn [--months N]
                                   watch every board linked from the latest HN "Who is hiring?" threads
  ai-job-apply boards import-freehire <query> [--remote] [--pages N]
                                   watch the Ashby/Greenhouse/Lever boards behind freehire.me search results
  ai-job-apply boards list|remove <board>
  ai-job-apply discover [--queue] [--limit N] [--unclear] [--preferred] [--all]
                                   find postings on watched boards that fit preferences.search;
                                   --queue adds the eligible ones (--unclear: also "check" ones);
                                   --preferred: only titles with one of your preferred words;
                                   --all: include postings earlier runs already showed
  ai-job-apply followups [--days N]  applications to nudge (default: 7 days of silence)
  ai-job-apply report [--date YYYY-MM-DD]
                                   write <outputDir>/reports/<date>.md: applied, needs you, skipped
  ai-job-apply config [set <key> <value>]
                                   keys: profile, outputDir
`;

const exists = (file: string): Promise<boolean> =>
  access(file).then(
    () => true,
    () => false,
  );

const readResumeText = async (file: string): Promise<string> => {
  if (!file.toLowerCase().endsWith('.pdf')) return readFile(file, 'utf8');
  return (await pdfText(await readFile(file))).text;
};

/** A posting's text from a supported ATS URL, or from a local file you saved it to. */
const readJob = async (source: string): Promise<string> => {
  if (parseJobUrl(source)) {
    const job = await fetchJob(source);
    return `${job.title}\n${job.description}`;
  }
  if (/^https?:\/\//i.test(source)) throw new Error('Only Ashby, Greenhouse and Lever URLs can be fetched. Save the posting as a .txt file and pass that instead.');
  return readFile(source, 'utf8');
};

const flag = (args: readonly string[], name: string): string | undefined => {
  const at = args.indexOf(name);
  return at >= 0 ? args[at + 1] : undefined;
};

export const runCli = async (args: readonly string[]): Promise<number> => {
  const [command, ...rest] = args;
  const settings = await loadSettings();
  try {
    switch (command) {
      case 'ats': {
        const file = rest.find((a, i) => !a.startsWith('--') && rest[i - 1] !== '--job');
        if (!file || !file.toLowerCase().endsWith('.pdf')) throw new Error('usage: ai-job-apply ats <resume.pdf> [--job <url|file.txt>]');
        const jobSource = flag(rest, '--job');
        const loaded = await loadProfile(settings.profile).catch(() => null);
        const profile: Profile | undefined = loaded?.ok ? loaded.profile : undefined;
        const report = await atsCheck(await readFile(file), {
          ...(profile ? { profile } : {}),
          ...(jobSource ? { job: await readJob(jobSource) } : {}),
        });
        out(formatAts(report));
        if (!jobSource) out('\nAdd --job <posting URL or .txt> to see which keywords the posting wants.');
        else if (!profile) out('\nWith a profile (`ai-job-apply init`), missing keywords are split into ones your record supports and real gaps.');
        return report.issues.some((i) => i.severity === 'error') ? 1 : 0;
      }
      case 'followups': {
        const days = Number(flag(rest, '--days') ?? 7);
        if (!Number.isInteger(days) || days < 1) throw new Error('usage: ai-job-apply followups [--days N]');
        const due = followUpsDue(await Tracker.in(settings.outputDir).list(), localDate(new Date()), days);
        if (due.length === 0) out(`Nothing due: every open application was sent or nudged less than ${days} days ago.`);
        for (const f of due) out(formatFollowUp(f));
        return 0;
      }
      case 'init': {
        if ((await exists(settings.profile)) && !rest.includes('--force')) {
          out(`A profile already exists at ${settings.profile} (use --force to replace it).`);
          return 0;
        }
        await mkdir(path.dirname(settings.profile), { recursive: true });
        await copyFile(new URL('../assets/profile.starter.yaml', import.meta.url), settings.profile);
        out(`Created ${settings.profile}. Fill in your facts, each with a source, then run \`ai-job-apply check <your-resume.pdf>\`.`);
        return 0;
      }
      case 'check': {
        const file = rest[0];
        if (!file) throw new Error('usage: ai-job-apply check <resume.pdf|.txt|.md>');
        const loaded = await loadProfile(settings.profile);
        if (!loaded.ok) throw new Error(`Profile ${settings.profile}:\n${loaded.errors.join('\n')}`);
        const issues = checkText(loaded.profile, await readResumeText(file));
        if (issues.length === 0) {
          out(`✓ ${path.basename(file)}: every number, scope word and link is supported by your profile.`);
          return 0;
        }
        out(`✗ ${path.basename(file)}: ${issues.length} issue(s)`);
        for (const i of issues) out(`  ${i.code.padEnd(7)} ${i.message}`);
        out('\nFix the resume, or add the missing fact (with its source) to your profile.');
        return 1;
      }
      case 'render': {
        const loaded = await loadProfile(settings.profile);
        if (!loaded.ok) throw new Error(`Profile ${settings.profile}:\n${loaded.errors.join('\n')}`);
        const target = rest[0] ? path.resolve(rest[0]) : path.join(settings.outputDir, 'base', 'resume.pdf');
        const result = await renderChecked(loaded.profile, resumeFromProfile(loaded.profile));
        for (const i of result.issues) out(`  ${i.severity}/${i.code}: ${i.message}`);
        if (!result.pdf) return 1;
        await mkdir(path.dirname(target), { recursive: true });
        await writeFile(target, result.pdf);
        out(`Rendered ${result.pages} page(s): ${target}`);
        return 0;
      }
      case 'list': {
        const all = await Tracker.in(settings.outputDir).list();
        if (all.length === 0) out('No applications recorded yet.');
        for (const a of all) out(`${a.status.padEnd(10)} ${a.company}, ${a.role}${a.appliedAt ? ` (applied ${a.appliedAt})` : ''}`);
        return 0;
      }
      case 'queue': {
        const [verb, ...items] = rest;
        const queue = Queue.in(settings.outputDir);
        const tracker = Tracker.in(settings.outputDir);
        if (verb === 'add') {
          const at = items.indexOf('--note');
          const note = at >= 0 ? items[at + 1] : undefined;
          const urls = at >= 0 ? [...items.slice(0, at), ...items.slice(at + 2)] : items;
          if (urls.length === 0) throw new Error('usage: ai-job-apply queue add <url...> [--note <text>]');
          const result = await queue.add(urls, tracker, note);
          for (const url of result.added) out(`queued  ${url}`);
          for (const r of result.refused) out(`refused ${r.url}: ${r.reason}`);
          return result.added.length > 0 || result.refused.length === 0 ? 0 : 1;
        }
        if (verb === 'remove') {
          const url = items[0];
          if (!url) throw new Error('usage: ai-job-apply queue remove <url>');
          const removed = await queue.remove(url);
          out(removed ? `removed ${url}` : `${url} is not queued`);
          return removed ? 0 : 1;
        }
        if (verb === 'list' || verb === undefined) {
          const jobs = await queue.list();
          if (jobs.length === 0) out('The queue is empty. Add jobs with `ai-job-apply queue add <url>`.');
          for (const job of jobs) {
            const tracked = await tracker.find(job.url);
            out(`${(tracked?.status ?? 'queued').padEnd(10)} ${job.url}${job.note ? `  (${job.note})` : ''}`);
          }
          return 0;
        }
        throw new Error('usage: ai-job-apply queue add|list|remove');
      }
      case 'boards': {
        const [verb, ...items] = rest;
        const boards = Boards.in(settings.outputDir);
        if (verb === 'add') {
          const refs = items.map((i) => [i, parseBoard(i)] as const);
          for (const [i, ref] of refs) if (!ref) out(`refused ${i}: not an Ashby, Greenhouse or Lever board`);
          const added = await boards.add(refs.flatMap(([, r]) => (r ? [r] : [])), 'manual');
          for (const b of added) out(`watching ${boardKey(b)}`);
          if (added.length === 0) out('No new boards.');
          return 0;
        }
        if (verb === 'import-hn') {
          const at = rest.indexOf('--months');
          const months = at >= 0 ? Number(rest[at + 1]) : 1;
          if (!Number.isInteger(months) || months < 1 || months > 6) throw new Error('usage: ai-job-apply boards import-hn [--months 1-6]');
          for (const thread of await hnBoards(months)) {
            const added = await boards.add(thread.boards, `hn:${thread.thread}`);
            out(`${thread.title}: ${thread.boards.length} boards linked, ${added.length} new`);
          }
          return 0;
        }
        if (verb === 'import-freehire') {
          const query = items.filter((i, n) => !i.startsWith('--') && items[n - 1] !== '--pages').join(' ');
          if (!query) throw new Error('usage: ai-job-apply boards import-freehire <query> [--remote] [--pages N]');
          const pages = Number(flag(items, '--pages') ?? 3);
          const found = await freehireBoards(query, { remote: items.includes('--remote'), pages });
          const added = await boards.add(found.boards, `freehire:${query}`);
          out(`freehire "${query}": ${found.postings} postings, ${found.boards.length} Ashby/Greenhouse/Lever boards, ${added.length} new`);
          return 0;
        }
        if (verb === 'remove') {
          const ref = items[0] ? parseBoard(items[0]) : null;
          if (!ref) throw new Error('usage: ai-job-apply boards remove <board>');
          const removed = await boards.remove(ref);
          out(removed ? `stopped watching ${boardKey(ref)}` : `${boardKey(ref)} is not watched`);
          return removed ? 0 : 1;
        }
        if (verb === 'list' || verb === undefined) {
          const all = await boards.list();
          if (all.length === 0) out('No boards watched. Add some with `ai-job-apply boards add` or `ai-job-apply boards import-hn`.');
          for (const b of all) out(`${boardKey(b).padEnd(36)} ${b.source}`);
          return 0;
        }
        throw new Error('usage: ai-job-apply boards add|import-hn|list|remove');
      }
      case 'discover': {
        const loaded = await loadProfile(settings.profile);
        if (!loaded.ok) throw new Error(`Profile ${settings.profile}:\n${loaded.errors.join('\n')}`);
        const prefs = searchPreferences(loaded.profile);
        if (!prefs) throw new Error('Add preferences.search (titles, exclude, prefer, regions) to your profile first. See the README.');
        const watched: BoardRef[] = await Boards.in(settings.outputDir).list();
        if (watched.length === 0) throw new Error('No boards watched. Add some with `ai-job-apply boards add` or `ai-job-apply boards import-hn`.');
        const at = rest.indexOf('--limit');
        const limit = at >= 0 ? Number(rest[at + 1]) : 20;
        if (!Number.isInteger(limit) || limit < 1) throw new Error('usage: ai-job-apply discover [--queue] [--limit N] [--unclear] [--preferred] [--all]');
        const seenStore = Seen.in(settings.outputDir);
        const queue = Queue.in(settings.outputDir);
        const tracker = Tracker.in(settings.outputDir);
        const result = await discover({ boards: watched, prefs, tracker, queue, profile: loaded.profile, seen: await seenStore.load() });
        const shown = result.matches
          .filter((m) => rest.includes('--all') || m.isNew)
          .filter((m) => !rest.includes('--preferred') || m.preferred.length > 0)
          .slice(0, limit);
        const d = result.dropped;
        out(`${result.boards} boards, ${result.listings} postings. Dropped: ${d.company} skipped company, ${d.title} title, ${d.location} location, ${d.age} too old, ${d.pay} under your pay floor, ${d.tracked} already tracked or queued.`);
        for (const e of result.errors) out(`  board ${e.board}: ${e.message}`);
        if (shown.length === 0) out('Nothing new.');
        const line = (m: Match): string =>
          `${m.verdict === 'eligible' ? '✓' : '?'} ${m.listing.title} · ${m.listing.company} · ${m.listing.location || 'location not stated'}${m.fit !== null ? ` · fit ${m.fit}% of ${m.keywords} keywords` : ''}\n    ${m.reasons.join('; ')}${m.gaps.length ? `\n    gaps: ${m.gaps.join(', ')}` : ''}\n    ${m.listing.url}`;
        for (const m of shown) out(line(m));
        if (rest.includes('--queue')) {
          const picks = shown.filter((m) => m.verdict === 'eligible' || rest.includes('--unclear'));
          const added = await queue.add(
            picks.map((m) => m.listing.url),
            tracker,
            'discovered',
          );
          out(`\nQueued ${added.added.length} job(s).${picks.length < shown.length ? ` ${shown.length - picks.length} marked ? need a look first (or rerun with --unclear).` : ''}`);
        }
        await seenStore.mark(shown.map((m) => m.listing.url));
        return 0;
      }
      case 'report': {
        const at = rest.indexOf('--date');
        const date = at >= 0 ? rest[at + 1] : localDate(new Date());
        if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('usage: ai-job-apply report [--date YYYY-MM-DD]');
        const all = await Tracker.in(settings.outputDir).list();
        const applications = updatedOn(all, date);
        const file = await writeReport(settings.outputDir, { date, applications, followUps: followUpsDue(all, date) });
        out(`${applications.length} application(s) updated on ${date}: ${file}`);
        return 0;
      }
      case 'config': {
        const [verb, key, value] = rest;
        if (verb === 'set') {
          if (!(SETTING_KEYS as readonly string[]).includes(key ?? '') || !value) throw new Error(`usage: ai-job-apply config set <${SETTING_KEYS.join('|')}> <value>`);
          out(`${key} = ${await saveSetting(key as SettingKey, value)}`);
          return 0;
        }
        out(`config file: ${configPath()}`);
        out(`profile:     ${settings.profile}`);
        out(`outputDir:   ${settings.outputDir}`);
        return 0;
      }
      default:
        out(USAGE);
        return command === 'help' || command === '--help' ? 0 : 1;
    }
  } catch (error) {
    err(error instanceof Error ? error.message : String(error));
    return 1;
  }
};
