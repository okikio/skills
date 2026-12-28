# Guidance and lint distribution record

This record compares source revision `53a22037` with the local migration. Use the
[installation instructions](../../README.md) for a new project and the
[adoption guide](../../standard/handbook/adoption.md) for a previously managed checkout.

## What changed for consumers

The old installer wrote project files and maintained its own installation
receipt. Mise and Vercel Skills now own skill installation. The project owns
instructions, task selection, lint dependencies and CI. Choose one installer
per destination. Install the whole collection to preserve the shared standard.

Utils was the managed consumer identified in the supplied workspaces. Its
1.5.0 copy and receipt under `.agents` gave way to the native Mise declaration,
lock and project-owned startup documents. Its two local skills remain local.
The current pin starts with `6b9e5d93`. That published snapshot predates the
removal of the embedded plugin. Re-pin after a successful publication and
verify the installed catalog again. This audit cannot identify private
consumers outside the supplied checkouts.

The independent npm package supplies the shared rules to both engines. Its source is
TypeScript in `standard/lint/`, and the distribution puts the build in `lint/`. Pack that
one with `npm pack ./lint --ignore-scripts`. Utils locks the archive
as a development dependency and uses local adapters for public imports.
Bump its version when changing the package. Review the unpacked contents,
replace the archive, refresh the consumer lock and test without agent files.
The guidance release and lint package have independent version histories.

## Installer retirement and proof

| Original path | Decision and migrated caller | Verification |
| --- | --- | --- |
| `scripts/adopt.ts`, `src/adoption.ts` | Remove project mutation. Project maintainers migrate owned files per the adoption guide. | Inspect Utils startup files and run both native install fixtures. |
| `scripts/build_installation.ts`, `src/installation.ts` | Replace local projection with installation from the generated catalog. | Compare each installed directory with its producer on both hosts. |
| `scripts/verify_installation.ts`, `src/installation_schema.ts`, `src/installation_integrity.ts` | Remove proprietary receipts. Use native lock checksums and retain bundle provenance. | Replay Mise with an empty cache, compare files and check catalog coverage. |
| `tests/adoption_test.ts`, `tests/installation_cli_test.ts`, `tests/installation_documentation_test.ts`, `tests/installation_fixture.ts`, `tests/installation_test.ts` | Remove tests of retired mutation and receipts. Keep argument, documentation and Git fixture tests. | `tests/args_test.ts`, `tests/documentation_test.ts`, `tests/discovery_test.ts` and the host fixture. |
| `skills/build-devtools/assets/lint/plugin.ts` and sibling `oxlint.json` | Replace bundled execution with `lint/plugin.js` and `lint/oxlint.json`. | Pack once and install in an empty consumer. Require positive and negative results from both engines. |

Run `mise run check` and `mise run distribution`. The latter uses
`evals/fixtures/host-verification/verify-mise-skills.sh` to install a local
candidate with Vercel Skills and Mise. Both routes compare the complete
catalog in the two host directories. This proves local materialization,
not hosted publication or automatic agent selection. Retiring the installer
also retires its ability to rewrite project instructions. No replacement
command should silently restore that behavior.

## Verification on 2026-12-16

The producer pins four tools in `mise.lock`, including `jactionlint` for the
GitHub workflow check. Mise verified the lock metadata for Linux x64 and arm64,
macOS x64 and arm64, and Windows x64. The locked install and workflow lint ran
on macOS arm64. The pinned CI action uses locked installation when a repository
lockfile is present.

The Skills check passed 34 tests with 198 steps. The separate distribution run
installed all 29 skills through both routes. An archive inspection found every
shared file from `guides/`, `references/` and `handbook/`, with no embedded
lint directory. All four files in the Utils development archive matched the
local lint package byte for byte. This evidence covers a local candidate built
from a modified checkout. The recorded HEAD identifies its base. Build again
from a clean reviewed commit before publishing.

## Project diagnostics

- **Consolidate** script file size and export documentation in the shared
  visitor. Test direct exports, later aliases, default exports, destructuring,
  tags without prose and long files through both engines. Keep code review
  responsible for accuracy. Neither a prose generator nor an automatic file
  split can safely infer the author's contract.
- **Retain** non-script size, file-name, package-depth, required-file,
  artifact-location, rename-companion and expired-exception checks in
  `src/project.ts`, `src/project_git.ts` and `src/project_config.ts`.
  The inputs include absent files, Git changes, dates and repository policy.
- **Retain** workspace-import, package-export and forbidden-import in
  `src/project_imports.ts`. Ownership and exports come from other manifests.
  No static list has demonstrated equivalent relative-path, configured
  restriction and manifest-change coverage. Exercise these paths through
  `tests/project_test.ts` and `tests/project_contract_test.ts`.
- **Retain** `skills/build-web/assets/oxlint-ux.json` with
  `evals/fixtures/host-verification/verify.ts` and its valid and invalid
  fixtures. The native Oxlint rules do not establish browser behavior.

## Earlier skill scripts

Revision `bddc5b1` already removed the following programs. Keep the
distinction between replacing a check and retiring a heuristic.

| Removed skill path | Decision and consumer | Evidence and limits |
| --- | --- | --- |
| `deno-software/scripts/audit.ts` | Replace advisory inventory with native Deno commands and project review in the standalone guide. | Run the package checks. These do not reproduce every permission or missing-CI warning. |
| `deno-software/scripts/validate.ts` | Consolidate skill metadata and link validation into the collection validator and distribution build. | Run validation and install the complete catalog. |
| `shadcn/scripts/showcase-coverage.mjs` | Remove the regex import counter. The design-system guide assigns inventory and rendering to the consuming site. | Browser evidence must come from that site. No equivalent site run is claimed here. |

Retain `skills/deno-software/examples/cli.ts`, `config.ts` and `server.ts`
as type-checked and linted examples. They are not installation commands.

## Producer program inventory

Paths below are relative to `scripts/`. Retained entrypoints keep their
existing consumers. The last column names the verification surface, not
a claim that provider calls or publication occurred.

| Program | Decision and consumer | Contract and evidence |
| --- | --- | --- |
| `build_distribution.ts` | Retain for distribution and trusted publication | Reject missing shared files and task payloads. Verify both install routes before uploading the tar. |
| `bundle_skills.ts` | Retain for bundle and evaluation workspaces | `src/bundle.ts` checks source digests and records output hashes. See skill reader and tree tests. |
| `check_documentation.ts` | Retain for documentation checks | Markdown structure and examples need a Markdown parser. See documentation tests. |
| `check_project.ts` | Consolidate source diagnostics as described above | Project tests cover remaining repository policy. |
| `validate.ts` | Retain for collection validation | Check metadata, resources and links with structure and guidance tests. |
| `verify_sources.ts` | Retain for source verification | Check provenance against the declared sources with the sources task. |
| `discover.ts` | Retain for related project discovery | Git and repository identities require discovery tests. |
| `stack.ts` | Retain for stack inspection | Verify ordering and membership in stacks tests. |
| `codex_adapter.ts` | Retain for evaluation requests | Codex and provider tests cover request and response boundaries. |
| `compare_guidance.ts` | Retain for comparison reports | Comparison tests cover matched inputs. |
| `export_skillopt.ts` | Retain for evaluation export | Exporter and export safety tests cover workspace boundaries. |
| `gate_skillopt.ts` | Retain for evaluation admission | Gate tests cover incomplete evidence. |
| `rejudge_skillopt.ts` | Retain for stored response evaluation | Rejudge tests cover replay. |
| `report_skillopt.ts` | Retain for evaluation reports | Report tests cover aggregation. |
| `rollout_skillopt.ts` | Retain for evaluation runs | Rollout tests cover execution and limits. |
| `run_behavioral.ts` | Retain for behavior evaluation | Behavior tests exercise fixture execution. |
| `validate_skillopt_matrix.ts` | Retain for matrix validation | Schema and completion tests cover declared scenarios. |
| `verify_skillopt_workspace.ts` | Retain for evaluation workspace verification | Verify exported files before running candidates. |
