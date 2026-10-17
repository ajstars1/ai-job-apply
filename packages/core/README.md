# ai-job-apply

**Truthful job applications, end to end.** ai-job-apply tailors your resume from a sourced fact ledger, refuses claims your record doesn't support, and applies through your own browser with [pilot-browser](https://github.com/ajstars1/pilot-browser). MCP-native: your own agent (Claude Code, Cursor…) does the thinking.

> **Status: early scaffold.** The fact ledger and claim checker work; rendering, the MCP server and the apply flow are next. See the [plan](#roadmap).

## Why

Auto-apply tools optimise volume, and inflated resumes get people burned in interviews. ai-job-apply's promise is narrow and checkable: **it cannot say anything about you that your ledger doesn't support.**

- **Fact ledger.** Your profile is YAML in the [JSON Resume](https://jsonresume.org) spirit, but every bullet is a *fact* with an `id` and a `source` (a repo path, a document, "confirmed by me").
- **Claim checker.** Tailored bullets must cite their facts. Numbers, units ("14-tool" ≠ "20-tool"), scope words ("solo", "led", "single-handedly") and links/contact details are checked mechanically.
- **Your browser.** Applying goes through pilot-browser, with your approval mode (`supervised`, `auto`…), an origin allowlist and takeover at any time.

## Try the checker

```ts
import { loadProfile, checkText, checkBullets } from 'ai-job-apply-core';

const result = await loadProfile('path/to/profile.yaml');
if (!result.ok) throw new Error(result.errors.join('\n'));

checkText(result.profile, 'Architected the shipment platform solo; 3,000+ commits. linkedin.com/in/alex-rivera-77a1b2');
// → link: linkedin.com/in/alex-rivera-77a1b2 is not one of your profile links
//   number: "3,000+ commits" isn't supported by your profile
//   scope: "solo" claims more credit than your profile supports

checkBullets(result.profile, [{ text: 'Built a 20-tool dispatch agent.', facts: ['acme-dispatch-agent'] }]);
// → number: "20-tool" isn't supported by facts acme-dispatch-agent (which says 14 tools)
```

Run on real resumes, it caught every claim a careful manual review had flagged, plus one the review missed, and passed the verified versions.

## Roadmap

1. ✅ Fact-ledger profile schema and claim checker
2. Typst rendering: tailor → check → render → PDF checks (pages, links, extracted text)
3. MCP server + `ai-job-apply` CLI; apply on Ashby and Greenhouse via pilot-browser
4. Job discovery from public ATS feeds (Greenhouse, Lever, Ashby) and an application tracker
5. More ATS adapters, outreach drafts

**Won't do:** automate LinkedIn/Indeed (their terms forbid it), invent or "enhance" experience, or ignore postings that ask for no AI-generated applications.

## Privacy

Your profile and resumes stay on your machine. The repo ships only a fictional example (`examples/alex-rivera`); `profile.yaml` files outside `examples/` are git-ignored.

## Development

```bash
npm install && npm run build && npm run typecheck && npm test
```

## License

[Apache-2.0](LICENSE)
