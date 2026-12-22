# Implement the authorized change

Use this reference after implementation is authorized. Carry the complete
requested result through source changes, consumer migration and verification.
The [refactoring procedure](refactors.md) owns cutovers and removal; the shared
[quality contract](../../../guides/software-quality.md) owns comments, naming,
schemas, tests and completion. A review-only request does not authorize edits.

## Establish the controlling source

Read the instructions that apply to the touched files and inspect current Git
state before editing. Preserve work that belongs to the user or another task.
Use an established research cache as a lead, then verify its conclusions against
the current source, dependencies, exports and tests.

State the intended result from the request and available evidence. Resolve
material unknowns through targeted inspection or a small direct probe. Ask only
for a decision that remains necessary and cannot be recovered from that evidence.
Continue useful authorized work while an independent unknown remains open.

Find existing implementations and maintained dependencies before adding new
mechanics. Check current primary documentation for version-sensitive APIs.
Preserve the exact name, version, deprecation and behavior that resolve the
question. Use the repository's research mechanism when one already exists.

## Change one coherent behavior at a time

1. Identify the controlling runtime path and every consumer affected by it.
2. Implement the smallest complete part that can provide useful evidence.
3. Check its actual result before extending the change to other consumers.
4. Move exports, imports, schemas, tests, benchmark names, configuration,
   generated output and documentation with their owner.
5. Remove obsolete paths after proving that no required consumer still uses them.
6. Continue until the full requested result is implemented and verified.

Prefer workspace search, symbol and edit tools when they provide the clearest
view. The terminal remains appropriate for tasks those tools do not cover and
for actual builds, tests and runtime execution. A tool preference must not hide
source evidence or prevent a necessary check.

Keep one-time bulk-edit scripts outside production source and inspect their
diffs. Add a recurring tool only when it has a maintained owner. Use the existing
runtime and dependencies; a temporary edit does not justify a new toolchain.
Delegate independent work when it can improve speed or review quality, with
explicit file ownership to prevent overlapping edits.

## Verify the finished result

Run the relevant type, lint and behavior checks for the changed contract, then
exercise the actual consumer or artifact. Verify failure, cancellation and
cleanup where those belong to the contract. Resolve changed-source type errors,
stale consumers and applicable instruction violations before declaring success.
Keep unrelated dependency upgrades and mechanical formatting separate.

Explain the resulting behavior, the exact checks that ran and any remaining
limits. A passing local test does not prove an unrun browser, deployment or
published package. Use the task's handoff requirements; no separate role template
is required.
