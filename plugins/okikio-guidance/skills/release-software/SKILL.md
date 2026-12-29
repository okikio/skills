---
name: release-software
description: Prepare or execute an authorized package, application or workspace release, changelog and consumer verification. Use for release sets, artifacts, immutable versions and partial-publication recovery; candidate preparation does not authorize publication.
---

# Release software

Apply the shared engineering contract. Consult [software quality](references/shared/guides/software-quality.md)
for relevant decisions. Keep one plan and completion verdict across skills.

Read [release execution](references/releases.md) and [changelogs](references/changes.md) for their respective decisions. Identify exact source/version authority, internal dependency ranges, release set, targets, candidate bytes and upgrade path. Run the repository's selected generators and release gates rather than introducing another stack.

Inspect the shipped artifact and clean-consumer behavior, including exports, metadata, excluded fixtures/secrets, runtime claims and migration impact. Candidate preparation and publication are separate permissions. Before an authorized external write, establish account/target, immutable version availability, consequence, order and recovery. Do not publish, tag, deploy, notify or charge merely because release tooling changed.

For multiple targets, capture independent immutable results. If one succeeds and another fails, report the partial release and forward-fix plan; never erase an already-public result or overwrite an immutable version to claim success. Verify from the actual registry/deployment when authorized; local workspace imports do not establish public installation. Write outcome-focused notes with explicit breaking actions. Do not claim an unmeasured speedup or bury blocked gates. Use commit-changes and prepare-pull-requests only when those artifacts are requested.

## Project procedures

When the project adopts this playbook, use its procedure and evidence gates: [Procedures](references/shared/handbook/procedures/README.md), [Failure catalogue](references/shared/handbook/failures/README.md), [Task prompts](references/shared/handbook/tasks/README.md).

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
