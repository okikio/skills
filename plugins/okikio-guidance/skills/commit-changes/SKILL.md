---
name: commit-changes
description: Group authorized worktree changes into coherent commits and write source-grounded Conventional Commit messages. Use for partial staging, commit plans and local history; it does not authorize push or rewriting shared history.
---

# Commit changes

Apply the shared engineering contract. Consult [software quality](references/shared/guides/software-quality.md)
for relevant decisions. Keep one plan and completion verdict across skills.

Read the applicable sections of [commit guidance](references/commits.md) before staging or writing messages. Inspect status, staged changes, unpushed history and source hunks, not only a previous summary. Preserve user-owned staged and unstaged edits. Group by one behavior, contract or capability in dependency order; file boundaries are not commit boundaries.

Use partial/index-only staging where necessary and inspect the exact staged diff and whitespace checks for each slice. Do not stage every file because the worktree is dirty. Verify each factual claim against code, callers, tests and docs. A structural rename must not claim new behavior that already existed.

Follow the host/user message format before inherited examples. Keep subjects concrete and scannable; include bodies only when they explain a real reason or impact. Preserve a verified backup before authorized history rewrites. Local commit permission does not imply push, force-push, tagging or publication. Use prepare-pull-requests for reviewer prose and release-software for release execution. Shared obligations still apply to the committed artifact, not just message wording.

## Project procedures

When the project adopts this playbook, use its procedure and evidence gates: [Agent execution](references/shared/handbook/agents/README.md).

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
