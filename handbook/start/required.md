# Start every engineering task from the same contract

Read this page and the [shared quality contract](../../guides/software-quality.md)
at the start of an engineering task. Follow the [capability router](../../START.md)
to the selected skill, then read the detail required by the decisions below.
The current user request and target repository's instructions control scope.
These are personal engineering methods that can be applied to any project.

## Keep these invariants throughout the task

- Establish the intended result, actual source revision and existing work before
  editing. Compare divergent sources by ancestry and intent. A recent upload or
  remembered example does not establish the current implementation.
- Investigate consequential unknowns with current primary evidence and the
  smallest useful direct probe. State assumptions and preserve failed evidence.
  Continue authorized work when existing evidence already supports the next step.
- Give each rule, state class and resource one clear owner. Trace consumers,
  error paths, cancellation and disposal before changing a contract. Reuse the
  selected project's existing capability when it satisfies the requirement.
- Import across package owners through declared workspace, package or subpath
  exports. Relative imports within one owner remain appropriate. Do not reach
  through another package's private source to avoid declaring its dependency.
- Keep files cohesive and normally within 300–500 lines; smaller files are
  useful when their purpose is clear. More than 500 lines needs a rare, specific
  readability reason. Split by ownership and topic, keeping examples intact.
- Keep work understandable through concrete names, useful TSDoc, important field
  and internal-invariant comments, examples, tests and explanations. Executable
  schemas own validated data types; ordinary local values do not need new schemas.
- Complete consumer cutovers, including exports, test and benchmark names,
  discovery, configuration, generated files, documentation and decision records.
  Keep formatting-only work separate from behavior changes.
- Prefer coherent PRs of about 15–20 changed files. Do not pad a small change or
  break one safe migration into tiny dependent PRs. Explain a larger coherent
  batch through its behavior, ownership and review sequence.
- Use the project's existing test runner. Where Vitest is selected, verify the
  installed major and Vitest 5 Browser Mode capabilities before adding separate
  browser infrastructure. A DOM simulation does not prove browser behavior.
- Verify the claimed behavior through the relevant runtime, artifact or user
  action. Record passed, failed, blocked and unrun checks accurately. Preserve a
  recoverable result and report what remains before claiming completion.

## Load the detail for the decision

| Decision | Required owner |
| --- | --- |
| Scope, questions, experiments and task sequence | [Product method](../../guides/product/README.md), [playbook](../playbook.md) |
| Names, files, cohesive modules and complete renames | [Structure guide](../../guides/naming-and-folder-structure-guide.md), [refactoring](../../skills/refactor-code/SKILL.md) |
| State, composition, schemas, lifetimes and dependencies | [Engineering standards](../../guides/engineering-standards.md), then the selected domain/runtime skill |
| Comments, TSDoc, fields, documents and ADRs | [Comments](../../references/comments.md), [documentation](../../references/docs.md), [writing guide](../../guides/writing-technical-docs-in-plain-english-handbook.md) |
| Tests, benchmarks, builds and native commands | [Testing](../../references/testing.md), [benchmarking](../../references/benchmarks.md), [native tools](../engineering/native-tools.md) |
| Utility reuse and package identity | [Project utility selection](../../skills/use-utils/references/projects.md) |
| Commits, PR stacks, publication and recovery | [Commit changes](../../skills/commit-changes/SKILL.md), [PR preparation](../../skills/prepare-pull-requests/SKILL.md), [handoff](../engineering/handoff.md) |
| Installation, discovery or guidance changes | [Adoption](../adoption.md), [instruction routing](agents-fragment.md), [instruction checks](../engineering/instructions.md) |

Read a source before making the decision it governs. A resource index helps find
that source; it does not replace its rules. Recheck affected owners after
discovery reveals a new contract, while retaining one plan and one verdict.
Avoid loading unrelated guides merely to increase the reading count.

## Bind project choices without changing the shared method

Use the [generic profile](../profiles/generic.md) for the method and record actual
tools, hosts, utility source and acceptance evidence in the existing
[project contract](../profiles/project.md). Apply the [Kaiju profile](../profiles/kaiju.md)
only to Kaiju work. Personal utilities and Kaiju utilities are distinct sources;
similar package names do not establish compatibility or publication.

An installed rule can require an action. A deterministic check can reject a
broken link, missing resource or invalid artifact. Neither proves that a model
used the right judgment. Inspect representative task behavior and the actual
output as described in [evidence and completion](evidence.md).
