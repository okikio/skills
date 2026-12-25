# okikio/skills

Reusable engineering skills with shared guides, technical references and a
project handbook. Start with the user's outcome, identify the consequential
unknowns, run the smallest useful probe, and carry the change through its real
consumers and acceptance checks.

These are personal engineering standards. Kaiju is one project profile;
personal projects and Kaiju projects select their own utility source and
verified package contracts.

The collection works with an existing project's language, architecture,
packages and tools. A Python service can remain a Python service; a native Rust
tool can remain native-only. Select a runtime or provider guide when its
contract is part of the task.

## Find the right kind of guidance

| You need to know | Start here |
| --- | --- |
| Which capability fits the request | [Skill router](standard/START.md) |
| How skills, guides, references, playbook and handbook relate | [Guidance ownership](standard/GUIDANCE.md) |
| What every code change must account for | [Software quality](standard/guides/software-quality.md) |
| What an agent must load when engineering work starts | [Required startup contract](standard/handbook/start/required.md) |
| How to turn unknowns into experiments and decisions | [Product method](standard/guides/product/README.md) |
| Which procedure and evidence gates fit a project task | [Playbook](standard/handbook/playbook.md) |
| How a team adopts and operates the method | [Handbook](standard/handbook/README.md) |
| How to use exact public utility contracts | [use-utils](standard/skills/use-utils/SKILL.md) |

Skills own capabilities such as planning, refactoring, reviewing, testing,
benchmarking, verification and writing. Domain skills own API, data, workflow,
library, CLI, web and tooling contracts. Shared guides own reusable methods;
references provide detail only when it is relevant. A composed task keeps one
plan and one completion verdict.

`deliver-software` has been split into focused capabilities and shared quality
sources. See [START.md](standard/START.md) for the current routes. Historical revisions
remain in Git; do not install the retired umbrella alongside its replacements.

## Install the complete collection

`standard/` is the authored collection. Its skills, guides, references,
handbook, playbook, and lint rules travel together. The work standard applies
before choosing a task-specific skill. Keep the consumer's project instructions,
tool versions, and tasks with that project.

Add this to the consumer's Mise configuration. Merge the settings into any
existing tables.

```toml
[settings]
experimental = true
lockfile = true

[settings.skills]
dirs = [".agents"]

[skills.work-standard]
source = "git::https://github.com/okikio/skills.git"
ref = "main"
path = "standard"
```

Run `mise lock` on first adoption and review the commit and checksum in
`mise.lock`. Commit the declaration and lock together. In a trusted checkout,
restore and expose the pinned package with:

```sh
mise install --locked
mise skills sync
```

Mise creates `.agents/work-standard/`. For a project that uses both agents and
the lint checks, create these relative links once:

| Project path | Link target |
| --- | --- |
| `.agents/skills` | `work-standard/skills` |
| `.claude/skills` | `../.agents/skills` |
| `tools/lints` | `../.agents/work-standard/lint` |

Review existing destinations before creating links. The consumer owns those
links. Mise owns the machine-local `.agents/work-standard` link. In the project's root instructions, require agents to read the shared
startup contract once when starting a task. Point them to `.agents/work-standard/handbook/start/required.md`
and `.agents/work-standard/START.md`. Start a fresh agent session after setup.

To update, run `mise skills upgrade work-standard` and `mise skills sync`.
Review the lock diff, rerun the affected checks, then commit the updated lock.
The skill list comes from the installed tree, so new skills and shared files
arrive with the same revision. Restore the previous lock and repeat the locked
install and sync to roll back.

### Enable linting

Add `./tools/lints/plugin.js` to Deno's `lint.plugins` and extend
`./tools/lints/oxlint.json` in Oxlint. Run the restore before lint in CI. Keep
the installed guidance outside the consumer's source scan.

| Rule | Diagnostic |
| --- | --- |
| `okikio/export-docs` | Public declarations need descriptive TSDoc. External re-exports inherit documentation. |
| `okikio/no-skill-import` | Application imports must use declared dependencies in place of agent skill paths. |
| `okikio/file-size` | Split files over 500 logical lines by responsibility. |
| `okikio/benchmark-only` | A `*.bench.ts` file measures. It imports no assertions and has no `--check` mode. |

Verify that an undocumented export fails and that adding its contract clears
the diagnostic. Human review still checks whether the comment is accurate.
See the [maintainer guide](docs/maintaining.md) for the rule implementation
and installation fixture.

## Build a self-contained skill bundle

The authored `standard/` tree keeps one owner for each shared document. Source
skills depend on files outside their folders, so installing directly from
`main` loses shared guidance. The generated branch is written only after the
main-branch integrity checks pass. It contains ordinary files, rewritten
local links, attribution and the same portable skill tree for Claude and
Codex plugin discovery. No hooks run and no dependencies are installed by
the plugin itself.

For a local build or review of a specific source checkout:

```sh
deno task bundle --out .dist/skills --skill plan-changes
npx skills@1.11.0 add ./.dist/skills
```

Omit `--skill` to bundle the complete collection, or repeat it for selected
capabilities. Pass `--ref` with the source commit for traceable companion
links. A full plugin distribution can also be built:

```sh
deno task distribution:build --out .dist/plugin --ref "$(git rev-parse HEAD)" --sequence "$(git rev-list --count HEAD)"
```

The generated distribution has Claude and Codex marketplace manifests at its
root, and one plugin at `plugins/okikio-guidance`. For Claude Code, add the
generated repository as a local marketplace and install
`okikio-guidance@okikio-skills`. For Codex or ChatGPT desktop, use the
repository or personal marketplace route in the
[OpenAI plugin documentation](https://developers.openai.com/plugins/build/plugins).
For Claude marketplace setup and updates, see the
[Claude plugin documentation](https://code.claude.com/docs/en/plugin-marketplaces).
To use a local marketplace, clone the distribution branch into a dedicated
directory. These commands install the whole plugin, rather than selecting
individual skills:

```sh
git clone --branch install --single-branch https://github.com/okikio/skills.git okikio-guidance-install
claude plugin marketplace add ./okikio-guidance-install
claude plugin install okikio-guidance@okikio-skills
```

With Codex CLI versions that support plugin marketplaces:

```sh
codex plugin marketplace add okikio/skills --ref install
codex plugin add okikio-guidance@okikio-skills
```

For a local checkout, pull the reviewed branch before updating the Claude
marketplace and plugin. For a configured Git marketplace in Codex, use
`codex plugin marketplace upgrade okikio-skills` and inspect the installed
version. Do not mix a plugin install and individual skills in one host
unless you have intentionally reconciled duplicate capabilities. Hosted ChatGPT workspace import
and publication require their documented admin or publication flow; a Git
checkout is not a hosted install.

To test the pinned host fixture locally, copy `evals/fixtures/host-verification`
to a new temporary directory before running its locked npm install and
`node verify.ts` with the absolute path to the UX configuration asset.
Keep installed dependencies outside the evaluation corpus.

Verify the installed files and one real host task. A structural check does
not prove the host activated the skill or that a model used its guidance.

Individual skills and plugins do not install project instructions, checker
tasks or a CI workflow. For complete project adoption, use the
[adoption procedure](standard/handbook/adoption.md), selecting the personal or Kaiju
profile explicitly. For new web frontend projects, the
[UX lint pilot](standard/skills/build-web/references/ux-lint.md) shows an optional
separate lint task; service-only projects do not need it.

## Migrate a managed checkout

Review the old receipt and local changes before replacing generated files.
Follow the [migration procedure](standard/handbook/adoption.md). The consumer owns
its instructions, linter dependencies, checks and workflows.

## Use public package guidance deliberately

`use-utils` starts with the explicit project profile: personal work uses
[`okikio/utils`](https://github.com/okikio/utils), and Kaiju work uses
[`Kaiju-Ind/Utils`](https://github.com/Kaiju-Ind/Utils). Its
[project selector](standard/skills/use-utils/references/projects.md) distinguishes
verified source contracts from package names that merely look similar.
`use-okikio` covers the distinct public library ecosystem, including observables.
Package names, source exports, registry releases and installed behavior are
separate facts. Inspect the resolved artifact before adopting an example;
source version fields do not prove a usable release exists in a registry.

## Develop and validate the collection

The [maintainer guide](docs/maintaining.md) traces a change through the checks,
installation fixture, and evaluation pipeline.

Run `mise run check` for the same checks that CI runs on Linux and macOS.
Use `mise run evals` for just the offline fixture tests. They check that
known defects fail for the intended reason and that prohibited edits are
detected. They cannot establish how often a model succeeds.

Prepare a comparison without calling a provider. Choose a fresh session ID.
Inspect [suite selection](evals/README.md) and the
[adapter requirements](skillopt/native-codex-adapter.md) before starting a
live run. The earlier [utility comparison](reports/behavioral/utility-authority-20261014-v3/README.md)
failed its paired gate. The recorded result belongs to that revision.

```sh
mise run behavior --session local-inspection --prepare-only
```

For individual checks and a complete export matrix, use the underlying tasks.

```sh
deno task validate
mise run lint
deno task test
deno task bundle --out .dist/skills
deno task skillopt:matrix
```

Validation checks portable metadata, Markdown resource links, authored document
ownership, source records and evaluation coverage. It also runs the checker
behind `deno task docs:check` for example syntax, declaration and field
documentation, fence languages and block separation. In the source checkout,
its collection layout scans root Markdown, the required `standard/skills/`, `standard/guides/`,
`standard/references/`, `standard/handbook/` and `docs/` directories, and four required active
tooling documents. Read the
[documentation scope, example metadata and review limits](standard/guides/writing/markdown.md#check-maintained-examples)
before maintaining an intentionally wrong or partial example.

Packaging tests inspect isolated installed
files and dependency identity. The coverage ledger requires train, valid-seen
and held-out scenarios for each operational capability. Navigation indexes,
licenses, templates and attributed upstream examples support their owning
capability; they are not independent instructions to activate.

[SkillOpt](skillopt/README.md) retains immutable exports, target and judge
adapters, fixture isolation, complete reports and paired gates. A no-target
baseline omits the target skill. It does not invent a revision or compare a
missing skill's size. Frozen cases stay outside optimization. Generated
candidates are review artifacts and are never promoted automatically.

Structural tests and case registration do not establish model quality.
Behavior claims require actual trajectories, applicable fixture checks and
honest limits. Record passed, failed, blocked and unrun checks separately.

## Maintain the sources

Read [AGENTS.md](AGENTS.md) before changing guidance or tooling. Update canonical
guides and references, then regenerate bundles. Preserve meaningful consumer
migration, current primary-source citations and third-party notices. Keep
project secrets, private incidents and recovery archives outside this public
collection.

## Reproducible guidance checks

Install the pinned tools with `mise install --locked`, then run `mise run check`.
Mise schedules formatting, type checks, both lint engines, offline tests,
validation, provenance and project policy. Set `GUIDANCE_BASE` to the reviewed
Git base to reproduce a PR comparison. Run `mise run distribution` to build
the candidate, exercise both installers and lint engines and produce
`.dist/install.tar`. Publication requires a trusted push to main.

The [adaptive harness decision](docs/decisions/adaptive-harness.md) records the
reason for selective guidance and executable checks.

See the [distribution migration record](docs/decisions/native-distribution.md) for retired commands and the verification boundaries.
