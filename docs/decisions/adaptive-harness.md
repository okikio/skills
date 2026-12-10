# Adaptive execution and deterministic engineering checks

Status: proposed for review. Date: 2026-12-09.

## Context

Repeated procedural instructions consume context without necessarily improving
engineering results. Incorrect workspace imports and deep package layouts can
also recur despite good prose. Humans own the maintenance cost of the result.
The [harness research](https://claude.dev/blog/unhobbling-agent-harnesses/) gives
us a reason to test simpler instructions, not to assume that removing a check
improves engineering quality.

## Decision

Keep project contracts and machine-checkable rules explicit. Select the guidance
needed for an actual decision instead of repeating a common reading checklist.
Keep stable system relationships separate from the workstream and task plans.
Use the existing AST-based import and export checks, and add a configurable
package-relative depth gate with exact-file exceptions. Keep semantic naming,
meaningful comments, deletion and architectural tradeoffs subject to review.

The source and installed tools use a pinned Deno runtime through Mise. The source
uses native Deno task dependencies for parallel independent checks. Installed
checks remain isolated from the consuming project's tooling. Preserve lockfiles,
required CI gates and truthful failure reporting. Use the native GitHub stack
API or CLI when a stack is required and verify membership after writing it.

## Consequences

Project records can name connected repositories without requiring blanket
cloning. Existing policy can adopt the new folder limit explicitly; generated
profiles default to four nested directories. Existing exact-file exceptions
remain reviewable. Toolchain and CI execution must be verified before publishing
a release. The comparative trajectory cases are hypotheses, not measured model
improvement. Evaluate cost per successful task and correctness before removing
any further instructions.

## Alternatives, evidence and review triggers

The consumer, the guidance installer and CI share the same project schema.
A consumer may choose a script naming policy or an artifact directory.
Maintainers decide whether names communicate intent. A regex cannot answer that
question. A skill describes a reusable approach. A task sequence remains a
strategy. Keep workarounds for model mistakes only while repeatable cases
demonstrate a need. No classification form is required.

A lint plugin can catch local syntax. Cross-package access also needs both
manifests, staged changes, deleted files and the policy revision. Reusing the
TypeScript parser and Git selection in the project checker keeps that evidence
together. An import rewrite could change condition selection, so the checker
suggests a unique export and defers the actual replacement to consumer tests.
Reconsider automatic edits if resolver and package tests can prove equivalence.

The discovery command reports candidates separately from dependencies.
A repository name does not establish a deployed version. Stack registration
uses the native REST contract through an authenticated CLI. The plan digest
detects changes to the observed PRs. A concurrent push is still possible, so
the command checks the result and requires fresh inspection after uncertainty.
Both commands reuse the internal argument parser. A public CLI with subcommands,
help and configuration precedence would justify evaluating Optique and LogTape.

Use the existing GitHub-hosted job here. Prefer Ubicloud where an organization
has enabled an appropriate runner and can measure cost and queue time for the
same workload. A runner change needs evidence of access, compatible platforms,
cache behavior and total cost. Keep organization-specific publishing workflows
with the participating repository. The source graph owns its concurrency.
Revisit scheduling when measurements show contention or repeated setup.
