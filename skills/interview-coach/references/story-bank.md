# Story bank

Interviewers ask the same handful of behavioural and project questions in many forms. A small set of strong, true stories, each told at two lengths, covers most of them.

## Building a story

1. **Pick the material from the ledger.** Read `profile_get`. Good stories have a real problem, a decision the user made, and a result a fact records. List candidate stories with their fact ids and let the user choose 6 to 10.
2. **Interview the user for the parts facts don't hold**: what they were thinking, alternatives they rejected, what went wrong, who else was involved. These are the user's memories, so they are theirs to tell, but anything measurable (numbers, scope, outcomes, titles) still has to match a cited fact. If they remember a number the ledger lacks, ask them to add it to their profile with a source first.
3. **Structure it (STAR):** Situation (one or two sentences of context), Task (what they owned), Action (what *they* did, in the first person, with the reasoning), Result (what happened, from the facts, plus what they learned).
4. **Credit honestly.** "We" for team work, "I" for the user's part. Use the verb the facts support: "designed" when teammates implemented, "built" only when the fact says so. Interviewers probe exactly this ("what was your part?"), and a precise answer reads as senior.
5. **Write two versions:** a 60-second one for screens and a 3-minute one for deep dives, plus the likely follow-ups and honest answers to them ("what would you do differently?", "how did you measure that?").

## Question coverage

Map each story to the questions it answers, and make sure every row below has at least one story:

| Theme | Example questions |
|---|---|
| Hardest technical problem | "Tell me about the hardest bug you fixed." |
| Ownership end to end | "Tell me about something you took from idea to production." |
| Ambiguity | "Tell me about a time requirements were unclear." |
| Quality and measurement | "How do you know your system works?" (evals, tests, metrics) |
| Failure | "Tell me about a mistake you made and what you changed." |
| Disagreement | "Tell me about a time you disagreed with a teammate or founder." |
| Speed vs quality trade-off | "Tell me about a time you had to ship fast." |
| Learning fast | "Tell me about something you had to learn quickly." |
| Users / customers | "Tell me about working directly with a user or customer." |
| Why this role / why leave | Built per company from research plus facts. |

## Checking a story

Before saving a story to `stories.md`, run its text through ai-job-apply `text_check` with the fact ids it cites (and `answer:<id>` for standard answers). Fix anything flagged by removing the claim, not by loosening the wording around it.
