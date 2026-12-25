# Deliver recoverable source and truthful evidence

Before review, compare the final source with the intended outcome and current plan. Inspect the actual diff, output and affected consumers. Keep functional changes distinguishable from formatting or generated refreshes.

Group changes by coherent intent, capability or user behavior. Prefer PRs of
about 15–20 changed files when that forms a useful review unit. Smaller changes
do not need padding. A larger coherent migration is appropriate when splitting
it would leave broken consumers, duplicate ownership or repeated review setup.
Explain its dependency order and review route. Avoid a stack of tiny PRs created
only to meet a file count; every proposed stage must have a useful, verifiable
state. Follow [PR preparation](https://github.com/okikio/skills/blob/c9e7840b1eb3fc38715a244ae98eac5a4880d0c5/standard/skills/prepare-pull-requests/SKILL.md) for
the complete review and publication procedure.

Run relevant type checks, meaningful tests, reproducible dependency preparation, builds and output inspection. Exercise the installed package, executable, required host or user journey when making that claim. Stop optional repeated testing once the remaining concrete risk and required gates are resolved.

Record exact revisions, commands, environments, outcomes and failed or unrun checks. A successful local build does not establish remote CI; a push does not establish a published artifact. Verify each claim at its own destination.

Preserve recoverable source and the full plan, questions, observations, decisions, task status, active operations and next action under the project's history rules. Include dirty or untracked work that matters. Use the appropriate independent patches or ancestry-preserving bundle when required and verify read-back.

Explain the result from the maintainer's position: what changed, why, how to use it, the checks that support it and the material limits. Reconcile concurrent work at the combined revision before declaring that integration verified. Follow [resumption](../agents/resume.md) if work must continue later.

## Keep the native stack and human review in sync

When the project selects GitHub PR stacks, use its actual stack feature. Record
the native stack number, ordered PR numbers, branch heads, bases and required
checks. A chain of dependent branches alone is not a registered stack. Follow
[PR prose and delivery](https://github.com/okikio/skills/blob/c9e7840b1eb3fc38715a244ae98eac5a4880d0c5/standard/skills/prepare-pull-requests/references/pulls.md).
Use review comments and unresolved threads to guide the next batch; check them
when resuming, before updating a layer, and before an authorized merge. Avoid
constant polling. Verify CI for the actual head, and verify stack ancestry after
rebase or merge. Rebase merge where the repository permits it; never infer that
review, stack registration or required checks survived a changed head.
