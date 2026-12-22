# Route project instructions to the guidance

Root instructions carry the small contract that every engineering task needs.
The connected `.agents/` tree supplies detailed owners when the task reaches
their decisions. Keep project-specific facts in the parent repository and shared
methods in the collection. Read [adoption](../adoption.md) before selecting an
installation mode.

To apply the shared rules even when an agent selects no skill, make the
[required contract](required.md) part of the project's root instruction
sequence. A link alone does not tell an agent when to read it.

## Integrate with existing instructions

Keep the consumer's root and scoped instructions. Near the start, tell the
agent to read the required contract once before making implementation
decisions. Link to its installed location,
`.agents/work-standard/handbook/start/required.md`, and link to
`.agents/work-standard/START.md` for selecting companions. If a host already
loads the contract into context, reuse it. Open the relevant sections of
other guides when they govern a decision.

Verify the links in a prepared checkout. If guidance is missing, run the
consumer's locked setup before claiming to apply the shared standard.

Add the verified project facts alongside the shared contract:

```text
Guidance profile: personal or kaiju, selected explicitly for this project.
Guidance identity: the revision and checksum in the Mise lock.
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
instructions; Claude and Codex discover individual skills in their respective skill directories. Validate both selected host surfaces using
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
