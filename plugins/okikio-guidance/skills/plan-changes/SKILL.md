---
name: plan-changes
description: Frame customer outcomes, consequential unknowns, early experiments, and an actionable software change or migration plan. Use for product questions, evidence checkpoints, acceptance criteria, alternatives, dependency ordering, removal inventory, and verification planning; planning does not authorize implementation.
---

# Plan changes

Apply the shared engineering contract. Consult [software quality](references/shared/guides/software-quality.md)
for relevant decisions. Keep one plan and completion verdict across skills.

Lock the complete intended outcome, constraints, non-goals and observable acceptance criteria. Inspect repository instructions, exports, callers, tests, docs and existing mechanisms before proposing replacement code. Distinguish current behavior from target architecture.

Read [product questions](references/shared/guides/product/questions.md) and
[evidence-backed planning](references/shared/guides/product/planning.md). Establish the
customer decision, known evidence, consequential unknowns, and first direct
probe before substantial solution work. Extract supplied questions and resolve
technical unknowns through research and minimal experiments. Do not wait for
exhaustive certainty or ask the user to repeat a decision already supplied.

Bind each meaningful work item to verified files, symbols, contracts, tools,
expected outputs, failure/cleanup behavior, consumer migration, and acceptance
evidence. Explain important logic and conditional branches. Label proposed new
surfaces and untested APIs. Schedule early evidence checkpoints and use the
core product method's research/experiment cadence. A plan-only task may include
authorized read-only probes; it does not authorize implementation changes.

Read [planning](references/planner.md) and [delivery cases](references/shared/references/cases.md) before a substantial plan. Use [workflow](references/workflow.md) for research/reuse and [delivery evidence](references/shared/references/delivery.md) for broad acceptance and handoff. Read the [decision guide](references/shared/guides/how-to-justify-decisions-properly.md) when alternatives have material tradeoffs and the [PRD guide](references/shared/guides/prd-guide.md) when product scope needs specification.

Plan implementation, cleanup, validation, actual verification and final reconciliation separately. Enumerate every in-scope deliverable and what must stop existing. Name owners, ordering, failure/recovery and exact available verification targets. Ask only for information that changes the decision; do not repeatedly ask for supplied context. A plan remains read-only unless implementation is independently authorized.

## Project procedures

For projects using this playbook, the procedures and evidence gates are in [Start here](references/shared/handbook/start/README.md), [Handbook](references/shared/handbook/architecture/README.md), [Project record](references/shared/handbook/project/README.md), [Agent execution](references/shared/handbook/agents/README.md), [Task prompts](references/shared/handbook/tasks/README.md), [Product development](references/shared/handbook/product/README.md), and [Project profiles](references/shared/handbook/profiles/README.md).

## Resource navigation

The [complete resource index](references/resources.md) lists this capability’s maintained detail and assets. Use it only to
locate a decision-specific resource; it is not a reading checklist.

## Work with the collection

Apply [shared quality standards](references/shared/guides/software-quality.md). Use the [skill map](references/shared/START.md) for related decisions. Look up companions by name in the installed catalog. If a required skill is missing, identify the gap before claiming full coverage. Keep one plan and one verification result.

## Optional companion skills

Links to other skills identify optional collaborators. Use a companion only when it is installed and relevant; otherwise perform the required checks with the available capabilities. Shared documents required by this skill are included in this bundle. Companion skills are not installed implicitly.

- `build-apis`
- `deno-software`
- `prepare-pull-requests`
- `rust-software`
- `test-code`
- `use-okikio`
- `use-utils`
