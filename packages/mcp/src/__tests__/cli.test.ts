import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { runCli } from '../cli.js';

describe('ai-job-apply CLI', () => {
  let dir: string;
  const saved = { ...process.env };
  const write = process.stdout.write.bind(process.stdout);
  let output = '';

  beforeEach(async () => {
    dir = await mkdtemp(path.join(os.tmpdir(), 'ai-job-apply-cli-'));
    process.env.AI_JOB_APPLY_CONFIG = path.join(dir, 'config.json');
    process.env.AI_JOB_APPLY_PROFILE = path.join(dir, 'profile.yaml');
    process.env.AI_JOB_APPLY_OUTPUT_DIR = path.join(dir, 'out');
    output = '';
    process.stdout.write = ((chunk: string) => {
      output += chunk;
      return true;
    }) as typeof process.stdout.write;
  });
  afterEach(() => {
    process.stdout.write = write;
    process.env = { ...saved };
  });

  it('should create a starter profile once, then refuse to overwrite it', async () => {
    expect(await runCli(['init'])).toBe(0);
    expect(await readFile(path.join(dir, 'profile.yaml'), 'utf8')).toContain('fact ledger');
    expect(await runCli(['init'])).toBe(0);
    expect(output).toContain('already exists');
  });

  it('should check a resume and fail on unsupported claims', async () => {
    await writeFile(path.join(dir, 'profile.yaml'), await readFile(new URL('../../../../examples/alex-rivera/profile.yaml', import.meta.url), 'utf8'));
    await writeFile(path.join(dir, 'good.txt'), 'Built a dispatch agent with 14 tools. linkedin.com/in/alex-rivera');
    await writeFile(path.join(dir, 'bad.txt'), 'Built a 40-tool agent solo. linkedin.com/in/someone-else');
    expect(await runCli(['check', path.join(dir, 'good.txt')])).toBe(0);
    expect(await runCli(['check', path.join(dir, 'bad.txt')])).toBe(1);
    expect(output).toContain('3 issue(s)');
  });

  it('should render a base resume from the profile', async () => {
    await writeFile(path.join(dir, 'profile.yaml'), await readFile(new URL('../../../../examples/alex-rivera/profile.yaml', import.meta.url), 'utf8'));
    expect(await runCli(['render'])).toBe(0);
    expect((await readFile(path.join(dir, 'out', 'base', 'resume.pdf'))).subarray(0, 5).toString()).toBe('%PDF-');
  });

  it('should queue jobs, refuse duplicates, list and remove them, and write a report', async () => {
    expect(await runCli(['queue', 'add', 'https://jobs.example.com/acme/1', 'https://jobs.example.com/beta/2', '--note', 'referral'])).toBe(0);
    expect(output).toContain('queued  https://jobs.example.com/acme/1');
    expect(await runCli(['queue', 'add', 'https://jobs.example.com/acme/1'])).toBe(1);
    expect(output).toContain('already queued');
    output = '';
    expect(await runCli(['queue', 'list'])).toBe(0);
    expect(output).toContain('queued     https://jobs.example.com/beta/2  (referral)');
    expect(await runCli(['queue', 'remove', 'https://jobs.example.com/beta/2'])).toBe(0);
    output = '';
    expect(await runCli(['report', '--date', '2026-10-07'])).toBe(0);
    expect(output).toContain(path.join(dir, 'out', 'reports', '2026-10-07.md'));
  });
});
