---
name: review-code
description: Review code or a diff for correctness, comments and documentation, naming, imports, file structure, formatting, readability, tests and relevant performance claims. Use for code review or a maintainability audit; a review does not authorize fixes.
---

# Review code as a complete maintained artifact

Apply the shared engineering contract. Consult [software quality](references/shared/guides/software-quality.md)
for relevant decisions. Keep one plan and completion verdict across skills.

A review includes comments, TSDoc, affected documentation/examples, function and
file naming, imports/exports, formatting, structure, readability and correctness.
They are part of reviewing code even when the user does not name them. Tests and
performance evidence are reviewed for the claims the change makes.

## Required reading

Read required resources in bounded outputs, one file or section at a time;
do not concatenate the entire reference/guide tree. If a tool truncates a
required read, recover the omitted portion before relying on it. For the
decision-triggered resources below, find the relevant headings and read
those sections. A listed filename or truncated output is not a completed
read; report any consequential unavailable guidance.

Read these before evaluating a non-trivial review:

- [Quality obligations](references/shared/guides/software-quality.md): the complete task scope, source precedence and companion selection.
- [Review procedure](references/shared/references/review.md): trace owners/callers, prioritize findings and tie each to a demonstrated consequence.
- [Comments and TSDoc](references/shared/references/comments.md): exports and important internal invariants, fields, lifecycle and fixture explanations; avoid coverage-only comments.
- [Documentation](references/shared/references/docs.md): verify examples and explanations, distinguish fact from proposal, and preserve technical detail in plain English.
- [Readability and ownership](references/shared/guides/readability-and-ownership.md): inspect the actual artifact from its maintainer's position, including connected user/system flows where relevant.

Read the applicable sections below before judging those decisions. These are
required by the decision, not optional because another skill could cover them:

| Decision being reviewed | Required detail |
| --- | --- |
| Function/field/type/file naming, folder ownership, namespace imports | [Naming and folder structure](references/shared/guides/naming-and-folder-structure-guide.md): current naming contract, functions, fields, namespace imports and file naming |
| Formatting, import layout, control flow or explanatory comments | [Formatting](references/shared/guides/code-formatting-guide.md): applying examples, scope, imports, control flow, comments and practical decision table |
| Types, schemas, exports, host globals or compatibility | [Standards](references/shared/references/standards.md), [TypeScript](references/shared/references/typescript.md), and [general design](references/shared/references/general.md); [base](references/shared/references/base.md) supplies inherited rationale when needed |
| Tests or assertions supporting the change | [Testing](references/shared/references/testing.md): independent oracles, lifecycle, real runtime proof and role-appropriate imports; follow aliases/helpers before reporting missing assertions |
| Performance claims or affected measured workloads | [Benchmarking](references/shared/references/benchmarks.md): files that only measure, equivalent and representative work, setup costs, output consumption and uncertainty; use benchmark-code for substantial measurement work |
| Substantial wording or document restructuring | [Plain technical English](references/shared/guides/writing-technical-docs-in-plain-english-handbook.md): choose the sections for the reader's question; formal STE applies only when requested |

## Review workflow

Read the applicable [product planning](references/shared/guides/product/planning.md) and
[anchor](references/shared/guides/product/anchors.md) sections when reviewing a plan,
investigation, or progress claim. Check whether the change answers a real
customer question, cheap decisive probes were used, scaffolding is justified,
and the claimed outcome matches the observed scope. A plausible implementation
or a green component check does not establish an unrun customer path.

1. Establish the requested mode, base/head/diff and scope. Preserve dirty work;
   inspect before writing. A review or audit authorizes findings, not edits,
   migrations, commits, installs or publication.
2. Trace definitions, public exports, callers, schemas, tests, benchmarks and
   affected documentation. Determine the actual runtime and domain owners; load
   companions for their decisions instead of guessing from a filename.
3. Follow common and failure paths. Check units, ownership, ordering, validation,
   cancellation, replay and cleanup where relevant. Inspect assertions, not only
   a green summary; compare descriptions/examples with real behavior.
4. Apply every quality obligation to this surface. Report substantive defects
   with path/symbol, trigger, consequence and a concrete correction or proof.
   Rank risks before style. Do not invent a bug to fill a category or penalize
   justified direct imports, framework conventions or self-explanatory glue.
5. Use the user's/host's review output format. Separate observed defects from
   proposals and unverified concerns. Report exact checks and material limits.
   Before finishing, reread the findings as a maintainer without chat history.

For example, a helper named in minutes that returns seconds requires tracing
its consumers and examples. A positive-number assertion does not establish the
unit contract. Review the misleading comment and README as well as the code.

## Project procedures

When the project adopts this playbook, use its procedure and evidence gates: [Failure catalogue](references/shared/handbook/failures/README.md), [Retrospective coverage](references/shared/handbook/failures/retrospectives/README.md), [Task prompts](references/shared/handbook/tasks/README.md).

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
