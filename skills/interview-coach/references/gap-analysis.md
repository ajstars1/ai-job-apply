# Gap analysis, study plan and company prep

## Gap analysis

Goal: one ranked list of what to learn, from the jobs the user actually wants.

1. **Collect postings.** `applications_list` (status `applied` and `interview`), plus anything queued or the user names. `job_fetch` each. Note closed postings and skip them.
2. **Extract requirements.** For each posting list the concrete requirements: languages, frameworks, infrastructure, domains (payments, healthcare, voice), practices (evals, on-call), seniority signals (years, "own end to end"), and stated interview steps if the posting describes them. Keep the posting's wording.
3. **Map each requirement to the ledger** (`profile_get`):
   - **covered**: a fact shows it directly. Cite the fact id.
   - **partial**: adjacent experience. Cite the fact and say what's missing ("Docker + GitHub Actions [fact ids], no Kubernetes").
   - **gap**: nothing in the ledger.
4. **Rank gaps** by `postings that ask for it × how likely it is to be tested`. Live coding language, system design topics and the core domain of the role are tested; a "nice to have" tool usually is not. Ties go to the gap that also helps the most `interview`-status companies.
5. **Write `gaps.md`** (template in `templates.md`): a summary of the top 5 gaps, then the full table. For each top gap add: why it matters (which postings), what "good enough for an interview" looks like, and the closest thing the user has already done.

Be honest about seniority mismatches ("posting asks 5+ years; the ledger shows about 3"): the user should know, and the plan should prepare an answer that leans on depth of ownership the facts support, never on rounding years up.

## Study plan

Turn the top gaps into short daily blocks (45 to 90 minutes) the user can actually keep.

- **Order:** what the earliest booked interview needs first; then the highest-ranked gaps; then breadth.
- **Each block:** one concept, taught with a link to the user's own work, then a check (explain it back, a small coding or design exercise, or three quiz questions). Free, primary sources first: official docs, well-known free books and courses. Only cite a resource you've confirmed exists (URL).
- **Review queue (Leitner):** each learned item starts in box 1 (review next day), moves up a box when recalled correctly unaided (box 2: 3 days, box 3: 7 days, box 4: 21 days), and drops to box 1 when missed. Start each study session with what's due.
- **Projects beat reading** for big gaps: suggest a small build that produces a fact the user can later add to their ledger, with a real source (a repo, a commit). For example: deploy one of their own services to a local Kubernetes cluster and write down what broke.

## Company prep

When an interview is booked:

1. Fetch the posting again (it may have changed) and read `gaps.md` and `stories.md`.
2. Research with WebSearch/WebFetch: what the company sells, to whom, recent news, engineering blog posts, open-source repos, the interviewers' public work if the user knows who they are. Every fact gets a URL. If you can't find the interview process, say `[UNKNOWN]` and suggest asking the recruiter: "What are the rounds, and what does each one assess?"
3. Write `<company-slug>.md`: role summary; rounds (known vs `[TYPICAL]`); the 5 to 8 topics most likely to come up and the user's status on each (covered / partial / gap); which stories map to which likely questions; a 30-second "why this company" built from real research plus the user's facts; 3 to 5 questions to ask them that show they read the material.
4. Propose the mocks to run before the date, most important round first.
