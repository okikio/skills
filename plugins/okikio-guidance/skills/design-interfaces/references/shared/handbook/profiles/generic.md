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
`okikio/utils` source, following [project utility selection](https://github.com/okikio/skills/blob/bddc5b107e7582924d9da444976eda7951c1cfc0/skills/use-utils/references/projects.md).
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

## Pick the next repository to inspect

A package change can break a caller in another repository. Start at the consumer
root with its `.config/guidance/project.json`. The first command reads the local
Git tree. The second requests metadata for one named GitHub.com candidate.

```sh
deno task --frozen-lockfile --config .agents/deno.json project:discover --root "$PWD"
deno task --frozen-lockfile --config .agents/deno.json project:discover --root "$PWD" --github okikio/utils
```

In the guidance checkout, omit `--config .agents/deno.json`. To select a
different project policy, put `--config path/to/project.json` **after**
`project:discover`. That path is relative to the Git root.

The JSON report records the local commit, working tree changes, recognized
GitHub origin, package exports, npm and Deno dependency names, remote workflow
calls, decision records and ownership documents. Check each file before using
it. A template can declare a package and a workflow tag can move. Resolve the
actual artifact or workflow revision used by the consumer. Read the relevant
source at that revision through an authorized GitHub integration or local clone.

The [profile candidates](systems.json) suggest places to look. Put project
relationships in `relatedSystems` in the [project configuration](project.md).
An entry replaces a matching profile candidate by repository name, ignoring
case. Name the direction and reason in each contract, for example
`"consumes our /orders response"` or `"provides release workflow"`. For a
breaking change, record the provider and caller commits, required migration,
rollout order and evidence that each caller accepts the new contract. When
synchronizing the two Utils projects, compare exports and tests at both
revisions, then check each published version and its consumers independently.

### Interpret the access report

Local discovery checks tool versions. Only an explicit `--github` selects a
repository from the origin, workflow calls or candidates. The command asks
`gh` for the current login, repository metadata and latest default branch
commit through read-only requests. A null login or commit means that evidence
was unavailable. The default branch commit can differ from the consumer pin.
An unsuccessful repository read returns a nonzero exit code. A 404 can mean
the repository is missing or hidden. For a 403, check permission and rate
limits before choosing another authorized route.

Permission flags are hints. Check the requested operation, target and approval
before using a write-capable integration. If registry access matters, use the
project's package client to read metadata for the exact package and version
from its selected registry. Record the registry, package, version and result.
GitHub metadata cannot establish registry access or publication rights. Keep
tokens, authorization headers, raw remotes and package settings out of reports.
Keep private repository names and discovery output within their approved scope.
