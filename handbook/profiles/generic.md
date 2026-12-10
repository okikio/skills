# Generic project profile

Use the current project's language, runtime, layout, task runner and dependencies. Start with the intended user or caller action, inspect the actual source and choose the smallest useful step. The method applies to applications, libraries, command-line tools, internal workflows and research tasks.

Bind only the fields the task needs:

| Contract | Establish from current evidence |
| --- | --- |
| Outcome | Reader or customer, useful action, problem and decision. |
| Source | Repository or source set, branch and revision, applicable instructions, local changes and owned scope. |
| Runtime | Installed versions, supported hosts, native commands and required public APIs. |
| Dependencies | Existing capabilities, public exports, resolved versions, publication status and access constraints. |
| Investigation | Consequential unknown, relevant probe, controls, allowed effects, evidence and cleanup. |
| Delivery | Requested artifact or journey, meaningful checks, publication or deployment only when required. |
| Ownership | Decision owner, implementation owners, reviewer and unresolved prerequisites. |

An existing architecture is a starting point to inspect. Change it when the requested work or a demonstrated limitation justifies the cost. Keep examples conditional: a Python project retains its Python contract, a native Rust tool retains its declared hosts, and a library need not acquire a web preview or cloud stack.

For generic utility research outside Kaiju, start with the personal
`okikio/utils` source, following [project utility selection](../../skills/use-utils/references/projects.md).
Inspect the target project's existing owner before adopting a replacement.
For Kaiju work, use the [Kaiju profile](kaiju.md). These repositories and their
package scopes are distinct; a similar name or source version does not prove
that a compatible published artifact exists.

Require truthful support claims. If a project promises browser or Wasm behavior, verify the required operation there. If it does not, assess portability as a design choice rather than silently adding a new delivery gate.

Use early experiments when they can change a decision. Scale records and checks to risk and uncertainty. A working cadence can be chosen locally; elapsed time alone does not establish evidence quality.

## Personal engineering defaults

For personal work, investigate `okikio/utils` and the relevant public library
repositories, including observables, transferables, the Astro adapter and this
skills repository. Use actual exports and versions; similar Kaiju libraries
are separately maintained, periodically synchronized projects, not aliases.
Prefer Deno 2 and strict ESM TypeScript for new compatible work. Prefer Optique
for CLIs and LogTape for logging when their current contracts fit. For browser
UI use the installed Vitest major and its actual Browser Mode support; Vitest 5
is the preferred UI exception where supported. Rust and data-oriented design
are choices for concrete data layout, runtime and performance requirements.
Use native tools, existing project constraints and evidence to decide exceptions.
Keep the chosen defaults and reasoned departures in the project record or ADR.
These are fallback preferences, not a reason to migrate a functioning project.
