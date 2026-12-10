---
name: prepare-pull-requests
description: Prepare source-grounded pull request titles, descriptions and reviewer handoffs. Use for a concrete review narrative and validation limits; writing a draft does not authorize opening, merging or publishing a PR.
---

# Prepare pull requests

Read [software quality](../../guides/software-quality.md) before starting.
Comments, documentation, names, imports and verification apply to this work even
when no companion skill is selected. Follow the linked decision owners when
their contracts are in scope, and recover any truncated required read. Keep one
plan and verdict with the domain and runtime owners; stop expanding references
when the applicable rules and source behavior are understood.

Read [pull request prose](references/pulls.md). For a diagram read [diagram fidelity](../../references/diagrams.md); for substantial explanation use the relevant [plain-English sections](../../guides/writing-technical-docs-in-plain-english-handbook.md). Inspect the actual final diff, controlling source, callers and checks before describing it.

Lead with the concrete problem, resulting behavior and mechanism. Preserve the complete causal explanation for a reader without chat history. Scale detail: a local fix may take two sentences; a multi-component change needs customer outcome, user steps and system handoffs, with failures and recovery. Link review priorities and deep detail after the useful opening.

Distinguish implemented behavior, future design and live verification. State exact tests and material gaps; never copy a plan as deployed proof or invent a percentage, integration or successful migration. Diagrams must preserve relevant branches and authority, and each arrow needs evidence. A draft request is read-only; use available authorized publication tooling only when explicitly asked to open/update a PR. Shared comments/docs/naming/imports/readability/correctness duties also apply to the code being explained.

## Project procedures

When the project adopts this playbook, use its procedure and evidence gates: [Agent execution](../../handbook/agents/README.md).

## Resource navigation

The [complete resource index](references/resources.md) lists this capability’s maintained detail and assets. Use it only to
locate a decision-specific resource; it is not a reading checklist.
