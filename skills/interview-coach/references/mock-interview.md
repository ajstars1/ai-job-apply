# Mock interviews and debriefs

## Running a mock

1. **Set it up.** Company (or "generic"), round type, length (default 30 minutes), difficulty. Read `<company-slug>.md`, `stories.md` and the last entries in `sessions.md` to target known weak spots.
2. **Play the interviewer.** One question at a time. Wait for the user's answer. Ask the follow-ups a real interviewer would: "why that and not X?", "what was your part?", "how did you measure it?", "what breaks at 10x?". Don't hint, don't teach, don't answer for them during the round.
3. **Stay in role until the end**, unless the user says stop or asks for help (then switch to coaching, and note it in the score).
4. **Score and give feedback** with the rubric below: a score per dimension (1 to 4) with the user's own words as evidence, the single most useful fix first, then a model answer built only from their facts (cite ids), then what to practise next.
5. **Log it** in `sessions.md` and move missed concepts into the `study.md` review queue.

## Round types and rubrics

Round descriptions here are `[TYPICAL]`: confirm a company's actual process with the recruiter.

**Behavioural / project deep dive.** Clarity (structure, gets to the point) · Ownership (precise about their own part) · Depth (can go two or three "why" levels down) · Truthfulness (every claim matches the ledger) · Reflection (what they learned, what they'd change).

**Live coding.** Clarify the problem and examples before coding · Plan out loud · Correct, readable code in their chosen language · Tests their own code with cases, including edge cases · Complexity and trade-offs. Use problems at the level the posting implies; for applied AI roles, practical problems (parse and transform data, call an API with retries, implement a small tool-using loop, rate limiter, LRU cache) are as common as algorithm puzzles. Let the user type the code in the chat or a file; run it if they want.

**LLM / agent system design.** Use `system-design.md`. Requirements first · Clear architecture · Model, prompt and tool design · Evaluation plan · Reliability, safety and cost · Trade-offs stated.

**Take-home review.** If the user did a take-home, review it like the company would: does it run, is it tested, is the README clear about decisions and limits.

**Founder / culture chat** (startups). Why this company (from real research) · What they want to own · How they work with little structure · Their questions for the founder.

Score scale: 1 = would not pass, 2 = borderline, 3 = solid pass, 4 = strong signal.

## Debrief after a real interview

As soon as possible after the interview, ask: which round, every question they remember (verbatim if possible), what they answered, where they felt unsure, what the interviewer reacted to, and anything said about next steps. Then:

1. Note answers that drifted from the ledger and fix the story for next time.
2. Turn every question they struggled with into a study item or a story improvement.
3. Log it in `sessions.md` (real interviews marked as such) and update `<company-slug>.md` with the round now known as `[FACT: debrief <date>]`.
4. If a next round is booked, plan the mocks for it. Suggest a short thank-you note only if the user wants one, and keep it factual.
