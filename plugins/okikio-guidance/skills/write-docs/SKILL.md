---
name: write-docs
description: Write, restructure or review technical documentation, API comments and explanatory diagrams from verified contracts. Use for tutorials, how-to guides, reference and explanations; ordinary code work already includes affected docs through shared quality.
---

# Write docs

Apply the shared engineering contract. Consult [software quality](references/shared/guides/software-quality.md)
for relevant decisions. Keep one plan and completion verdict across skills.

Read [documentation](references/shared/references/docs.md), [comments](references/shared/references/comments.md) for source/API prose, and [diagram fidelity](references/shared/references/diagrams.md) for diagrams. Use the relevant [plain-English sections](references/shared/guides/writing-technical-docs-in-plain-english-handbook.md) for substantial text. Read [documentation types](references/documentation-types.md) to choose the reader's primary task, shape tutorials/how-to/reference/explanation, connect their navigation and check the result. Infer supplied audience and goals before asking for missing context.

Start from a real complete example or concrete reader problem, then explain contracts and details in useful order. Preserve technical nuance and distinguish implemented facts, proposals and open questions. Follow source exports, callers, errors, ownership and supported runtime before asserting behavior. Comments include important private invariants, not only exports; avoid narrating trivial syntax.

For plans, discovery notes, or progress updates, use
[anchors](references/shared/guides/product/anchors.md) and
[planning](references/shared/guides/product/planning.md). Lead with the customer question,
actual observation, scope, product meaning, and next decision. Keep raw evidence
traceable and preserve unsuccessful or inconclusive results. Research claims
and implementation activity do not become observed product outcomes through
wording. Use exact commands, paths, and metrics only when verified.

Use tutorials for learning, how-to for completing a task, reference for lookup and explanation for reasoning, without stripping essential context just to enforce a category. Name assumptions and unrun steps. Diagrams must show actual state, authority, failures and recovery; label proposed edges. Check examples, commands, local links and navigation. Review the actual result as a reader without the chat. Documentation work does not authorize product behavior changes or live operational commands.

## Project procedures

When the project adopts this playbook, use its procedure and evidence gates: [Project record](references/shared/handbook/project/README.md), [Writing procedures](references/shared/handbook/procedures/writing/README.md).

For any project using the pack, see [Product development](references/shared/handbook/product/README.md) and [Task prompts](references/shared/handbook/tasks/README.md).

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
