---
name: benchmark-code
description: Design, implement or assess reproducible code benchmarks that only measure, with representative workloads, fair baselines, clear comments/docs, naming, imports, readable fixtures and honest performance interpretation. Use before you write or change a *.bench.ts file or use Mitata, and for measurement or performance claims, not routine code changes without a performance question.
---

# Measure behavior that tests already cover

Apply the shared engineering contract. Consult [software quality](references/shared/guides/software-quality.md)
for relevant decisions. Keep one plan and completion verdict across skills.

A benchmark file has one job: it measures. It has no assertion, no `--check`
mode and no other second mode. Correct output, authorization, ordering,
cancellation and cleanup belong to tests of the same operation. Timings are
never evidence for them. The benchmark still needs understandable source and
fixtures, comments, documentation, names, imports and formatting, even when only
this skill is selected.

## Required reading

Read required resources in bounded outputs, one file or section at a time;
do not concatenate the entire reference/guide tree. If a tool truncates a
required read, recover the omitted portion before relying on it. For the
decision-triggered resources below, find the relevant headings and read
those sections. A listed filename or truncated output is not a completed
read; report any consequential unavailable guidance.

- [Mitata](references/shared/references/tools/mitata.md): how to write the file, stop the
  compiler from removing the work, run it, and read the result. Read it before you
  touch a `*.bench.ts` file.
- [Quality obligations](references/shared/guides/software-quality.md): shared scope, source precedence and companion selection.
- [Benchmarking](references/shared/references/benchmarks.md): the full measurement contract, including memory, scaling, baselines, uncertainty and reporting.
- [Testing](references/shared/references/testing.md): where every correctness check lives: independent expected results, edge/failure cases and actual host behavior.
- [Comments and TSDoc](references/shared/references/comments.md): explain important internal workloads, corpus/seed/cache choices, units, ownership and performance-sensitive invariants.
- [Documentation](references/shared/references/docs.md) and [readability](references/shared/guides/readability-and-ownership.md): a maintainer must understand and reproduce the claim without the chat; distinguish measurements from proposals.

Before writing or judging names, files or imports, read the applicable sections
of [naming and folder structure](references/shared/guides/naming-and-folder-structure-guide.md).
Before formatting, read the applicable [formatting sections](references/shared/guides/code-formatting-guide.md).
Use [standards](references/shared/references/standards.md), [TypeScript](references/shared/references/typescript.md),
[general design](references/shared/references/general.md) and [base rationale](references/shared/references/base.md)
for type/schema, runtime, lifetime and API decisions. For substantial report
prose, use the relevant [plain-English sections](references/shared/guides/writing-technical-docs-in-plain-english-handbook.md).
A separate documentation or testing skill is not needed to make these
obligations apply. Select companions when their specialized decisions change.

## Measurement workflow

Start from the customer question and the decision that measurement can change.
Use the [experiment method](references/shared/guides/product/experiments.md) and
[metric scope](references/shared/guides/product/metrics.md). Try the existing operation
directly before adding a harness. Run the tests of the operation first, keep all attempts
and failed results, and separate a quick exploratory observation from a
comparative performance or reliability claim. Measure the larger customer path
when needed to establish whether the component explains the wait. Share useful
results as [anchors](references/shared/guides/product/anchors.md).

1. Define the user/system cost and claim, input/output contract, metric and
   authorized mode. Assessment is read-only; implementation permission does not
   authorize unrelated optimization, installs, external writes or publication.
2. Inspect the real public API, caller, selected harness and installed version.
   Identify runtime/domain owners and resource requirements. Use the repository
   runner; Mitata is the default where selected, not a second benchmark stack.
3. Find the tests that cover the measured operation and its inputs, and run
   them. If a case is missing, add it to the test suite: full outputs and
   meaningful edge cases, with expected results that the candidate did not
   compute. Never put that check in the benchmark file. Reject a candidate that
   fails a test; do not publish its speed ranking as an optimization.
4. Define realistic workload families, sizes, seeds/corpora, concurrency, limits,
   cache and cold/warm state. Name files/functions for what they measure and
   document non-obvious construction. Keep examples and commands reproducible.
5. Compare equivalent guarantees with an honest baseline. State setup,
   allocation, connection, validation and teardown costs inside/outside timing
   for each implementation. Consume outputs; guard against constant folding and
   hoisting. Label narrower comparisons; do not imply a cached/precomputed
   lookup measures fresh computation.
6. Run tests and measurements as separate commands. When you touch a benchmark
   that asserts results or has a check mode, move each check that no test covers
   into a test, then remove the mode and the task that runs it. For real
   databases/browser behavior use the owner’s explicit fixtures, never ambient
   production credentials. Check imports and cleanup in the measured host.
7. Measure with the installed harness API. Treat GC controls, hardware counters
   and memory probes as host-dependent. Keep ad-hoc sampling out of the hot
   callback unless sampling is the workload. Distinguish peak memory, retained
   memory, whole-process snapshots and per-operation costs.
8. Preserve raw runtime/host/harness versions, inputs, flags, concurrency,
   cold/warm state, baseline/candidate and attempts. Report distributions, noise,
   plausible physical causes, semantic/memory tradeoffs and uncertainty. Do not
   manufacture timings or tighten CI thresholds beyond a stable owner's budget.
9. Review source, comments, docs, names, imports and layout as one artifact.
   Confirm that no assertion or second mode is left. State correctness results separately from timings and unrun checks.
   If the workload is stale or results are unsupported, withdraw the claim.

The [benchmark guide](references/shared/references/benchmarks.md) retains the full source rules;
this workflow does not replace them. Use review-code for a broader diff review,
build-devtools for harness/CI mechanics, and domain/runtime companions when their
contracts are involved. Keep one investigation and report, not repeated plans.

## Project procedures

When the project adopts this playbook, use its procedure and evidence gates: [Engineering and CI](references/shared/handbook/engineering/README.md), [Task prompts](references/shared/handbook/tasks/README.md).

For any project using the pack, see [Product development](references/shared/handbook/product/README.md).

## Resource navigation

The [complete resource index](references/resources.md) lists this capability’s maintained detail and assets. Use it only to
locate a decision-specific resource; it is not a reading checklist.

## Work with the collection

Apply [shared quality standards](references/shared/guides/software-quality.md). Use the [skill map](references/shared/START.md) for related decisions. Look up companions by name in the installed catalog. If a required skill is missing, identify the gap before claiming full coverage. Keep one plan and one verification result.

## Optional companion skills

Links to other skills identify optional collaborators. Use a companion only when it is installed and relevant; otherwise perform the required checks with the available capabilities. Shared documents required by this skill are included in this bundle. Companion skills are not installed implicitly.

- `build-apis`
- `deno-software`
- `plan-changes`
- `prepare-pull-requests`
- `rust-software`
- `test-code`
- `use-okikio`
- `use-utils`
