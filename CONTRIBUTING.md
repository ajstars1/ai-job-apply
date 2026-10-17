# Contributing to ai-job-apply

Thanks for helping job seekers apply honestly. Issues and pull requests are welcome.

## Setup

```bash
git clone https://github.com/ajstars1/ai-job-apply && cd ai-job-apply
npm install && npm run build && npm run typecheck && npm test
```

Node 22 or newer. The workspace has three packages:

| Package | Folder | What it holds |
|---|---|---|
| `ai-job-apply-core` | `packages/core` | Profile schema, claim checker, keyword matching (BM25) |
| `ai-job-apply-render` | `packages/render` | Typst rendering and the ATS read-back |
| `ai-job-apply` | `packages/mcp` | MCP server, CLI, discovery, tracker, inbox and follow-ups |

## Good first contributions

- **Lexicon terms for your field** in `packages/core/src/terms.ts` (`LEXICON`). Add the skill with its spelling variants after `|`. Leave out words postings use in passing ("testing", "mobile"): they create false gaps.
- **ATS adapters** (Workday, SmartRecruiters, Workable) next to the Ashby, Greenhouse and Lever ones in `packages/mcp/src/jobs.ts` and `discover.ts`. Public, unauthenticated APIs only.
- **Email patterns** for outcomes the inbox classifier misses, in `packages/mcp/src/inbox.ts`, with a test.
- **Translations** of the README in `docs/readme/`.

## Ground rules

1. **The truth rule is not negotiable.** No change may let the tools add a claim the profile's facts don't support, or loosen the checker to pass a resume. If the checker is wrong, fix the checker with a test that shows the false positive.
2. **No LinkedIn or Indeed automation**, no CAPTCHA solving, no scraping behind logins.
3. **Tests use fictional people and companies** (Alex Rivera, Acme, Northwind). Never commit a real profile, resume or tracker.
4. **Mechanical work stays mechanical.** If something can be done with code instead of the user's LLM (ranking, matching, parsing), do it in code: it's faster and costs users nothing.
5. TypeScript strict, no `any`. Tests with vitest next to the code (`src/__tests__`). Conventional commits (`feat:`, `fix:`, `docs:`, `chore:`).

## Pull requests

Keep them focused, describe the user-visible change, and include tests. CI runs on Linux, macOS and Windows with Node 22 and 24.
