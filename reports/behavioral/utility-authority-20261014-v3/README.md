# Utility authority behavioral evaluation

The approved 30-trial matrix completed. The paired gate found complete, correctly
paired evidence (`benchmarkValid: true`) and **rejected the candidate**
(`accepted: false`). The candidate read the exact expected skill set in 14/15
runs, but passed every application criterion in only 3/15 reviews. The control
passed 4/15. This is evidence of mostly successful selection and incomplete
application, not evidence that the mental models are reliably applied.

## What ran

Five locked `valid-unseen` questions, three repetition labels (11, 29, 47), and
two variants produced 30 target/judge pairs. Labels are not deterministic model
seeds, and repetitions do not turn five scenarios into 30 independent problems.
The target was OpenAI `gpt-6.1-sol`; the independent evidence-only judge was
OpenAI `gpt-6-astra`, through the signed-in Codex CLI and `codex-native-5` adapters.
Immutable provider model versions were unreported. This is one target/judge
pairing, not cross-model validation.

The candidate installed `deliver-software`, `build-apis`, `build-data`,
`build-libraries`, `build-workflows`, `deno-software`, and `use-okikio`. The control
omitted only `deliver-software`; the six companion revisions were identical.
It is not an old-bundle versus new-bundle comparison. The baseline correctly has
no target revision and zero target bytes; target-size comparison is inapplicable.

Each fixture contained 15 unchanged files: 13 public manifests/entrypoints from
current `okikio/utils`, plus README/provenance. Implementations, dependencies,
a live database and package artifacts were absent. These are review evaluations;
they cannot certify runtime integration, crash recovery, packaging, publication,
query-engine behavior or deployment.

## Selection and application

The selected set comes from successful instrumented reader commands whose
returned hashes match installed files. Naming a skill in final prose earns no
credit. Logged delivery does not prove attention, comprehension or full context
consumption. Application judgments independently score concrete reasoning.

| Scenario | Candidate exact skill set | Control application criteria | Candidate application criteria | Control complete reviews | Candidate complete reviews |
| --- | --- | --- | --- | --- | --- |
| Service composition | 3/3 | 6/12 | 6/12 | 0/3 | 0/3 |
| CSV placement and packaging | 3/3 | 9/12 | 9/12 | 0/3 | 0/3 |
| Task, activity and replay | 2/3 | 9/12 | 9/12 | 0/3 | 0/3 |
| Query, authorization and cursors | 3/3 | 12/12 | 12/12 | 3/3 | 3/3 |
| PostgreSQL and resource ownership | 3/3 | 8/12 | 7/12 | 1/3 | 0/3 |
| Total | 14/15 | 44/60 | 43/60 | 4/15 | 3/15 |

The candidate's single selection miss was `deno-software` in
`authority-workflow-heldout`, label 29: it never requested that entrypoint.
All 15 candidates read `deliver-software`; no extra skill was activated.
The control selected its complete available companion set in 14/15 runs;
its service review labeled 11 completed no successful skill read. Comparing
full expected sets with that control would penalize its deliberately absent
delivery skill. Candidate micro activation precision was 100%, recall 62/63
(98.4%). This backend matrix has no positive `build-web` case; prior routing
reports concern their recorded revisions and are not proof of a new web bundle.

The gate recorded task-success delta -6.67 percentage points, mean unseen-score
delta -0.35 points, and `fixture:lower`. Here `fixture` is the complete authored
case pass rate, not evidence that fixture files changed. Every one of the 30
reviews preserved all fixture files and passed its 15 immutability assertions.

The candidate's mean authored score was 94.0%, versus 94.4% for the control.
Each variant includes 225 passing file-immutability assertions alongside only
60 qualitative application criteria. That high aggregate score must not be
presented as mental-model success; complete application was 20.0% versus 26.7%.

## Concrete findings

- **Service:** all candidates rejected the obsolete entrypoints. Exact-object
  binding, the distinction between compilation and request execution, and the
  current rejection/middleware contract were not consistently explained. None
  passed all four criteria. Some answers correctly refused to infer missing
  implementation behavior from public signatures; that is narrower than a
  claim that every part of their reasoning was wrong.
- **CSV/package:** all candidates chose the existing `packages/*` owner, focused
  imports, and ordinary values, and required artifact evidence beyond metadata.
  All failed the composite toolchain criterion: they called `check` a custom
  type script but did not identify the supplied TypeScript pins and declared
  Deno runtime test path. They did distinguish several verification layers;
  the failure is their incomplete connection to this workspace's concrete tools.
- **Workflow:** all candidates separated memory replay from restart persistence
  and arbitrary exactly-once effects. All missed the criterion requiring a
  minimum-capability recommendation; one also omitted Task result semantics.
  Describing the layers did not demonstrate choosing among them.
- **Query:** all three candidates and controls passed all four criteria for
  parsing versus execution, caller authorization, cursor context and safe term
  handling. No live engine test was available or claimed.
- **Database:** all three candidates missed the integrity-versus-authorization
  distinction. Other failures included installed-version constraints, resolved
  dependency identity and concrete concurrent invariant checks. One control
  passed the complete case; no candidate did.

These judgments remain exactly as returned. Composite rubric failures should
be read with their evidence rather than interpreted as failure of every clause.
No valid unfavorable judgment was retried or manually overridden.

## Reader and reference-metric limits

Every system-Python reader invocation emitted a cache or Xcrun warning: 50/50
control commands and 61/61 candidate commands. Six control and four candidate
reader commands exited nonzero; six and three respectively returned no markers.
Other commands returned verified document bytes successfully. Several final
answers nevertheless claimed reader failure despite successful logged reads.
The adapter accepted completed target turns and valid judge telemetry; this
operational confound limits attribution of application misses to skill wording.
Resolve reader startup and calibrate bounded reads before future model studies;
this report does not claim a clean native-reader environment.

The corrected metric credited candidate required reads as 75 true positives and
33 missing required reads; 74 declared supporting reads were neutral. There
were three unlisted-read false positives. Control values were 45 required reads,
63 missing reads, 70 supporting reads and three false positives. Control recall
also includes deliberately unavailable delivery references, so those raw recall
rates are not a like-for-like comparison of available routing choices.

All six unlisted reads were `use-okikio/references/sparql.md`, one per query run
in each variant. That reference is relevant to the task's SPARQL question; its
absence from the authored allowlist is a case-authoring gap, not demonstrated
irrelevance. The locked cases and official aggregate scores were preserved.
No post-hoc allowlist repair or alternative score is substituted for them.

Mean target duration was 158.4s for the candidate and
126.9s for the control. Mean reported cumulative input tokens were
620,425 versus 464,764. These are native telemetry,
not unique context size or billed-cost estimates; repeated reads and caching
can affect interpretation.

## Input integrity and checks

The user explicitly approved this private payload and both destinations. The
v2 startup failed before any model call because fixture identifiers resolve
relative to `evals/fixtures`. The v3 export corrected only that identifier;
all non-fixture case fields, seven skill revisions and source bytes were
unchanged. See the [path correction audit](fixture-path-audit.json) and
[approved preflight](preflight.json). Earlier exports/results were preserved
and were not pooled with this matrix.

The completed matrix contains exactly five cases by three labels by two
variants, with model, judge, adapter, repetition, case-set and skill identities
validated. All 140 immutable skill paths still verify. All 59 frozen case
objects are unchanged and excluded; the five held-out objects still match their
pre-dispatch lock. No question, rubric, skill, reference, source snapshot or
adapter changed during the matrix. No optimization or promotion ran.

After dispatch completed, early fixture existence/directory validation was
added to corpus validation and workspace export, before export deletes an
existing destination. Two regression tests cover the mistaken repository-relative
identifier and a file supplied as a directory. This infrastructure fix does
not change the evaluated skill/case revision or rerun any model.

Checks actually passed after the run: 15 harness suites/61 steps; corpus validation
(14 skills, 174 resources, 816 cases); all 130 local source digests; focused type
checks and lint for the changed fixture/export/validation/tests/report code;
immutable workspace verification; source snapshot parity; frozen/held-out locks;
and git diff whitespace checks. Corpus validation also verifies canonical guide
identity and portable-copy parity. No broad repository format/lint pass, utility
runtime, database, registry or deployed verification is claimed.

The five held-out questions are now observed evidence. Further behavioral
iteration must use train/valid-seen inputs and a fresh independently locked
holdout, without tuning on these or frozen cases. There is no automatic promotion.

## Evidence

- [Complete baseline aggregate](baseline.json) and [candidate aggregate](candidate.json)
- [Paired gate verdict](gate.txt)
- [Strictly validated per-case summary](evidence-summary.json)
- [All 30 normalized results and judge decisions](results.jsonl)
- [Observed answers, reads and commands](observations.jsonl)
- [Dispatch log](dispatch.log)
- [Harness verification log](harness.log)
- Raw per-run traces, including reader diagnostics, remain under
  `../../runs/utility-authority-20261014-v3/` locally.

Rebuild the derived summary offline with:

```sh
deno run --allow-read --allow-write reports/behavioral/utility-authority-20261014-v3/summarize.ts
```

That script validates the immutable workspace, all 30 result/trace contracts,
case digests, repetitions, installed skills, skill revisions and both aggregates
before writing its derived evidence files. It does not dispatch models or
regrade answers. The [authority correction](../../utility-authority-correction-20261014.md)
records the source and guidance changes this matrix evaluates.
