import { readFile } from 'node:fs/promises';
import { checkBullets, checkText, type Issue, type Profile } from 'ai-job-apply-core';
import { NodeCompiler } from '@myriaddreamin/typst-ts-node-compiler';
import { bulletsOf, displayUrl, type ResumeDocument } from './document.js';

export type Template = 'classic';

export interface RenderOptions {
  readonly template?: Template;
  /** Resumes longer than this are reported. Default 1. */
  readonly maxPages?: number;
}

export type RenderIssue = Issue | { readonly severity: 'error' | 'warning'; readonly code: 'too_long' | 'typst'; readonly message: string; readonly excerpt: string };

export interface RenderResult {
  /** Present only when the document passed every check. */
  readonly pdf: Buffer | null;
  readonly pages: number;
  readonly issues: readonly RenderIssue[];
}

let compiler: NodeCompiler | null = null;
const getCompiler = (): NodeCompiler => (compiler ??= NodeCompiler.create());

const templateSource = (template: Template): Promise<string> => readFile(new URL(`../templates/${template}.typ`, import.meta.url), 'utf8');

/**
 * Everything the profile must vouch for before a resume is rendered: each bullet against
 * its cited facts, and the header (name, contact, links) against the profile's basics.
 */
export const checkResume = (profile: Profile, doc: ResumeDocument): Issue[] => {
  const issues = checkBullets(profile, bulletsOf(doc));
  const header = [doc.name, ...doc.contact, ...doc.links.map((l) => `${l.url} ${displayUrl(l.url)}`)].join('\n');
  // Contact details from the text scan; links are checked exactly below (once each).
  issues.push(...checkText(profile, header).filter((i) => i.code === 'contact'));
  if (doc.name !== profile.basics.name) {
    issues.push({ severity: 'error', code: 'contact', message: `name "${doc.name}" doesn't match the profile ("${profile.basics.name}")`, excerpt: doc.name });
  }
  const known = new Set(profile.basics.links.map((l) => l.url));
  for (const link of doc.links) {
    if (!known.has(link.url)) issues.push({ severity: 'error', code: 'link', message: `${link.url} is not one of your profile links`, excerpt: link.url });
  }
  return issues;
};

/** Typeset a document. No checks: use renderChecked unless you know why you shouldn't. */
export const renderUnchecked = async (doc: ResumeDocument, options: RenderOptions = {}): Promise<{ pdf: Buffer; pages: number }> => {
  const c = getCompiler();
  const args = { mainFileContent: await templateSource(options.template ?? 'classic'), inputs: { resume: JSON.stringify(doc) } };
  const compiled = c.compile(args);
  const result = compiled.result;
  if (!result) {
    const error = compiled.takeError();
    const detail = error ? JSON.stringify(c.fetchDiagnostics(error)) : 'unknown error';
    throw new Error(`Typst failed: ${detail}`);
  }
  return { pdf: c.pdf(result), pages: result.numOfPages };
};

/**
 * Check, then render. A document with any error-level claim issue is not rendered at all:
 * ai-job-apply never produces a PDF that says something the profile doesn't support.
 */
export const renderChecked = async (profile: Profile, doc: ResumeDocument, options: RenderOptions = {}): Promise<RenderResult> => {
  const issues: RenderIssue[] = checkResume(profile, doc);
  if (issues.some((i) => i.severity === 'error')) return { pdf: null, pages: 0, issues };
  let rendered: { pdf: Buffer; pages: number };
  try {
    rendered = await renderUnchecked(doc, options);
  } catch (error) {
    return { pdf: null, pages: 0, issues: [...issues, { severity: 'error', code: 'typst', message: error instanceof Error ? error.message : String(error), excerpt: '' }] };
  }
  const maxPages = options.maxPages ?? 1;
  if (rendered.pages > maxPages) {
    issues.push({ severity: 'warning', code: 'too_long', message: `${rendered.pages} pages; the target is ${maxPages}. Drop or shorten bullets.`, excerpt: '' });
  }
  return { pdf: rendered.pdf, pages: rendered.pages, issues };
};
