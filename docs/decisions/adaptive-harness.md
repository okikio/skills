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
