# Route project instructions to the guidance

Root instructions carry the small contract that every engineering task needs.
The connected `.agents/` tree supplies detailed owners when the task reaches
their decisions. Keep project-specific facts in the parent repository and shared
methods in the collection. Read [adoption](../adoption.md) before selecting an
installation mode.

The whole-project builder renders the canonical [required contract](required.md)
into root `AGENTS.md` and rewrites its relative links. Prefer that reproducible
route for a new installation. A prose link alone does not cause every host to
load the linked file. Embedding the compact contract places its invariants in
the host's root instruction surface without importing the entire handbook.

## Integrate with existing instructions

Read the current root and scoped instruction files before editing. Preserve
their precedence and project decisions. If retaining the current root file,
merge the rendered required contract as one bounded section and keep its
authored owner recorded. Regenerate that section from the same owner when it
changes; do not maintain a second hand-written ruleset.

Place that section near the beginning of the root instructions. Inspect the
complete instruction chain, including parent and project-specific text, against
the selected host's current context limit. The generated block has its own
budget; that does not measure instructions supplied by other owners.

Use actual Markdown links for routes. From root `AGENTS.md`, the required
source is `.agents/handbook/start/required.md`, the capability router is
`.agents/START.md`, and the shared quality guide is
`.agents/guides/software-quality.md`. Verify those paths in the installed tree.

Add the verified project facts alongside the rendered contract:

```text
Guidance profile: personal or kaiju, selected explicitly for this project.
Guidance identity: installation revision and manifest, or source submodule SHA.
Project record: the existing location for task state and acceptance evidence.
Tooling: the actual runtimes, native task entrypoint and supported environments.
Verification: the implemented project checks and their expected failure behavior.
```

Replace these descriptions with facts; they are not executable configuration.
The [project profile](../profiles/project.md) records the relevant evidence.
Do not add a runtime or deployment system because a guidance example uses it.

For Claude Code, root `CLAUDE.md` imports the root contract with:

```text
@AGENTS.md
```

Preserve any existing Claude-specific instructions. This import routes project
instructions; native Claude skill discovery uses the generated `.claude/`
adapter in a whole-project installation. Codex's native `.agents/skills`
discovery has a different contract. Validate both selected host surfaces using
[instruction checks](../engineering/instructions.md).

## Preserve the route through interruption

Keep the current objective, constraints, profile, source identities, decisions,
actual check results and next action in the project's existing task record.
Root instructions should route a resumed task to that record. Recheck the
working directory, branch, guidance revision and outstanding work before using
old evidence to support a new completion claim.

After integration, inspect every link and named command in the actual installed
files. Start a fresh session and test one real task, then record what was
observed. Saving or importing a file does not prove that an agent followed it.
