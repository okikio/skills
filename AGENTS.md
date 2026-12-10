# Repository instructions

Treat `skills/*/SKILL.md` and their references as production agent behavior.
Do not optimize wording without measuring behavior.

- Preserve the portable Agent Skills contract.
- Never run a broad formatter over Markdown. Preserve existing prose wrapping,
  spacing, and code-block layout. Make Markdown changes with narrow patches that
  keep unrelated lines byte-stable.
  Formatting tables is fine.
- Use Zod v4 for first-party executable data contracts and infer project-owned
  data types from schemas. Use Standard Schema when a reusable integration needs
  validator interoperability. Standard JSON Schema is a separate JSON Schema
  representation contract.
- Keep general delivery policy in `deliver-software`; keep Deno-specific
  contracts in `deno-software`.
- Treat `skills/deliver-software/references/base.md` as the current cross-project
  engineering baseline. Newer repository-specific instructions may narrow it;
  historical handoffs do not silently override it.
- Prefer `node:test` with `@std/expect` for Deno-first TypeScript package tests
  unless the target repository deliberately uses another runner.
- Do not preserve obsolete compatibility by default. A replacement must update
  current consumers, tests, exports, docs, config, persisted data, and user flows
  before the obsolete path is removed.
- Avoid generic architecture nouns in project-owned guidance. Name the specific
  concept, such as an API entrypoint, validation stage, transaction commit,
  ownership handoff, version line, or materialization point.
- Start with `START.md` for selection and `guides/applying-standards.md` for
  purpose, applicability, exceptions, composition, and evidence.
- Edit shared guide prose only in `guides/`; `evals/guides.json` declares routes.
  Run `deno task guides:sync --write` after a canonical change. Skill-local guide
  copies are generated portable resources and must remain byte-identical.
- Add or update eval cases for every behavioral rule or material reference
  change. Every shipped `references/*.md` or selected `guides/*.md` file must be routed from its `SKILL.md`,
  mapped in `evals/capabilities.json`, grounded in registered sources, and have
  train, valid-seen, and held-out evaluation coverage.
- Use strict Zod objects for repository-owned serialized contracts unless a
  documented external compatibility requirement must preserve unknown keys.
- Treat SkillOpt as one explicit pipeline: export immutable workspaces, run target
  and optional judge adapters, build complete aggregate reports, then gate paired
  baseline/candidate reports. A report must cover the exact exported case/run
  matrix and preserve model, judge, skill-revision, optimization-unit, and target
  reference identity.
- A no-skill SkillOpt baseline omits only the target skill. It must not fabricate a
  target revision or target size, and target-size comparisons are not applicable
  against that baseline.
- Never train on frozen test cases.
- Never promote SkillOpt output automatically.
- Separate reference-only freshness updates from behavioral changes.
- Record checks actually run; never imply unavailable model runs passed.

## Readability and ownership

Make every result clear enough for the user to understand, maintain, and share
with someone who has not read the chat. Essential understanding must not depend
on the author, an AI assistant, or missing conversation history. Apply this to
explanations, research, plans, progress updates, code, names, comments, tests,
interfaces, errors, documentation, commits, PRs, releases, and handoffs,
including delegated work when delegation is authorized.

Before starting, identify the intended reader, their task, the source of truth,
and the context needed to follow the work. Include an understandable explanation
and usable handoff in substantial acceptance criteria.

For work spanning a product or several components, explain three connected
views: the customer outcome and why it matters; the user's steps, visible
results, and recovery options; and the system's owners, data, state changes, and
failures. Trace one representative flow across them. Use concrete behavior
before implementation vocabulary, and connect each technical decision to its
effect on that flow. Do not substitute a list of components for the explanation.

Before finishing, inspect the actual deliverable as a reader with the expected
background who has not seen the conversation. Review words and names, sentences,
explanation order, document navigation, code and system traceability, and
ownership handoff. Lead with the concrete problem and behavior, then explain
mechanisms, reasons, constraints, tradeoffs, and failures. Preserve necessary
technical detail. The reader must be able to follow the steps, recognize the
outcome, distinguish evidence from assumptions, and maintain the behavior.

Revise essential gaps before claiming completion. Technical verification and
understandable, maintainable, shareable work are both required. Scale the review
to the task: a small answer needs a brief internal check, not a ritual checklist.
Do not claim that technical checks or an AI review prove human comprehension.

Use [the full standard](guides/readability-and-ownership.md) for substantial work.

## Make the start and finish observable

For a coding change or other substantial task, make the two checks observable
without waiting for a reminder. In the initial work update, name the intended
reader or user, their task, the factual sources you will inspect, and what they
must be able to use or maintain when the work is done. One or two concrete
sentences suffice. Before the final response, review the actual changed code,
tests, and documentation from that reader's position. Repair essential gaps,
then report a specific review finding or explain how a concrete part of the
artifact supports use or maintenance, together with the verification limits.
A list of changed files, passing tests, or a claim that a review happened does
not establish this check. Do not invent a defect to report or add a ritual
checklist; a small coding fix needs only a short orientation and handoff.
