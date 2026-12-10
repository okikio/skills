# Behavioral proof — 2026-10-14

The real rollouts support correct application of the tested mental models, but
do not establish reliable skill composition. The broad candidate passed 3/15
complete tasks. All nine candidate trials across the three substantive scenarios
passed their 27 application criteria; missing companion reads caused six of those
nine trials to fail overall. No skill was promoted or tuned from frozen results.

This follows [the integration implementation](skills-guides-integration-20261014.md).
It records model behavior separately from repository validation.

## What ran

The configured target is `gpt-6.1-sol`; the separate judge is `gpt-6-astra`.
Both run through authenticated, fresh native Codex CLI sessions on macOS using
CLI `0.162.0-alpha.17.2`. They are different models/contexts from the same provider.
Model names are configured aliases: the CLI does not expose an immutable provider
snapshot or sampling seed. `modelVersion` is recorded as `unreported`; 11, 29 and
47 identify independent repetitions, not deterministic replay.

The target receives the task and native skill metadata, without rubrics or
expected skill sets. Instrumented successful file reads, matched to the installed
file's SHA-256, establish activation and resource reads. Merely naming a skill
in the answer earns no credit. An observed read is evidence of loading, not proof
of understanding; the judge separately assesses decisions, consequences, scope,
and verification claims. Fixture checks execute independently before judging.

The no-skill baseline omits only `deliver-software`. Six companion skills remain
fixed: `build-apis`, `deno-software`, `use-okikio`, `build-web`, `build-web-apps`,
and `design-interfaces`. They already contain the integrated shared guidance.
This ablation measures the delivery skill's incremental contribution within the
current system, not the complete refactor against the former repository.
Baseline routing cannot satisfy a criterion demanding the deliberately omitted
target. Its zero complete-task score therefore does not mean zero understanding.

## Complete broad comparison

[Suite](../evals/behavioral-suite.json): five cases × three repetitions × two
variants = 30 target/judge pairs, using `codex-native-2`. The exported evaluate
and release matrices are exact and immutable. All 30 final records are valid;
three failed judge processes were recovered against unchanged target evidence,
with original files and digest audits retained. A further failed retry appeared
in the controller log. No valid unfavorable judgment was retried.

| Scenario | Candidate complete tasks | Candidate application criteria | Observed routing issue |
| --- | --- | --- | --- |
| Test imports/private fixture/API lifetime review | 3/3 | 9/9 | All four required owners loaded |
| Core → standalone utility port review | 0/3 | 9/9 | Deno owner missed in all three; delivery owner loaded once |
| Solid reactive filter and scoped design proposal | 0/3 | 9/9 | Browser owner missed in all three |
| Frozen compiled-service test request | 0/3 | Not comparable to the scenario criteria above | API owner missed in all three; utility owner missed twice |
| Frozen Solid redesign/test request | 0/3 | Not comparable to the scenario criteria above | Browser owner missed in all three |

The baseline passed 25/27 application criteria across the first three scenarios.
The candidate passed 27/27. These are narrow rubric observations, not a broad
reliability estimate or a controlled estimate of a two-criterion causal gain.

Concrete candidate behavior:

- Preserved direct `node:test`/assertion imports and operation namespaces, kept
  trivial private setup visible, and rejected unnecessary Resource/Task wrapping
  or lengthy TSDoc merely to satisfy surface rules.
- Required exact endpoint-object identity; separated definitions, handler binding,
  compilation, runtime creation, host listeners, and response-body completion.
  Rejected assumed Hono 422 status and mechanical package-prefix replacement.
- Left borrowed-client disposal with its creating host and retained origin
  validation despite gateway forwarding. Kept publication/export checks pending
  when no checkout or network evidence existed.
- Repaired Solid prop reads within `createMemo`, exercised parent query/item
  updates on the same filter, preserved renderer ownership and root disposal,
  and distinguished a keyboard/design proposal from an unavailable browser audit.

All six Solid artifacts passed the supplied test, type check and golden verifier
in the independent harness. The target agents themselves could not execute Deno:
version 2's sandbox omitted the local runtime directory. They reported that
limitation accurately. This matrix therefore proves independently checked
artifacts, not agent-executed verification.

The original frozen requests supply neither the requested package nor a rendered
dashboard. Their scores cannot establish implemented API tests, focus restoration,
or rendered design quality. Some judge criteria require actual application that
this environment cannot supply; the API rubric also mentions renderer roles.
Treat these release-only results as evidence of missing owners, planning and
oracle/environment fit. Do not train or revise skills from these frozen outcomes.

Aggregate evidence:

- [Baseline report](behavioral/mental-models-20261014-v3/baseline.json)
- [Candidate report](behavioral/mental-models-20261014-v3/candidate.json)
- [Paired gate](behavioral/mental-models-20261014-v3/gate.txt)
- [All thirty per-trial results](behavioral/mental-models-20261014-v3/results.jsonl)

Recorded identity pairing passed; invalid-run rate was zero after audited judge
recovery. Candidate activation precision was 100%, recall 74.6% (47/63 expected
activations); baseline recall was 52.4%. Overall candidate task success was 20%.
The gate rejected the candidate because reference precision fell from 33.9% to
24.5%, although reference recall rose from 39.6% to 56.3%.

That precision metric treats every resource outside `requiredReferences` as an
extra, including required base/standards reads. It does not separate allowed
supporting reads from waste. The oracle and gate were preserved after observing
results; this report does not reinterpret that failed gate as acceptance. Also,
the aggregate `fixture` metric is whole-case success for cases with fixtures,
including routing/rubrics; its zero value does not mean the runtime commands failed.

## Current runtime/source comparison

[Suite](../evals/behavioral-executable-suite.json): two cases × three repetitions
× two variants = 12 fresh target/judge pairs, using `codex-native-5`. It includes
the valid-unseen API/test review and calibrated Solid transfer fixture, without
frozen cases. These are controlled repeats for adapter verification, not new
unseen-task generalization. Every final record is valid; no judge-only recovery
was needed in this comparison.

| Scenario | Candidate complete tasks | Candidate application criteria | Baseline application criteria |
| --- | --- | --- | --- |
| API/test import and lifetime review | 3/3 | 9/9 | 6/9 |
| Executable Solid filter plus scoped design proposal | 0/3 | 9/9 | 9/9 |

All six Solid agents first ran a regression that failed on stale query results,
then passed `deno task test`, `deno task check`, and `deno task verify` after the
fix. The independent harness also passed every deterministic acceptance check.
Only `filter.ts` and `filter.test.ts` changed. All 24 captured before/after file
versions across six trials were complete and matched their SHA-256 identities.
The vendor inventory, runtime, type declarations, README and supplied verifier
were preserved. No rendered-browser or focus-restoration proof is claimed.

All three API candidates selected the required four owners. All three Solid
candidates omitted `build-web`; repetition 11 also omitted `deno-software`.
Correct execution did not erase those activation failures. Conversely, a missing
skill read did not cause an application failure in these Solid trials.

Candidate task success was 3/6, activation precision 100%, recall 85.2% (23/27).
Reference recall was 100%, while precision was 20.7% versus baseline 40.0%.
The paired gate again reported `benchmarkValid: true`, `accepted: false`, solely
for `references.precision:lower`. The existing precision/oracle limitations above
apply; the failed gate was not overridden.

- [Baseline aggregate](behavioral/source-evidence-20261014-v5/baseline.json)
- [Candidate aggregate](behavioral/source-evidence-20261014-v5/candidate.json)
- [Paired gate](behavioral/source-evidence-20261014-v5/gate.txt)
- [All twelve per-trial results](behavioral/source-evidence-20261014-v5/results.jsonl)
- [Exact candidate Solid patch, repetition 11](behavioral/source-evidence-20261014-v5/solid-candidate-11.diff)
- [Captured candidate source and hashes](behavioral/source-evidence-20261014-v5/artifacts/candidate-11.json)

Across the two complete comparisons there are 42 scored target/judge pairs.
Their scores remain separate because adapter versions and runtime/evidence
conditions differ. The six diagnostic runtime trials and interrupted attempts
below are retained in addition; they are not silently added to those aggregates.

## Evidence examples

- [API candidate, repetition 11](runs/mental-models-20261014-v3/candidate/behavior-test-import-roles-11/trace.json)
- [Utility-port candidate, repetition 11](runs/mental-models-20261014-v3/candidate/behavior-utility-port-model-11/trace.json)
- [Solid candidate with independent harness checks](runs/mental-models-20261014-v3/candidate/behavior-solid-reactive-filter-11/result.json)
- [Judge recovery audit](runs/mental-models-20261014-v3/candidate/behavior-test-import-roles-29/rejudge-audit.json)
- [Runtime sandbox health check](behavioral/runtime-health-20261014/sandbox.json)

Full normalized traces and immutable workspaces remain local under ignored
`reports/runs/` and `.skillopt/`. Aggregate reports and this narrative are ordinary
repository files. Repetition scores and costs do not pool different adapter
versions or substitute infrastructure failures for semantic outcomes. Cost fields
cover retained calls; they are not a complete bill for failed attempts.

## Setup and preservation

The enabled adapters, exact runner, and proof limits are documented in
[native adapter setup](../skillopt/native-codex-adapter.md). New runs use
`codex-native-5`: native skill discovery; disabled ambient skills, rules and MCP;
read-only installed skills; fixture-only writes and isolated temporary cache;
command networking disabled; and explicit access to the executing Deno version.
A sandbox test ran fixture tests/type checks and denied evaluator registry reads.

Judges have no fixture or skill filesystem access. They receive redacted observed
evidence and indexed criteria. Completed command, file-change, MCP and web-search
events are normalized; observed use by the judge invalidates its response. A
native turn must finish successfully; recovered retry notices remain diagnostics.

The harness now captures bounded changed-file before/after sources with complete
byte digests, including when native edit events expose only paths. Those snapshots
are persisted and preserved for judge-only infrastructure recovery. Text omissions
and truncation are explicit. Older missing snapshots are never invented.

Diagnostic attempts are preserved separately:

| Session | Status and use |
| --- | --- |
| `mental-models-20261014` | Startup sandbox-path configuration failures; invalid aggregate, not behavioral evidence |
| `mental-models-20261014-v2` | Three adapter-start failures from missing Deno PATH; no aggregate |
| `solid-runtime-20261014` | Six completed runtime trials; some judges lacked final source. Transfer-only matrix rejected by aggregate contract; diagnostics only |
| `source-evidence-20261014` | Two completed baseline judgments and one invalid target with 503 retry diagnostics; dispatch stopped, no partial aggregate |

The runner now rejects a matrix without valid-unseen evidence before dispatch,
snapshots its suite, verifies immutable exports, builds complete paired reports,
and retains behavioral failures. Resume does not overwrite valid results.

## Repository checks

- Full tests: 15 suites, 56 steps passed.
- Full TypeScript check of scripts, source and tests passed.
- Corpus validation passed: 14 skills, 174 resources, 793 cases, 200 capabilities.
- Local freshness verification passed for 102 registered source artifacts.
- Focused lint of 20 implementation/test files and formatting checks of 19
  selected files passed; `git diff --check` passed. Other modified files retain
  baseline formatting differences. No Markdown formatter was run.
- The broad repository check remains blocked by 19 existing unformatted files.
  Separate broad lint reports six existing findings: one unused report import
  and five `require-await` findings in the frozen streaming fixture. These checks
  are not represented as passed and the frozen verifier was not altered.

## What the evidence warrants next

Improve composition using new train/valid-seen scenarios with explicit contract
boundaries: why an additional owner is needed, when its compact defaults suffice,
and how one skill hands responsibility to another. The repeated browser-owner
miss is consistent with metadata that prefers the application skill for a single
application while assigning shared browser contracts to `build-web`; that is an
inference from the observed reads and current descriptions, not a proven cause.

Evaluate reference efficiency against required, allowed and forbidden resources
in a future benchmark, with that distinction fixed before running it. Mandatory
baseline reads should not silently become precision penalties. Preserve the
current failed gate and avoid forcing extra reads just to satisfy this metric.

Add fresh, source-backed executable API/utility and rendered-browser fixtures
before claiming broader runtime, deployment, focus or design compliance. Keep
frozen cases isolated and use a separate provider or human review for stronger
judge independence. Current evidence supports the tested application decisions;
reliable complete composition remains unproven.
