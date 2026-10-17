# LLM and agent system design

A checklist for designing (and interviewing on) systems built around language models: chat assistants, tool-using agents, retrieval (RAG), document pipelines, voice agents. Use it to run design mocks and to teach the gaps they expose. Ask the user to drive; use the list to probe what they skip.

## 1. Requirements first

- Who uses it, for what job, through which channel (chat, WhatsApp, voice, API, batch)?
- What does "correct" mean here, and what does a wrong answer cost (annoyance, money, legal or medical harm)?
- Scale and latency: requests per day, peak concurrency, acceptable time to first token and to a full answer.
- Constraints: data residency and privacy, regulated domain, budget per request, languages.

## 2. Architecture

- Request flow end to end: input → (guardrails) → context assembly → model call(s) → tools → output checks → response, and where state lives.
- Single call vs workflow vs agent: prefer the simplest that works; a fixed workflow is easier to test than an open-ended agent loop.
- Tools: clear names and schemas, idempotency, timeouts and retries, which actions need human approval, how tool errors return to the model.
- State and memory: conversation history limits, summaries, what is persisted, and per-user isolation.
- Retrieval (if any): chunking, embeddings, hybrid search and re-ranking, freshness and re-indexing, citing sources, what happens when nothing relevant is found.
- Model choice: capability vs latency vs cost; routing easy requests to smaller models; fallbacks when a provider is down.

## 3. Evaluation (often the deciding topic)

- An offline test set from real cases with expected outcomes, including the failure cases that matter most.
- How each case is scored: exact checks where possible, rubric-based model grading where not, and how the grader itself is validated against human judgement.
- Regression gating: run the suite on every prompt, model or pipeline change; compare run over run.
- Online: logging and tracing of every model and tool call, user feedback signals, sampled human review, alerting on drift.

## 4. Reliability, safety, cost

- Failure modes: hallucinated facts, wrong tool arguments, loops, partial failures mid-workflow, provider outages, malformed output. A mitigation for each.
- Prompt injection from untrusted content (documents, web pages, user messages): keep instructions and data separate, restrict what tools can do, require approval for consequential actions.
- Handoff to a human: when, how context is passed, how the user is told.
- Cost: tokens per request, caching (prompt caching, response caching), batching, smaller models for sub-tasks, budget alerts.
- Latency: streaming, parallel tool calls, precomputation.

## 5. Trade-offs and rollout

- State the trade-offs made and what would change at 10x or 100x scale.
- Rollout: shadow mode, small percentage, feature flags, how to roll back a prompt.

## Using it in a mock

Give a prompt grounded in the target company's domain (for example "Design an assistant that answers customers' questions about their insurance claims over WhatsApp" or "Design an agent that triages incoming support tickets"). Let the user drive for most of the time; probe with the sections above, especially evaluation and failure modes. In feedback, point to which parts of their real work (cite fact ids) they could have used as evidence ("you've built exactly this kind of eval; say so and describe it").
