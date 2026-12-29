---
name: verify-behavior
description: Validate a changed contract and execute the real CLI, artifact, package consumer or service workflow to establish evidence. Use for verification and completion audits; verification itself does not authorize implementation fixes or live external mutations.
---

# Verify behavior

Apply the shared engineering contract. Consult [software quality](references/shared/guides/software-quality.md)
for relevant decisions. Keep one plan and completion verdict across skills.

Read [validation](references/shared/references/validator.md) for internal contracts and [verification](references/verifier.md) for the real consumer workflow. Read [delivery evidence](references/shared/references/delivery.md) for multi-surface reconciliation. Keep those proof levels separate: a green type check or source test cannot establish an unrun built artifact or native runtime.

Use [experiments](references/shared/guides/product/experiments.md) to choose the smallest
execution that can answer the current product question. Verify early when a
direct operation is available; do not reserve all evidence for final integration.
Keep direct component, application, and customer-outcome claims separate. A
contradicted hypothesis can complete an investigation while the requested
product fix remains open. Publish the observation and next decision as an
[anchor](references/shared/guides/product/anchors.md), including failed or blocked attempts.

Name the exact target, inputs, runtime, artifact, credential owner and permitted state changes before executing. Use disposable fixtures and reversible local workflows where applicable. Inspect package/archive contents, extract or install the exact produced artifact in a clean location, and exercise its public entrypoint. Check output/state and cleanup, not exit code alone. Never use production credentials or external writes merely to make a verification claim.

Inspect comments, docs, names, imports and readability as part of validation. Do not edit the implementation during a verification-only request. Report each required scenario as observed, failed or blocked, with commands and limits. Reconcile request, plan, actual implementation and proof; one passing scenario cannot erase a failed or unrun required scenario. Suggest a concrete next step rather than substituting mock evidence for a real capability.

## Resource navigation

The [complete resource index](references/resources.md) lists this capability’s maintained detail and assets. Use it only to
locate a decision-specific resource; it is not a reading checklist.

## Project procedures

When the project adopts this playbook, use its procedure and evidence gates: [Task prompts](references/shared/handbook/tasks/README.md).

For any project using the pack, see [Product development](references/shared/handbook/product/README.md).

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
