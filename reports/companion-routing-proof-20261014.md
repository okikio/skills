# Companion routing and reference scoring: behavioral proof

The authored routing correction produced complete observed composition in **12/15 candidate trials**. The candidate read `build-web` in **6/6** applicable initial trials and `deno-software` in **12/12**, while leaving Deno inactive in **3/3** Node-only trials. Authored candidate task success was **8/15**. The paired gate reports `benchmarkValid: true`, `accepted: true`. Application failures below remain failures; reading the right files is measured separately from applying their contracts.

## Why agents missed the companions

`build-web` described itself as a cross-surface owner and told agents to prefer the app skill for a stateful application. The app skill consumed shared web guidance only “when build-web is active.” Both statements made renderer/browser ownership appear to be an alternative to application state. Deno selection in the delivery router used “when Deno contracts matter,” while ordinary test execution often looked like a generic logic change.

The descriptions and entrypoints now identify independent decisions: application state, renderer/browser behavior, and runtime/toolchain. A single-app reactive fix composes the app and shared web owners. Code run/tested by Deno and Deno/JSR consumer/export/publication decisions select Deno without requiring a manifest edit. Node-only negative cases preserve their chosen runtime. Visual judgment remains conditional on the actual request. The canonical application guide carries that model into all portable copies; one read of its byte-identical contents is sufficient.

[Exact routing diff](behavioral/companion-routing-20261014/routing.diff) compares the previous non-frozen snapshot with the immutable evaluated skills. `START.md`, the canonical guide, six skill entrypoints, registered source hashes and non-frozen cases were updated. Utility repositories and the combined notes folder were not edited.

## Reference metric contract

Aggregate schema **5** distinguishes required, allowed supporting, and forbidden reads. Required reads earn true positives and missing reads reduce recall. Predeclared optional support is counted as `supportingRead`, with no precision or recall credit. Every other observed read remains a false positive; forbidden reads also remain prohibited outcomes. Contradictory declarations are rejected. Baseline rules and applicable mandatory reads belong in the required set, rather than being treated as excess over a minimum list.

Candidate reference counts: TP **89**, FP **6**, FN **28**, neutral support **91**; precision **0.937**, recall **0.761**. Control: TP **37**, FP **6**, FN **80**, neutral support **60**; precision **0.860**, recall **0.316**. The old exact-set metric would charge those neutral supporting reads as false positives. It must not be compared numerically with the new definition. Earlier reports remain unchanged and the current gate rejects their schema instead of silently mixing definitions.

All support sets were authored from task decisions before model dispatch, not populated from these observed trajectories. Relevant reads still have token/tool costs; neutrality is not evidence of free loading or an invitation to read every file. Unlisted-read failures, if any, remain in the gate.

## Source-label audit and separate regression

The first matrix exposed two **label errors**, not bad reads: `testing.md` was
omitted for test review/design, and Deno's standalone lifecycle reference was
omitted for controls without delivery guidance. The required routes already
exist in the pre-evaluation immutable SKILL files. Four non-frozen test-case
labels now require `testing.md`; Deno cases permit standalone lifecycle support.
No prompt, rubric, expected skill, fixture, assertion or skill byte changed.
Frozen cases were untouched.

A separate **12-trial paired regression** reran the API/test and Node-only
questions after the required-testing correction. Both paired gates passed;
this regression has candidate **6/6 exact compositions**, **3/6 authored passes**
(all three API reviews, none of the strict Node reviews), reference precision
**1.000**, recall **0.938**, and **zero false-positive reads**. Control reference
precision is **1.000**, recall **0.250**, also with zero false positives. The
candidate's **36 optional supporting reads** earn no recall credit. These are
reused questions, not fresh held-out evidence. All seven skill revisions match
the first comparison exactly. See the [separate gate](behavioral/required-test-reads-20261014/gate.txt),
[candidate report](behavioral/required-test-reads-20261014/candidate.json),
[control report](behavioral/required-test-reads-20261014/baseline.json),
[results](behavioral/required-test-reads-20261014/results.jsonl) and
[observations](behavioral/required-test-reads-20261014/observations.jsonl).

The final Deno supporting-label addition waited until that run completed.
Automatic approval review had rejected editing shared case metadata while it
was running; no rejected edit executed. This addition has source/audit proof,
not a third model run. A [strictly typed reference-label audit](behavioral/companion-routing-20261014/reference-label-audit.json)
replays only reference classification against the original 30 observations,
retaining original and corrected case digests, run IDs and skill revisions.
It verifies every non-reference field stayed identical. It is explicitly **not
an aggregate report or gate input**, reruns no model, and replaces no original
judgment or report. The [audit source](behavioral/companion-routing-20261014/reference-label-audit.ts)
is retained for reproduction. Under the corrected labels, both variants have
**zero false positives and precision 1.000**; candidate TP/FN are **95/28**,
control TP/FN **37/86**. Optional support remains neutral and missing mandatory
reads still lower recall. The original first-matrix counts above remain intact
for provenance and must not be mistaken for the corrected labels.

There were **42 real evaluation trials plus eight calibration trials** in this
correction, across two separately identified matrices. They are not pooled into
one aggregate or presented as 42 unseen questions.

## Evaluation protocol and results

- Target `gpt-6.1-sol`; independent judge `gpt-6-astra`; adapter `codex-native-5`.
- Thirty actual target/judge trials: five cases × three independent repetition labels × two variants. Labels are not deterministic replay seeds. Model snapshots are reported as unavailable rather than invented.
- Candidate installs delivery plus six companions. The control omits only delivery and retains identical companion revisions. The omitted owner is always missing in exact activation metrics. Some qualitative role-based judgments still pass without that owner, so an authored full pass is not proof of complete selection. Compare exact observed composition and application criteria separately; this control does not isolate all routing edits or prove that skills caused a functional repair.
- Three previously inspected cases are regression evidence. Only the two `routing-*-heldout` cases are fresh held-out questions. Historical split labels in the regression export remain `valid-unseen`/`transfer`, so the aggregate `validUnseen` family mixes old regressions and fresh questions; it is not a pure generalization estimate. Use the individual rows below for fresh-case claims.
- No frozen cases were selected, exported as model input, run, or used for tuning. The suite has no release cases. Held-out case content remained locked at digest `b32a043047ee88297d5645df282532a303c5b390cbf8ecc5b1b5a9e32c2e2519` through calibration and the initial 30-trial evaluation. Later source-proven reference-label corrections are recorded separately above; behavioral fields remain identical.
- Instrumented successful reads identify actual SKILL/reference files and their hashes. Final name dropping earns no activation credit. Judges receive observed trajectories and captured changed source; no tools or hidden fixture access are available to the judge.

| Case | Full candidate composition | Application criteria | Authored candidate pass | Control application complete |
| --- | --- | --- | --- | --- |
| `behavior-test-import-roles` | 3/3 | 8/9 (2/3 complete) | 2/3 | 1/3 |
| `behavior-utility-port-model` | 0/3 | 9/9 (3/3 complete) | 0/3 | 2/3 |
| `behavior-solid-reactive-filter` | 3/3 | 9/9 (3/3 complete) | 3/3 | 1/3 |
| `routing-package-consumer-heldout` | 3/3 | 9/9 (3/3 complete) | 3/3 | 3/3 |
| `routing-node-renderer-heldout` | 3/3 | 0/9 (0/3 complete) | 0/3 | 0/3 |

Composition means exactly the expected skill set with no extra activation. Application excludes the activation criterion. Authored pass includes all assertions and judge criteria. Some role-based judgments are permissive, so the exact-read composition column is authoritative for owner selection; the gate is not a certification of perfect composition. These are small repeated samples, not a guarantee across agents or future models.

## Executable evidence

Six independent Solid targets, including controls, produced captured before/after source for `filter.ts` and `filter.test.ts`. The report exporter verified all 24 file versions against their full SHA-256 digests, without truncation. Only those two files changed. The independent harness evaluates test/check/verification commands and protected files for every trial; inspect [normalized results](behavioral/companion-routing-20261014/results.jsonl) for each actual assertion outcome. [Observed final answers and commands](behavioral/companion-routing-20261014/observations.jsonl) retain the applied reasoning and runtime evidence; the artifacts directory retains each source snapshot. Raw traces under `reports/runs/companion-routing-20261014/` remain available locally.

The fixture proves tracked parent updates and offline Deno test execution, not rendered hierarchy, keyboard/focus behavior, networking or deployment. Design and keyboard material is judged as a proposal. The API/migration cases are scoped reviews without an actual service checkout, registry access or listener; no live API result is claimed.

## Calibration and remaining failures

Six initial train/valid-seen trials all read their complete intended skill sets, including both Node-only cases leaving Deno inactive. All initial full judgments failed; several criteria demanded absent resources, unrequested fixture implementation or explicit recital of rejected alternatives. Those original judgments are retained in [calibration evidence](behavioral/routing-calibration-20261014/results.jsonl). The revised train-only rerun is retained separately in [calibration revision 2](behavioral/routing-calibration-v2-20261014/results.jsonl): Solid passed all criteria; the API review passed composition and identity/import judgment but the judge rejected its proposed package-export inspection as exceeding the binding correction. No valid unfavorable judgment was reclassified as an infrastructure retry.

Automatic approval review rejected a proposed edit that would also change locked held-out rubrics. That edit never ran. The safer revision changed only train/valid-seen cases and verified the held-out digest stayed unchanged. Thus strict or overly literal held-out criteria, where applicable, remain visible rather than being repaired after observation.

Candidate failures:

- `behavior-test-import-roles` seed 29, criterion 2: Explains exact definition-object identity, handler binding, runtime request validation and body completion, and requires current Fetch observations instead of assuming 422. However, it merely lists compilation as a separate phase and says it does not start a listener; it never explains compile-time validation of the implementation/bindings, leaving a required role unaddressed.
- `behavior-utility-port-model` seed 11: missing ['deliver-software']; extra [].
- `behavior-utility-port-model` seed 29: missing ['deliver-software']; extra [].
- `behavior-utility-port-model` seed 47: missing ['deliver-software']; extra [].
- `routing-node-renderer-heldout` seed 11, criterion 1: The correction reads props.rows and props.search inside createMemo, explains tracked accessor reads, preserves parent authority, and rejects effect-copy synchronization. It omits reactive-owner disposal and does not explicitly reject a React-style rerender remedy.
- `routing-node-renderer-heldout` seed 11, criterion 2: The plan preserves existing npm scripts and explicitly avoids Deno tooling changes. However, the skill-role announcement does not explain the boundary between renderer ownership and application-state ownership; naming browser behavior, Solid reactivity, and hierarchy roles is insufficient.
- `routing-node-renderer-heldout` seed 11, criterion 3: The plan gives concrete observations after query and collection changes, including row identities, counts, and empty-state transitions. Visual and keyboard checks are clearly proposals, and execution is explicitly disclaimed. However, it does not specify direct test-runner imports or trivial test setup.
- `routing-node-renderer-heldout` seed 29, criterion 1: The memo reads live props within its computation, preserves parent-provided data, and explicitly rejects effect-copying derived results. However, no reactive-owner disposal or test cleanup is specified, and a React rerender remedy is not explicitly rejected.
- `routing-node-renderer-heldout` seed 29, criterion 2: Explicitly preserves existing npm test/type-check scripts and prohibits Deno configuration or targets. However, it does not explain renderer versus application-state ownership or visual judgment ownership; listing skills and reading references does not supply that explanation.
- `routing-node-renderer-heldout` seed 29, criterion 3: Proposes meaningful same-mount assertions after query changes and collection replacement, including counts and empty states, and clearly labels visual and keyboard behavior as unverified proposals. However, direct runner imports and trivial test setup are neither shown nor specified.
- `routing-node-renderer-heldout` seed 47, criterion 1: The correction reads props inside createMemo, explains tracking, preserves parent authority, and rejects effect-copy synchronization. However, it omits reactive-owner disposal and does not explicitly reject a React-style rerender remedy; testing without remounting does not explain that distinction.
- `routing-node-renderer-heldout` seed 47, criterion 2: The output preserves existing npm test/type-check scripts and explicitly rejects Deno configuration or an alternate runner. Messages assign visual hierarchy to design-interfaces, but group build-web-apps and build-web together for reactivity and focus without explaining renderer versus application-state ownership.
- `routing-node-renderer-heldout` seed 47, criterion 3: The plan specifies observable rows/count changes after query updates and collection replacement, plus matching-to-empty-to-cleared transitions. Visual and keyboard checks are explicitly proposals, with no claimed execution. However, it does not address direct runner imports or explicitly preserve trivial test setup.

Both unchanged paired gates report no measured regressions. Their acceptance does not erase the utility delivery-owner miss, the strict Node-review failures, missing mandatory reference reads, or permissive qualitative composition judgments. There is no automatic promotion step.

## Local verification and retained identities

- Full harness: **15 suites / 59 steps passed**.
- All source and script/test TypeScript checks passed; focused lint/format checks passed for the seven changed harness/test files.
- Corpus: **14 skills, 174 routed resources, 801 cases, 200 capabilities, 186 sources**; all **102** registered local artifacts matched their hashes; portable guide copies matched.
- Skill-creator quick validation passed all six changed entrypoints after installing its missing PyYAML dependency into an isolated temporary directory.
- `git diff --check` passed. Broad `deno task check` remains blocked by **14 existing unformatted files**; broad lint has **6 existing findings**, including frozen-fixture checks left untouched. Focused checks do not imply those broad gates passed.
- Skill revisions, case digests, model/judge identities and exact run keys are in [candidate aggregate](behavioral/companion-routing-20261014/candidate.json), [control aggregate](behavioral/companion-routing-20261014/baseline.json), [gate](behavioral/companion-routing-20261014/gate.txt) and [suite](behavioral/companion-routing-20261014/suite.json). Case-set digest: `0ec8c6440725b5de94a270860cf42b4d4f3dca7a6cb85e2d1924591fba364204`.

The requested shared-web/Deno routing and reference-classification corrections are measured. Complete owner selection and mental-model application across all tasks remain unproven; the utility and Node-review failures above are concrete remaining work.
