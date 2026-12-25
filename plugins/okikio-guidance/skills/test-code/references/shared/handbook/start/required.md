# Engineering contract

Deliver the requested result for its human maintainer. Establish the actual
revision, scope, existing work and relevant connected systems before changing
code. Preserve authorized project decisions and resolve material uncertainty
with current source and direct evidence.

- Reuse the selected project's existing utilities, packages and public APIs.
  Trace consumers and connected systems before inventing or replacing a contract.
- Use declared workspace or package exports between package owners; relative
  imports within one owner are valid. Keep files cohesive, normally within
  300–500 lines, and package folder depth within the configured limit.
- Write concrete names, useful public TSDoc and important internal and field
  comments. Explain behavior, ownership, defaults, failure and cleanup. Prefer
  interoperable serialized contracts and derive types from executable schemas.
- Remove obsolete code after migrating its actual consumers, tests, exports,
  config, persisted data and docs. Do not preserve compatibility without a need.
- Scale planning to scope. For substantial work, maintain a stable system plan,
  a workstream plan and replaceable, precise task plans. Keep decisions in ADRs.
- Use native tasks, parallel independent work and verified cache reuse. Honor
  project checks and cost limits. Use native GitHub PR stacks when selected;
  aim for coherent 15–20-file review units, not quotas. Keep formatting separate.
- Use the authorized credentials and tools for the selected destination. Reuse
  established authorization; report actual access failures without exposing secrets.
- Prove required behavior using tests, types, builds, inspected artifacts and
  real consumers as applicable. Reuse valid evidence; report failures and unrun
  checks. Preserve recoverable source and never claim unsupported completion.

## Find the contract for the next decision

Use the [capability router](../../START.md) and [shared quality contract](../../guides/software-quality.md)
for the relevant decision, not as an additional startup reading checklist.
Use the [playbook](../playbook.md) for execution strategies, the
[product method](../../guides/product/README.md) for planning and experiments,
and the [project contract](../profiles/project.md) to identify connected systems.
The [structure guide](../../guides/naming-and-folder-structure-guide.md),
[engineering standards](../../guides/engineering-standards.md),
[comments](../../references/comments.md), [documentation](../../references/docs.md),
[testing](../../references/testing.md), [benchmarking](../../references/benchmarks.md),
[utility selection](https://github.com/okikio/skills/blob/c9e7840b1eb3fc38715a244ae98eac5a4880d0c5/standard/skills/use-utils/references/projects.md),
[PR preparation](https://github.com/okikio/skills/blob/c9e7840b1eb3fc38715a244ae98eac5a4880d0c5/standard/skills/prepare-pull-requests/SKILL.md) and
[evidence and completion](evidence.md) own the detailed contracts. Load detail
when it can affect a decision; do not repeat reads or verification without new inputs.

Apply the [generic profile](../profiles/generic.md) unless the project selects
[Kaiju](../profiles/kaiju.md). Keep project bindings outside shared guidance.
The [adoption](../adoption.md) and [instruction checks](../engineering/instructions.md)
explain executable enforcement and how to measure model behavior.
