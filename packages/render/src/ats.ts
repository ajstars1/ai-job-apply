import { keywordCoverage, type Coverage, type Profile } from 'ai-job-apply-core';
import { extractText, getDocumentProxy } from 'unpdf';
import type { ResumeDocument } from './document.js';

/**
 * What an applicant tracking system sees: the PDF's text layer, not the page. A resume can
 * look right and still extract as garbage (icon glyphs where the email should be, columns
 * read across), so the rendered file itself is checked.
 */

export type AtsCode = 'ats_text' | 'ats_glyphs' | 'ats_contact' | 'ats_order' | 'ats_sections';

export interface AtsIssue {
  readonly severity: 'error' | 'warning';
  readonly code: AtsCode;
  readonly message: string;
}

export interface AtsReport {
  readonly pages: number;
  /** Characters in the text layer. */
  readonly chars: number;
  readonly issues: readonly AtsIssue[];
  /** Keyword coverage against a posting, when one was given. */
  readonly coverage: Coverage | null;
  /** Coverage was split using a profile (addable vs gaps); without one, everything missing is just missing. */
  readonly profiled: boolean;
  /** The extracted text, for callers that want to inspect it. */
  readonly text: string;
}

export const pdfText = async (pdf: Uint8Array): Promise<{ text: string; pages: number }> => {
  const doc = await getDocumentProxy(new Uint8Array(pdf));
  const { totalPages, text } = await extractText(doc, { mergePages: true });
  return { text, pages: totalPages };
};

const squash = (s: string): string => s.toLowerCase().replace(/\s+/g, ' ');
const digits = (s: string): string => s.replace(/\D/g, '');
const EMAIL = /[\w.+-]+@[\w-]+\.[\w.-]+/;

export interface AtsOptions {
  /** The document that was rendered: its contact details and order are verified in the text. */
  readonly document?: ResumeDocument;
  /** Without a document, contact details are looked up from the profile's basics. */
  readonly profile?: Profile;
  /** The posting's text, for keyword coverage. */
  readonly job?: string;
}

export const atsCheck = async (pdf: Uint8Array, options: AtsOptions = {}): Promise<AtsReport> => {
  const { text, pages } = await pdfText(pdf);
  const flat = squash(text);
  const issues: AtsIssue[] = [];
  const chars = text.replace(/\s/g, '').length;
  if (chars < 200) {
    issues.push({ severity: 'error', code: 'ats_text', message: `only ${chars} characters of text: an ATS will read this as blank (image or scanned PDF?)` });
  }
  const bad = (text.match(/[\uFFFD\uE000-\uF8FF]/g) ?? []).length;
  if (bad > 0) issues.push({ severity: 'warning', code: 'ats_glyphs', message: `${bad} character(s) extract as unreadable glyphs (icon fonts or missing Unicode maps)` });

  const doc = options.document;
  const name = doc?.name ?? options.profile?.basics.name;
  const contact = doc?.contact ?? [options.profile?.basics.email, options.profile?.basics.phone].filter((c): c is string => Boolean(c));
  if (name && !flat.includes(squash(name))) issues.push({ severity: 'error', code: 'ats_contact', message: `your name "${name}" is not in the text layer` });
  for (const item of contact) {
    const found = /\d{6,}/.test(digits(item)) && !EMAIL.test(item) ? digits(text).includes(digits(item).slice(-8)) : flat.includes(squash(item));
    if (!found) issues.push({ severity: 'error', code: 'ats_contact', message: `"${item}" is not readable as text: an ATS can't contact you through it` });
  }
  if (!doc && !options.profile && !EMAIL.test(text)) issues.push({ severity: 'warning', code: 'ats_contact', message: 'no email address in the text layer' });

  if (doc) {
    // Employers in document order should extract in the same order (no column interleaving).
    let last = -1;
    for (const job of doc.experience) {
      const org = squash(job.org);
      const at = flat.indexOf(org, last + 1);
      if (at < 0) {
        const message = flat.includes(org) ? `"${job.org}" extracts out of order: the layout may be read in the wrong sequence` : `"${job.org}" is not in the text layer`;
        issues.push({ severity: 'warning', code: 'ats_order', message });
        break;
      }
      last = at;
    }
  }
  const missing = ['experience', 'education', 'skills'].filter((h) => !flat.includes(h));
  if (missing.length > 0) issues.push({ severity: 'warning', code: 'ats_sections', message: `no standard heading for ${missing.join(', ')}: ATS parsers look for these words` });

  const coverage = options.job ? keywordCoverage(options.job, text, options.profile) : null;
  return { pages, chars, issues, coverage, text, profiled: options.profile !== undefined };
};

/** A compact summary for an agent or a terminal: a few lines, no extracted text. */
export const formatAts = (report: AtsReport): string => {
  const lines = [`ATS: ${report.pages} page(s), ${report.chars} characters of text${report.issues.length ? '' : ', contact details and section order readable'}`];
  for (const i of report.issues) lines.push(`- [${i.severity}/${i.code}] ${i.message}`);
  const c = report.coverage;
  if (c) {
    const total = c.covered.length + c.addable.length + c.gaps.length;
    lines.push(`Keywords: ${Math.round(c.score * 100)}% of the posting's weight (${c.covered.length}/${total} terms)`);
    if (c.addable.length) lines.push(`Add (your profile supports them): ${c.addable.join(', ')}`);
    if (c.gaps.length) lines.push(report.profiled ? `Gaps (not in your profile, don't claim): ${c.gaps.join(', ')}` : `Missing from your resume (add only what you've really done): ${c.gaps.join(', ')}`);
  }
  return lines.join('\n');
};
