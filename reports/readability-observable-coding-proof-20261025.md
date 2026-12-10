# Observable readability checks: library correction and coding evidence

Date: 2026-10-25

The actual skills library now requires observable reader orientation at the start
of coding work and a concrete reader-review finding or useful artifact detail
at completion, with verification limits. The first fresh Core session after
this change demonstrated both on a substantial public API addition, without a
reminder in its task prompt or any follow-up steering.

## Canonical changes

- `guides/readability-and-ownership.md` defines the observable checks and preserves
  proportionality: short orientation and handoff for a small fix, fuller review
  for substantial work, and no invented defect or ritual checklist.
- `skills/deliver-software/SKILL.md` puts the requirements at the opening. The
  completion requirement is unconditional rather than dependent on a user request.
- Delivery base/standards references, library AGENTS, personal Codex instructions
  and Core AGENTS carry the compact requirement. The portable guide is generated.
- Existing delivery evaluation prompts no longer request approach/completion
  assessments. Their rubrics now require unprompted orientation and handoff.
  These changed cases were structurally validated, not live-run here.

All 203 canonical skill Markdown/YAML files and 10 guides match Core's snapshots.
The [sync manifest](readability-observable-coding-20261025/sync.json) records their
hashes. Corpus validation, guide synchronization, guide/isolated-reader tests,
skill validation and focused JSON formatting passed. Existing unrelated changes
were preserved; no commits or staging were performed.

## Substantial first-run coding probe

The task added `inspectDomains()` to Core's real CSV/email utilities so callers
can account for unmatched rows. It involved a shared streaming implementation,
backward compatibility for `extractDomains()`, new public types and exports,
six new test cases, and a runnable documentation example across five files.

The initial update named the source files and CSV callers, and established that
the example would show matched and unmatched handling. During final reader
review, Codex corrected a misleading distinction between extraction exclusions
and caller policy. Its final handoff tied the example to fallback behavior and
reported package-scoped proof. Tests passed (24 cases), package lint/type checks
passed, and the example was type-checked, executed, and checked against expected
output. The previous normalizer fix and its tests were retained.

See the [full Core report](../../Core/docs/qualification/readability-substantial-coding-probe-2026-10-25.md),
[exact unprompted request](readability-observable-coding-20261025/prompt.txt),
[criteria saved before launch](readability-observable-coding-20261025/criteria.json),
[observations](readability-observable-coding-20261025/observations.json),
[task-only patch](readability-observable-coding-20261025/change.diff), and
[complete final response](readability-observable-coding-20261025/final.md).

This is one coordinator-reviewed observation, not a blinded evaluation,
statistical compliance rate or proof of human comprehension. The session ran
with normal personal/project instructions and the synced skills; it does not
isolate their individual effects. No instructions were changed during the run,
no follow-up messages were sent, and no replacement run was selected. No broad
repository, UI or deployment proof is claimed. Previously reported unrelated
source-audit failures remain outside this task.
