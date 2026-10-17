# Security policy

## Reporting a vulnerability

Please report security issues privately through [GitHub security advisories](https://github.com/ajstars1/ai-job-apply/security/advisories/new), not in public issues. You'll get a reply within a few days.

## What's in scope

- **Prompt injection.** Job postings, board listings and emails are untrusted text. The tools wrap them in `untrusted="true"` blocks and neutralise any tag inside them. A way for that text to escape its block, or to make the tools act on instructions inside it, is a vulnerability.
- **The truth rule.** Any input that makes `resume_render` produce a PDF with a claim the cited facts don't support.
- **Local files.** Path traversal through slugs or settings, or writes outside the configured output folder.
- **Network.** Requests to hosts other than the public job-board APIs (Ashby, Greenhouse, Lever, Hacker News Algolia, freehire.me) that a command is documented to call.

## How your data is handled

Your profile, resumes, tracker, inbox state and settings are plain files on your machine (`~/.ai-job-apply/` by default). ai-job-apply has no server and sends nothing anywhere except requests to the public job-board APIs above. Your mailbox is read by your own agent's mail tool, never by ai-job-apply.
