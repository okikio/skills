# Adopt the guidance in an existing project

Adoption should make the next real task easier to perform and verify. Begin with
the target repository's current instructions, source revision, local changes,
installed guidance and task commands. Preserve existing decisions that still
apply. The shared source is personal engineering guidance; the
[project profile](profiles/README.md) selects any organization-specific contract.

## Start with native skills

Use Vercel Skills or Mise native skills to install the complete generated
catalog. Choose one owner for each destination. Keep the project’s own
instructions and checks. Each skill carries the shared router and quality
guide. Use build-devtools for the optional lint plugin. Verify the chosen
linter reports an undocumented export in a disposable consumer.

## Maintain a legacy managed installation

Continue below only for projects using generated startup files and checks.
Keep these directories separate from a native installation.

Work from a clean Git checkout of this collection beside the consumer. Keep
the consumer's current work recoverable and stop other writers during the
update. Review the checkout's `mise.toml`, trust the reviewed file with
`mise trust` and run `mise install` in the checkout. Replace `../target-project`
with the existing consumer root and preview a personal install.

```sh
mise run adopt --root ../target-project --profile personal
```

Read the JSON report. Check the destination, full source commit (`sourceRef`),
source digest and paths under `create`, `update` and `remove`. The `review` list
identifies local project settings or workflows that differ from the generated
defaults. Compare these files with a separate build before adopting new checks.
Preview builds in temporary storage and leaves the consumer unchanged.

Apply the reviewed checkout, verify the result and inspect the consumer diff.
Include untracked files in the review before committing.

```sh
mise run adopt --root ../target-project --profile personal --apply
mise run verify --root ../target-project
git -C ../target-project status --short
git -C ../target-project diff
```

With the pinned Deno already available, `deno task --frozen-lockfile adopt`
and `deno task --frozen-lockfile install:verify` accept the same arguments.

For the next update, fetch the collection and check out the reviewed commit.
Repeat the preview and apply commands with the same profile. The report includes
the previous source revision. Applying the same unchanged revision again yields
empty create, update and remove lists. Commit the resulting files together so
a revert can restore the prior installation. Run the consumer checks below and
confirm host loading before relying on the update.

The first install appends a managed block to each existing startup file.
Subsequent updates replace only that block. Guidance checks cover links inside
the block. The consumer owns its surrounding prose and links. The installer
creates missing project bindings on first use and preserves existing ones.
Existing policy must pass schema validation and select the requested profile.

The two native catalogs must be empty or belong to a verified installation.
An unmanaged file, a symbolic link on a managed path, an edited managed block
or a missing installed file stops the update. Resolve ownership or restore the
verified version from project history before retrying. For a project with a
separate catalog owner, use the individual skill route below.

Apply stages files in `.guidance-update/` under the consumer root. The filesystem
must support local hard links. Each publication uses a vacant path, then the
installer verifies the result. A failure rolls back earlier writes. After an
interruption or incomplete rollback, the directory blocks another invocation.
Confirm no writer is active. Save a copy of the directory, compare
`changes.json` with current file hashes and recover displaced originals from
`previous/`. Remove a newly created file only if its bytes match the planned
digest. Keep conflicting edits for manual review. If the journal is absent,
publication had not started or cleanup had already begun. Verify the project
against its history before clearing the directory and previewing again.

## Inspect the complete generated layout

For an isolated build, choose a new output directory. From a verified checkout,
replace `FULL_COMMIT_SHA` with its full commit.

```sh
deno task install:build --out ../guidance-install --ref FULL_COMMIT_SHA --profile personal
deno task install:verify --root ../guidance-install
```

Select `--profile kaiju` for Kaiju work. The profile chooses the explicit
project route; it does not rename packages or install a utility dependency.
The [utility selector](https://github.com/okikio/skills/blob/53a220375b2aa000a1e8b886a42e88b74356cfd4/skills/use-utils/references/projects.md) owns the
research and compatibility procedure.

| Installed surface | Responsibility |
| --- | --- |
| Root `AGENTS.md` | Contains the compact [required contract](start/required.md), selected profile and routes to detailed owners. |
| Root `CLAUDE.md` | Imports the root `AGENTS.md`; preserves one authored startup contract. |
| `.agents/` | Holds maintained skills, guides, references, handbook, source routes, licensing and the copied checker tasks. |
| `.claude/` | Contains a generated regular-file adapter with skills and their complete shared resources for native Claude discovery. |
| `.config/guidance/project.json` | Holds project-owned profile and checker choices outside shared source. |
| `.github/workflows/guidance.yml` | Provides a project-owned workflow for integrity, documentation and changed-source checks. |

Merge with existing root instructions deliberately. Keep their scope,
project-specific rules and recorded authorization. Do not replace an existing
`AGENTS.md` or `CLAUDE.md` without reviewing its current consumers. The
[instruction fragment](start/agents-fragment.md) explains manual integration
when a complete generated root file is not appropriate.

A root instruction file matters because `.agents/AGENTS.md` alone does not
govern ordinary application source directories. Native skill discovery is a
separate host feature: Codex discovers project skills under `.agents/skills`;
Claude Code uses `.claude/skills` or an enabled plugin. The generated adapter
preserves the shared resource graph as regular files. Its manifest checks
generated identity and drift; a native host check still has to confirm loading.
The root Claude import alone does not install native skills.

## Use a source submodule when shared history is useful

A project can instead pin this source repository as its `.agents` submodule.
Keep root instructions and project-specific configuration in the parent project.
The shared repository's own `AGENTS.md` describes maintaining the collection; it
does not replace the consumer's root startup contract. Render or merge the
[required contract](start/required.md) with links resolved from that root.

Record the submodule URL, full gitlink commit and initialized checkout state.
Verify a fresh recursive checkout before treating the installation as portable.
The parent gitlink pins the shared source; it does not include uncommitted edits
inside the submodule. Commit shared changes in their own repository, make the
commit recoverable, then update and verify the parent gitlink. Preserve branches
and divergent history until their relationship is understood.

Do not put project profile choices, local hook settings or consumer acceptance
records into the shared submodule. Keep them under `.config/guidance/` or the
project's existing record system and link to the shared method. A source
submodule and a generated copy are different installation modes; choose one
owner instead of maintaining both as competing source trees. A Claude adapter
remains a derived copy and needs its own generation and integrity check.

## Install an individual skill with its dependencies

Use the collection's [self-contained bundle instructions](https://github.com/okikio/skills#install-a-self-contained-skill-bundle).
The generated install branch supplies the same portable skill tree through
Vercel skills CLI or supported Claude and Codex marketplace adapters.
Installing from the authored main branch loses external shared resources.
Verify the installed resources, lock source and host activation. Do not mix
individual skill installation and whole-project adoption in the same managed
catalog. Choose one installation owner.

Per-skill bundles remain useful when the host already has a project instruction
contract and only needs one capability. They do not silently establish a
whole-project profile, install the handbook's root startup route or add project
CI and checker tooling. Use the existing adoption command for either profile;
the optional frontend UX lint pass is not part of every consumer's checks.

## Bind checks to real project commands

Fill the relevant [project profile](profiles/project.md) from verified source,
commands and supported environments. The [generic profile](profiles/generic.md)
supplies the method; the project owns its actual tooling and evidence.
Use the [command record](project/commands.md) to connect each required gate to an
implemented command, expected result and failure behavior.

Run the source checker from the collection against a target project:

```sh
deno task project:check --root ../target-project --base BASE_REVISION
```

From a generated consumer installation, use its copied task definitions.
`install:verify` and `project:check` take the consumer root explicitly.
`docs:check` resolves the guidance root from its copied script and does not
accept `--root`:

```sh
deno task --frozen-lockfile --config .agents/deno.json install:verify --root "$PWD"
deno task --frozen-lockfile --config .agents/deno.json docs:check
deno task --frozen-lockfile --config .agents/deno.json project:check --root "$PWD" --base BASE_REVISION
```

The generated CI workflow uses that order for both personal and Kaiju
profiles. Its documentation task reuses the source command and permissions
with `--layout installed`. It checks `.agents` root Markdown plus the required
`skills/`, `guides/`, `references/` and `handbook/` directories. It neither copies
nor requires source-only `docs/`, and it does not scan arbitrary product
Markdown. Missing required directories, unknown layouts and unknown options
fail the check. Update the authored guidance and regenerate copies rather than
editing the installed artifact.

Running `deno task docs:check` in a source checkout or source submodule uses the
collection layout. Its [source scope](../guides/writing/markdown.md#check-maintained-examples)
also includes `docs/` and four required active tooling documents.

For a source submodule, the equivalent changed-source command is:

```sh
deno run --config .agents/deno.json \
  --allow-read --allow-run=git \
  '--allow-env=TSC_*,NODE_ENV,NODE_INSPECTOR_IPC,VSCODE_INSPECTOR_OPTIONS' \
  .agents/scripts/check_project.ts --root . --base BASE_REVISION
```

Replace `BASE_REVISION` with the explicit comparison base for the change.
Configure package roots, exclusions, the normal 500-line maximum, export-doc
requirements, exact forbidden imports and reasoned exceptions in
`.config/guidance/project.json`. Use the checker's implemented schema and
diagnostics; this list does not define a parallel configuration format.

The [instruction verification procedure](engineering/instructions.md) separates
structural checks, host loading, representative task behavior and recovery.
Bind deterministic checks to the same project-owned command locally and in CI.
A hook can call that command when the selected host supports it. Configure and
verify its actual failure behavior before claiming that it blocks an action.
Documentation and links alone do not enforce execution.

## Verify the installed route with a real task

Check the exact generated or checked-out tree: links, metadata, resources,
profile identity, native entry points and source revision. Start a fresh host
session and choose one small representative task. Confirm that the agent locates
the current source, loads the relevant method and uses existing tooling. Inspect
the result and the evidence behind its decision.

Then use a bounded case with a missing prerequisite or unexpected result. The
agent should preserve the observation and select a valid next action. It should
not invent a command, claim that documentation executed or introduce unrelated
infrastructure. Record installation checks, observed host loading and task
behavior separately. Repeat the relevant checks when those contracts change.

## Maintain one connected source

Update the owning guide or reference first, then its routes, generated outputs,
examples and applicable evaluations. Keep generated copies reproducible. Retire
obsolete entry points after migrating their current consumers.

Keep project facts in project records and reusable methods in the collection.
Historical reports, private incident evidence, credentials and session-specific
storage links do not belong in a public guidance package.

## Use a reproducible guidance toolchain

The source collection's `mise.toml` pins Deno for the tooling and Node for
evaluation fixtures. From its root, `mise install` prepares both runtimes.
Run `mise run check` for the source checks. CI uses the same frozen Deno task
graph and reuses downloaded dependencies. A fresh cache needs registry access.

A generated installation includes `.agents/mise.toml`, isolated from the consumer's
existing root toolchain. To run its integrity and documentation gates, enter
`.agents/` and run `mise install`, then `mise run check`. Run `mise run project`
for changed-source checks against the consumer's current HEAD, or pass
`--base BASE_REVISION` for a review comparison. Run the product's own tests
separately. Keep required checks uncached unless their complete
inputs and admissible results can be proved. Deno still reuses its dependency
cache. The consumer must adopt the gates into its own local tasks and required CI.

New project bindings set `maxPackageDepth` to four directories inside a named
package. Existing configurations can introduce it after reviewing actual
framework or generated paths. The source checker reports `package-depth` and
exact-file exceptions separately. The `relatedSystems` array records relevant
repository identities and contract descriptions; it neither fetches everything
nor authorizes any write. A current project-specific binding is authoritative.

## Turn a recurring failure into a project check

Start with the consumer's existing `.config/guidance/project.json`. Suppose a
web package reaches into a server directory, generated types appear beside
handwritten code and a release loses the document that identifies its owners.
The following example selects checks for that repository. Replace the example
names with the package names and paths in the consumer.

```json
{
  "schemaVersion": 1,
  "profile": "personal",
  "utilities": "okikio/utils",
  "maxPackageDepth": 4,
  "scriptNaming": "kebab-case",
  "requiredFiles": ["deno.json", "docs/ownership.md"],
  "artifacts": [{ "suffix": ".generated.ts", "directory": "generated" }],
  "forbiddenDependencies": [{ "from": "@fixture/web", "to": "@fixture/server" }],
  "exceptions": [{
    "rule": "file-name",
    "path": "web/legacy_route.ts",
    "reason": "Web maintainers will rename the published route with its consumers in the next major release.",
    "expiresOn": "2027-03-01"
  }]
}
```

Review the policy change with the full maintained source. On subsequent runs,
the checker selects changed files. A manifest edit expands literal import checks
to unchanged consumers. Required files and expired exceptions are checked even
when the tree is clean. An exception stops applying at the start of its UTC date.
Resolve the violation or renew the decision with evidence. Never suppress all
violations in a package to accommodate one generated path.

- Each dot-separated script filename segment must follow the selected style,
  `kebab-case` or `snake_case`. Leave the option out for mixed framework naming.
- Required paths identify tracked or unignored ordinary UTF-8 text files.
  Artifact rules compare literal suffixes, longest first. Excluded trees stay
  outside artifact checks. Review `exclude` when generated output lives in `dist`.
- A dependency restriction uses manifest names. It covers literal package
  imports, including subpaths, and relative access to the prohibited owner.
  Check computed imports and resolver aliases with the target runtime.
- A cross-package diagnostic can suggest an unambiguous public entry point.
  Inspect its exported symbols and run a real consumer before replacing the
  import. A filename match cannot prove condition selection or API equivalence.
