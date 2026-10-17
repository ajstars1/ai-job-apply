# Templates for the state files

All files live in `<outputDir>/interview-prep/`. Dates are the user's local date (YYYY-MM-DD).

## gaps.md

```markdown
# Gaps (updated YYYY-MM-DD)
Postings: <company, role> (n total; links in the table)

## Top 5 to learn
1. **<topic>**: asked by <companies>. Good enough = <what an interview expects>. Closest you've done: <fact ids or "nothing yet">.

## Full map
| Requirement | Postings | Status | Evidence (fact ids) / what's missing |
|---|---|---|---|
| TypeScript | Acme, Beta | covered | acme-api, beta-sdk |
| Kubernetes | Gamma | gap | Docker only (deploy-docker) |
```

## stories.md

```markdown
## S1: <short title>
Facts: <ids> · Answers: <themes from the coverage table>
**60 seconds:** ...
**3 minutes:** Situation ... Task ... Action ... Result ...
**Likely follow-ups:** "What was your part?" → ...
Checked with text_check: YYYY-MM-DD
```

## study.md

```markdown
## Plan
| Date | Block | Topic | Check |
|---|---|---|---|

## Review queue
| Item | Box (1-4) | Next review | Notes |
|---|---|---|---|
```

## sessions.md

```markdown
## YYYY-MM-DD · <company or generic> · <round> · mock|REAL
Scores: <dimension>: n/4, ...
Best moment: ...
Fix first: ...
Questions asked (real interviews): ...
Next: ...
```

## <company-slug>.md

```markdown
# <Company>: <role>
Posting: <url> · Status: applied|interview (<date>)
## Rounds
- <round>: [FACT: source] or [TYPICAL] or [UNKNOWN: ask the recruiter]
## Company research
- <fact> [FACT: url]
## Likely topics
| Topic | Your status | Prep |
|---|---|---|
## Stories to use
- <question> → S<n>
## Why this company (30 seconds)
## Questions to ask them
```
