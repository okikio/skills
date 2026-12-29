---
name: build-devtools
description: Design, implement, migrate, review, diagnose, package, or release developer tooling. Use before you edit mise.toml, .mise/tasks, package.json (exports, imports, scripts), pnpm-workspace.yaml and its catalogs, tsdown.config.ts, an Oxlint or Deno lint config, or a GitHub Actions workflow; and for code generators, source-preserving transforms, package builds, releases, CI parity and repository hygiene. Do not use for an application feature that merely invokes an existing tool without changing its tooling contract.
---

# Build developer tools

Use [software quality](references/shared/guides/software-quality.md) for shared obligations
and [applying standards](references/shared/guides/applying-standards.md) to find the owners
of decisions that cross domains.

Developer tooling is production infrastructure for the repository. A tool is not
complete because it runs once on one workstation. It must have an owner,
reproducible inputs, deterministic or intentionally variable outputs, failure
behavior, CI parity, and a removal/upgrade path.

The shared quality contract owns overall completion. `deno-software` owns Deno-specific
manifests/runtime contracts. `build-libraries` owns reusable programming models.
`build-clis` owns public command-language behavior. This skill owns toolchain,
generation, packaging, release, and development-workflow mechanics.

## Read the page of the file first

Each page has the way we use the tool, its fields, and its traps. Read it before
you edit the file, and do not answer from memory: these tools changed this year.

| File or work | Page |
| --- | --- |
| `mise.toml`, `mise.lock`, `.env`, `.github/workflows/*` | [mise.md](references/shared/references/tools/mise.md) |
| `.mise/tasks/**`, task order, inputs, outputs, cache | [mise-tasks.md](references/shared/references/tools/mise-tasks.md) |
| `package.json`: identity, `exports`, `imports`, dependencies, scripts, publish | [package-json.md](references/shared/references/tools/package-json.md) |
| `pnpm-workspace.yaml`: members, `catalog:`, `workspace:`, install policy | [pnpm.md](references/shared/references/tools/pnpm.md) |
| `tsdown.config.ts`: a package, a service, a worker | [tsdown.md](references/shared/references/tools/tsdown.md) |
| Style, names, file structure, `.oxlintrc.json` | [lint.md](references/shared/references/tools/lint.md) |
| A lint rule of your own, its repair or its speed | [write-a-lint.md](references/shared/references/tools/write-a-lint.md) |
| `deno.json`, `deno.jsonc` | [deno-json.md](references/shared/references/tools/deno-json.md) |

The pages show the setup for a TypeScript workspace with Mise, pnpm and Deno.
A project that chose other tools keeps them; use the page only for the tools that
it has.

## Enable the collection’s lint rules

The rules come with the complete standard and serve agents. Give agents a lint task of
their own that reads `.agents/work-standard/lint`, and leave it out of the lint that people
and CI run. The consumer owns which files it checks. See
[Lint rules](references/shared/references/tools/lint.md#turn-it-on) for the task and its config.

## Evidence preflight

Inventory:

- root and package manifests, lockfiles, tool-version files, Mise config/tasks,
  CI workflows, editor config, and generated-file policy;
- selected compiler/linter/formatter/bundler/test/benchmark owners;
- Oxc/Biome/TypeScript/esbuild/Vite/Rollup/Unplugin or other exact integrations;
- source generators, templates, schemas, registries, Unicode/spec datasets, and
  codegen outputs;
- package exports, declaration/build output, runtime conditions, tarball/JSR
  contents, and clean-consumer checks;
- versioning, changelog, publish steps, registries, provenance, tags, rollback,
  and partial-release handling;
- caches, downloaded binaries, generated directories, temporary workspaces, and
  ignored files;
- cold setup, normal developer loop, CI, offline/proxy behavior where claimed,
  and uninstall/removal behavior.

If a repository already selected a tool owner, inspect that owner before adding
another tool that overlaps the same responsibility.

## Core rules

1. **One owner per tooling concern.** Do not casually introduce a second parser,
   formatter, linter, bundler, package manager, task runner, or release owner.
   Add a second owner only for a documented capability gap and define the seam.
2. **Reuse selected ecosystems deliberately.** When Oxc owns JavaScript/
   TypeScript parsing/linting/transforms, use its actual current packages and
   APIs rather than bringing Babel in for convenience. When Unplugin owns
   cross-bundler integration, verify the concrete Vite/Rollup/Webpack/Rspack
   adapter, virtual modules, HMR/SSR behavior, and generated types.
3. **Mise is repository task/tool authority only when selected.** Pin tools and
   keep task semantics in `.mise/tasks/`/configuration as the repository
   defines. Do not add a parallel `scripts/` framework just because an agent
   prefers it.
4. **Generators have explicit ownership.** Separate generated-only files,
   human-owned files, and mixed-ownership regions. Mixed files require bounded,
   source-preserving edits or generated markers. Never reformat an entire
   human-authored document to change one generated block.
5. **Generation is deterministic when the inputs are.** Record source version,
   schema/spec revision, generator version, locale/time effects, sorting, line
   endings, and output normalization. Provide check and write modes.
6. **Packaging proves the consumer contract.** Inspect built ESM, declarations,
   exports, conditions, side effects, optional dependencies, and actual package
   contents. Test from a clean consumer/runtime, not from workspace links only.
7. **Releases originate from an immutable revision.** Version, build, test,
   provenance/checksums, publication, tags, and release metadata must agree.
   Define what happens when one registry succeeds and another fails.
8. **Performance work protects real workflows.** Use Mitata where the repository
   selected it, but benchmark representative operations, warm/cold behavior,
   variance, memory/resource use, and regressions. Tests own correctness. Do not optimize a
   microbenchmark that makes the developer workflow slower or less correct.
9. **Keep functional and mechanical changes separate.** Tooling changes can
   trigger huge formatter/import/generated diffs. Restrict formatting to files
   the change intentionally owns and inspect the diff.
10. **Document important internal machinery.** Generator state, AST/source
    mapping, cache keys, lock behavior, release ordering, package-condition
    selection, and benchmark fixture construction often contain critical
    invariants.

## Failure review

Test or inspect for:

- local success caused by an undeclared global binary;
- lockfile/config ownership split across two package managers;
- generated output depending on filesystem order, clock, locale, or network;
- source-preserving transform rewriting comments/formatting outside its region;
- workspace-linked package passing while packed consumer fails;
- export condition selecting the wrong runtime build;
- package accidentally shipping tests, secrets, `.agents/`, or caches;
- release version/tag/artifact disagreement;
- one registry published while another failed;
- stale cache hiding a generator/build defect;
- benchmark result without a passing test of the operation, or without a
  representative workload;
- benchmark file with assertions or a `--check` mode, and a task that runs it;
- tool upgrade that changes generated output without a reviewed migration.

## Verification ladder

1. config/schema/static checks;
2. generator check/write idempotence;
3. focused tool/runtime tests;
4. clean build and declaration/output inspection;
5. package dry-run/content inspection;
6. clean consumer in claimed runtimes;
7. cold setup and CI-parity workflow;
8. release dry-run and rollback/partial-publish simulation where applicable;
9. representative benchmark protocol for performance claims.

## Reference routing

- [toolchains.md](references/toolchains.md): ownership of compiler/linter/
  formatter/bundler/task/package-manager configuration and parity.
- [mise-aube.md](references/mise-aube.md): Aube as the package manager, with its
  lockfiles, workspaces, build jail, migration and rollback, and who owns what
  when Mise installs it.
- [generated-artifacts.md](references/generated-artifacts.md): generated versus
  authored ownership, check/write modes, deterministic output, provenance,
  source-preserving edits, and drift.
- [packaging.md](references/packaging.md): cross-runtime builds, exports,
  conditions, package contents, consumers, and lifecycle.
- [releases.md](references/releases.md): versions, immutable revisions,
  provenance, multi-registry publication, rollback, and recovery.
- [performance.md](references/performance.md): experiment protocol,
  statistical gates, correctness oracles, and protected workflows.
- [hygiene.md](references/hygiene.md): source/caches/binaries, secrets,
  generated artifacts, worktrees, and review checks.

For an unfamiliar or private tool, establish exact identity and current source
before writing configuration. Never borrow APIs from a similarly named project.

## Completion gate

Developer-tool work is complete only when the repository can reproduce it from a
clean state using declared tools, CI exercises the same contract, generated and
packaged output has been inspected, changed workflows fail clearly, and any
release or performance claim has the corresponding executable evidence. Report
unavailable native tools/runtimes as blocked, not passed.

## Project procedures

When the project adopts this playbook, use its procedure and evidence gates: [Procedures](references/shared/handbook/procedures/README.md), [Engineering and CI](references/shared/handbook/engineering/README.md), [Task prompts](references/shared/handbook/tasks/README.md).

## Resource navigation

The [complete resource index](references/resources.md) lists this capability’s maintained detail and assets. Use it only to
locate a decision-specific resource; it is not a reading checklist.

## Work with the collection

Apply [shared quality standards](references/shared/guides/software-quality.md). Use the [skill map](references/shared/START.md) for related decisions. Look up companions by name in the installed catalog. If a required skill is missing, identify the gap before claiming full coverage. Keep one plan and one verification result.

## Optional companion skills

Links to other skills identify optional collaborators. Use a companion only when it is installed and relevant; otherwise perform the required checks with the available capabilities. Shared documents required by this skill are included in this bundle. Companion skills are not installed implicitly.

- `build-apis`
- `deno-software`
- `plan-changes`
- `prepare-pull-requests`
- `rust-software`
- `test-code`
- `use-okikio`
- `use-utils`
