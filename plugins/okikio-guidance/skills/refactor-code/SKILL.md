---
name: refactor-code
description: Refactor or migrate code and cut consumers over to a replacement while preserving explicit behavior. Use for obsolete-path removal, package reorganizations and compatibility cutovers; retain domain and runtime owners.
---

# Refactor code

Apply the shared engineering contract. Consult [software quality](references/shared/guides/software-quality.md)
for relevant decisions. Keep one plan and completion verdict across skills.

Read [refactors and migrations](references/refactors.md) before cutover and [implementation](references/implementer.md) for a complete change. Use [cases](references/shared/references/cases.md) for ambiguous scope. Trace the current runtime entrypoint and every consumer before editing; a new helper with direct tests does not establish adoption.

Create required-end-state and removal inventories. Characterize inputs, outputs, errors, timing, permissions, ownership, cancellation, cleanup, persistence and measured guarantees. List deliberate behavior changes separately. Use an atomic replacement when all consumers can move; use an explicit staged migration only when the system requires it, with an owner and removal condition.

Update real registration, exports, imports, dependencies, config, generators, fixtures, benchmarks, comments and docs together. Search old identifiers and retrace the runtime, including dynamic registration. Keep dirty user work intact. Select build-data for persistence decisions, build-workflows for recovery, and actual domain/runtime owners. Never redesign a database or UI merely because this refactor touches guidance about it.

Run focused characterization, affected full checks and real public-path verification. Use verify-behavior for a distinct evidence pass. Do not report complete while an obsolete path remains authoritative.

## Project procedures

When the project adopts this playbook, use its procedure and evidence gates: [Handbook](references/shared/handbook/architecture/README.md), [Task prompts](references/shared/handbook/tasks/README.md).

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
