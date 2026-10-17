import { mkdtemp } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { Queue } from '../queue.js';
import { Tracker } from '../tracker.js';

describe('Queue', () => {
  let dir: string;
  let queue: Queue;
  let tracker: Tracker;

  beforeEach(async () => {
    dir = await mkdtemp(path.join(os.tmpdir(), 'ai-job-apply-queue-'));
    queue = Queue.in(dir);
    tracker = Tracker.in(dir);
  });

  it('should add jobs once, with an optional note', async () => {
    const first = await queue.add(['https://jobs.example.com/acme/1', 'https://jobs.example.com/beta/2'], tracker, 'from the newsletter');
    expect(first.added).toHaveLength(2);
    const again = await queue.add(['https://jobs.example.com/acme/1/application'], tracker);
    expect(again).toEqual({ added: [], refused: [{ url: 'https://jobs.example.com/acme/1/application', reason: 'already queued' }] });
    expect(await queue.list()).toMatchObject([{ url: 'https://jobs.example.com/acme/1', note: 'from the newsletter' }, { url: 'https://jobs.example.com/beta/2' }]);
  });

  it('should refuse jobs already applied to, and things that are not URLs', async () => {
    await tracker.record({ company: 'Acme', role: 'Engineer', url: 'https://jobs.example.com/acme/1', status: 'applied' }, new Date('2026-10-07T10:00:00'));
    const result = await queue.add(['https://jobs.example.com/acme/1', 'not a url', 'ftp://jobs.example.com/x'], tracker);
    expect(result.added).toEqual([]);
    expect(result.refused.map((r) => r.reason)).toEqual(['already applied on 2026-10-07', 'not an http(s) URL', 'not an http(s) URL']);
  });

  it('should remove a job however its URL is written', async () => {
    await queue.add(['https://jobs.example.com/acme/1'], tracker);
    expect(await queue.remove('https://jobs.example.com/acme/1/')).toBe(true);
    expect(await queue.remove('https://jobs.example.com/acme/1')).toBe(false);
    expect(await queue.list()).toEqual([]);
  });
});
