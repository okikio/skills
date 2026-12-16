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
| Which capability fits the request | [Skill router](START.md) |
| How skills, guides, references, playbook and handbook relate | [Guidance ownership](GUIDANCE.md) |
| What every code change must account for | [Software quality](guides/software-quality.md) |
| What an agent must load when engineering work starts | [Required startup contract](handbook/start/required.md) |
| How to turn unknowns into experiments and decisions | [Product method](guides/product/README.md) |
| Which procedure and evidence gates fit a project task | [Playbook](handbook/playbook.md) |
| How a team adopts and operates the method | [Handbook](handbook/README.md) |
| How to use exact public utility contracts | [use-utils](skills/use-utils/SKILL.md) |

Skills own capabilities such as planning, refactoring, reviewing, testing,
benchmarking, verification and writing. Domain skills own API, data, workflow,
library, CLI, web and tooling contracts. Shared guides own reusable methods;
references provide detail only when it is relevant. A composed task keeps one
plan and one completion verdict.

`deliver-software` has been split into focused capabilities and shared quality
sources. See [START.md](START.md) for the current routes. Historical revisions
remain in Git; do not install the retired umbrella alongside its replacements.

## Install or update an existing project

Start in the parent directory of your project. Clone the source once. Review
the checkout and its Mise tasks before trusting it. Replace `../my-project`
with the path to the existing repository.

```sh
git clone https://github.com/okikio/skills.git
cd skills
mise trust
mise install
mise run adopt --root ../my-project --profile personal
```

Read the proposed changes and the full source commit in the JSON report.
Run the same command with `--apply` to publish them. Verify the installation,
review the consumer diff and commit it with that project's normal workflow.

```sh
mise run adopt --root ../my-project --profile personal --apply
mise run verify --root ../my-project
git -C ../my-project status --short
```

For updates, fetch and inspect the new revision in the skills checkout.
Check out the reviewed commit, then run the same preview, apply and verify
commands. Existing project settings and CI appear under `review` when they
differ. Local changes to managed resources stop the update. See the
[adoption procedure](handbook/adoption.md) for recovery and rollback.

```sh
git fetch origin main
git log --oneline HEAD..origin/main
git diff --stat HEAD origin/main
git switch --detach origin/main
mise install
```

The source checkout has no generated `.agents` directory. From its root,
run `mise run discover --profile kaiju` to see the Kaiju candidates and
`mise run discover --profile kaiju --github Kaiju-Ind/Utils` to check read
access with your signed-in GitHub CLI. An installed project instead uses
its own policy when you run `mise run discover` from its `.agents` directory.

## Inspect a complete installation before adoption

Build a fresh directory when you want the generated layout on its own.
Choose a new output path for each build. These Deno tasks also work without
Mise when you already have the runtimes in `mise.toml`.

```sh
deno task --frozen-lockfile install:build --out .dist/personal --ref "$(git rev-parse HEAD)" --profile personal
deno task --frozen-lockfile install:verify --root .dist/personal
```

Use `--profile kaiju` for Kaiju projects. The personal profile selects
`okikio/utils`; the Kaiju profile selects `Kaiju-Ind/Utils`. Similar package
names do not make these suites interchangeable.

The generated layout includes:

- `.agents/skills`, `.agents/guides`, `.agents/references` and `.agents/handbook`;
- root `AGENTS.md` with the compact startup contract embedded from its single
  authored source, plus `CLAUDE.md` importing that file;
- a complete regular-file `.claude/` skill and resource adapter, with provenance
  that detects edits to generated copies;
- `.config/guidance/project.json` for the consumer's package owners, profile and
  specific reviewed exceptions;
- `.agents/deno.json` with copied installation, documentation and changed-source tasks;
- `.github/workflows/guidance.yml` running `install:verify`, `docs:check` and
  `project:check`, in that order, for either project profile.

The installed documentation gate checks the reusable guidance under `.agents`:

```sh
deno task --frozen-lockfile --config .agents/deno.json docs:check
```

The copied script resolves that guidance root from its own location, so this
command does not accept `--root`. It does not lint arbitrary product Markdown
or require a copy of the source-only `docs/` directory. Correct the authored
source and regenerate installed guidance when the gate finds a defect.

Merge the generated startup blocks and CI binding into an existing project;
retain its own instructions outside the managed markers. Keep project records
outside a reusable `.agents` submodule. Follow [adoption](handbook/adoption.md)
for installation, submodule updates and fresh-session checks.

The `project:check` task uses the TypeScript 6 compiler API to inspect real import
syntax, named package owners, public export keys, public-documentation presence,
and conventional renamed test/benchmark families. Its size check covers changed
Markdown, JavaScript/TypeScript, Python, Rust, Go, CSS/SCSS, HTML and supported
component files. It does not count JSON/YAML/TOML, shell or SQL files; native
tools and review still own those formats. It does not judge prose quality,
utility suitability, export condition resolution or all possible test
relationships. Native type, test, build and consumer checks remain required for
their actual contracts.

File presence does not prove native host loading. A passing CI job prevents a
merge only when the repository requires that check. The
[instruction procedure](handbook/engineering/instructions.md) distinguishes
those claims and explains recovery after an interrupted session. The
[architecture decision](docs/decisions/automatic-guidance.md) records the design
and its limits.

## Install a self-contained skill bundle

Use the Vercel skills CLI to copy a reviewed skill from an immutable commit
on the generated `install` branch. This example selects one skill for Codex
and Claude Code:

```sh
npx skills@1.11.0 add \
  https://github.com/okikio/skills/tree/1cb1a5fb1d2b1913842e3820ba008820a4f58f00/plugins/okikio-guidance/skills \
  --skill build-devtools --agent codex --agent claude-code --copy --yes
```

Use `--skill '*'` for the entire portable catalog. Commit `skills-lock.json`
and restore the recorded selection in a clean project:

```sh
npx skills@1.11.0 install --frozen-lockfile --agent codex --agent claude-code
```

To update a pinned install, run the add command with a reviewed distribution
commit and inspect the lockfile changes. The distribution's `source.json`
records the authored source revision.

If Mise owns skill installation in the consumer, declare the portable catalog
at its full distribution commit. The wildcard installs every skill alongside
its bundled resources. To install only one skill, use its name as the key and
replace the wildcard with its directory name. These forms were verified with
Mise 2026.12.8.

```toml
[settings]
experimental = true
lockfile = true

[skills.okikio]
source = "git::https://github.com/okikio/skills.git"
path = "plugins/okikio-guidance/skills/*"
ref = "1cb1a5fb1d2b1913842e3820ba008820a4f58f00"
```

Run `mise lock` to resolve the catalog, including after changing the
distribution commit. Review the locked members, commit and checksums and run
`mise lock --check` before committing `mise.toml` and `mise.lock`. A clean
consumer runs `mise install --locked` and `mise skills sync`. With default
settings and neither host directory present, Mise creates `.agents/skills`
and links `.claude/skills` to it. Set `skills.prune = true` under `[settings]`
if sync should remove stale links that Mise created. Keep local links out of
Git and choose one installer per target directory.

The full portable catalog carries the shared guides, handbook and references
inside skill directories. Install linters through the consuming project's
tool or dependency lock and declare tasks in that project. Keep remote Mise
task imports out of skill installs. The project owns its root instructions and
profile selection. The current adoption procedure supplies the generated root
startup files, selected profile and executable policy checks for projects that
depend on those outputs.

The authored `main` tree keeps one owner for each shared document. Source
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
[adoption procedure](handbook/adoption.md), selecting the personal or Kaiju
profile explicitly. For new web frontend projects, the
[UX lint pilot](skills/build-web/references/ux-lint.md) shows an optional
separate lint task; service-only projects do not need it.

## Use public package guidance deliberately

`use-utils` starts with the explicit project profile: personal work uses
[`okikio/utils`](https://github.com/okikio/utils), and Kaiju work uses
[`Kaiju-Ind/Utils`](https://github.com/Kaiju-Ind/Utils). Its
[project selector](skills/use-utils/references/projects.md) distinguishes
verified source contracts from package names that merely look similar.
`use-okikio` covers the distinct public library ecosystem, including observables.
Package names, source exports, registry releases and installed behavior are
separate facts. Inspect the resolved artifact before adopting an example;
source version fields do not prove a usable release exists in a registry.

## Develop and validate the collection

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
deno task check
deno task test
deno task bundle --out .dist/skills
deno task skillopt:matrix
```

Validation checks portable metadata, Markdown resource links, authored document
ownership, source records and evaluation coverage. It also runs the checker
behind `deno task docs:check` for example syntax, declaration and field
documentation, fence languages and block separation. In the source checkout,
its collection layout scans root Markdown, the required `skills/`, `guides/`,
`references/`, `handbook/` and `docs/` directories, and four required active
tooling documents. The generated task selects the installed layout with the
same checker and permissions. Read the
[documentation scope, example metadata and review limits](guides/writing/markdown.md#check-maintained-examples)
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

Install the pinned runtime with `mise install`, then run `mise run check`.
Mise delegates to the same frozen Deno task graph as CI. To cap concurrent
tasks on a small host, use `deno task --jobs 2 --frozen-lockfile ci:check`.
Generated installations have an
isolated `.agents/mise.toml` so they do not overwrite a product's tooling.
See [adoption](handbook/adoption.md) for exact installed commands and limits.

The [adaptive harness decision](docs/decisions/adaptive-harness.md) records the
reason for selective guidance and executable checks.
