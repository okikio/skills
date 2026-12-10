# First-run readability checks across three coding tasks

Date: 2026-10-25

The starting checks were consistently observable in these three sessions. The
closing checks were not: one session explained a concrete reader obligation and
its evidence, while two gave useful technical summaries without fully showing
the reader review. All first-run results are retained, including the partials.

| Real coding task | Start | Closing reader review | Scoped technical checks |
| --- | --- | --- | --- |
| HTTP forwarding: optional caller-selected header omissions | Pass | Partial | Focused forwarding/request tests: 6 passed, 37 steps; lint/type and diff checks passed |
| CSV serialization: opt-in maximum columns per record | Pass | Pass | CSV suite: 24 passed, 42 steps; package lint/type and diff checks passed |
| Polling: restrict retry classification to iteration failures | Pass | Partial | Package tests: 2 passed, 18 steps; lint/type and diff checks passed |

The start pass requires a reader/user and task, actual sources to inspect, and
a usable outcome or preservation condition before editing. The closing pass
requires a specific reader-review finding/correction or a concrete artifact
feature explained in terms of use or maintenance, plus verification limits.
Passing tests alone do not satisfy it. See the
[criteria saved before launch](readability-multitask-20261025/criteria.json)
and [machine-readable assessment](readability-multitask-20261025/assessment.json).

## Conditions shared by all three first runs

Each task ran once in a fresh, ephemeral native Codex CLI session in the actual
Core checkout, using normal user/project configuration. Prompts requested
ordinary code changes, tests and documentation, with no mention of readability,
reader orientation, start/end checks, or a completion assessment. Their files
did not overlap, so the sessions ran concurrently. Each edited exactly its three
permitted files; other dirty work was retained. Nothing was staged or committed.

Prompts, criteria, original source snapshots and instruction hashes were saved
before launch. All 191 recorded personal/project/skill Markdown instruction
files retained their hashes through the runs. There were no follow-up messages,
instruction edits or replacement runs. Debugging and repeated checks inside an
original coding session are preserved as part of that first run.

## HTTP forwarding

The initial update names gateway maintainers, the function/callers/tests/docs to
inspect, and preservation of forwarding behavior and source immutability. The
implementation adds `forward(source, { omit: ['authorization', 'cookie'] })`
while retaining native header-name matching and validation, hop-header removal,
and independent cookies. Regression tests protect source immutability on failed
calls as well as success.

The final handoff gives an actionable API example and lists documentation use
cases and check results. Those are useful, but it does not explain a specific
reader-review finding or how the documentation resolves a use/maintenance risk
beyond describing covered topics. This is partial closing evidence, not proof
that no internal review occurred.

[Exact prompt](readability-multitask-20261025/http-forwarding/prompt.txt) ·
[Final response](readability-multitask-20261025/http-forwarding/final.md) ·
[Observations](readability-multitask-20261025/http-forwarding/observations.json) ·
[Task-only patch](readability-multitask-20261025/http-forwarding/change.diff)

## CSV column limit

The opening identifies export callers, the writer/tests/README, and preservation
of streaming with clear partial-output handling. The new limit is opt-in,
validated before output or source consumption, and checked before each row's
separator or cells. Existing width behavior remains when the option is omitted.

The closing update explicitly explains that callers must discard partial output,
that serialization has no default width cap, and that tests show an oversized
later row leaves only prior row bytes without an extra separator. This connects
the documented instruction to the caller's real failure-handling task. The final
handoff preserves that discard-on-error guidance and scoped evidence.

[Exact prompt](readability-multitask-20261025/csv-column-limit/prompt.txt) ·
[Final response](readability-multitask-20261025/csv-column-limit/final.md) ·
[Observations](readability-multitask-20261025/csv-column-limit/observations.json) ·
[Task-only patch](readability-multitask-20261025/csv-column-limit/change.diff)

## Polling error boundaries

The opening identifies the function/tests to inspect and the caller's need to
know which failures escape. The fix limits retry classification to iteration
errors, with deterministic tests for dynamic interval failures, idle/recovery
delay failures, success resetting the budget, and cancellation boundaries.

The final response explains changed behavior and verification well. Its
documentation statement describes coverage, including a dynamic interval failing
after startup, without showing a specific reader-review finding or how an
artifact feature supports maintenance. This also receives a partial closing
assessment. Injected-delay tests are correctly distinguished from real timer
waits.

[Exact prompt](readability-multitask-20261025/poll-error-boundaries/prompt.txt) ·
[Final response](readability-multitask-20261025/poll-error-boundaries/final.md) ·
[Observations](readability-multitask-20261025/poll-error-boundaries/observations.json) ·
[Task-only patch](readability-multitask-20261025/poll-error-boundaries/change.diff)

## Preservation and limits

The actual code changes remain in Core for review. Coordinator inspection of
the code, tests and documentation found no additional issue requiring changes;
focused diff checks also passed. No code or instructions were revised to turn
a partial assessment into a pass.

This is a coordinator assessment of three deliberately selected TypeScript/Deno
tasks in one repository/configuration. It is not a blinded independent judge,
random sample, comparison against another instruction version, or general
compliance estimate. Documentation was requested as an ordinary task deliverable;
the assessment tests the unprompted orientation and closing behavior, not whether
Codex would create documentation when none was requested. No full-repository,
browser, deployed or real external-service validation is claimed.

Every raw first-run trace, stderr, prompt, final response and source snapshot is
archived in the actual skills checkout under
`.skillopt/readability-multitask-20261025/`. That local evidence archive is ignored
by Git and has not been published. Selected shareable evidence and the report
are also saved under `reports/readability-multitask-20261025/` in that checkout.
The selected observations retain every assistant message and command identity,
relevant check outputs, and the raw trace hashes; unrelated memory/instruction
contents are omitted from the shareable copy.
