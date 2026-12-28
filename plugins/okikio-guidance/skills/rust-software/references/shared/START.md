# Select the capability and the decisions it affects

Apply the [engineering contract](handbook/start/required.md) at task startup.
Read it once unless the host has already supplied it. Identify the requested outcome and the decision that
controls the next useful action. Consult the [shared quality guide](guides/software-quality.md)
and [product method](guides/product/README.md) when their details affect that
decision. Investigate connected systems and reusable capabilities before design.
Keep one evolving plan and reuse existing evidence. A task that introduces a new
contract can add a companion skill at that point.

The project keeps its own instructions, supported hosts, tools and delivery
requirements. Use the [generic profile](handbook/profiles/generic.md) unless its
current instructions select another policy. The [handbook](handbook/README.md)
explains the method; its [playbook](handbook/playbook.md) selects procedures and
evidence gates. Skills carry out the engineering inside those procedures.
[Guidance ownership](GUIDANCE.md) explains which source answers each question.

| Requested work | Capability |
| --- | --- |
| Frame product unknowns and an experiment plan | `plan-changes` |
| Test a material documentation or dependency claim early | `explore-ecosystems` |
| Plan before implementation | `plan-changes` |
| Refactor, migrate or remove legacy paths | `refactor-code` |
| Test design, regression or reproduction | `test-code` |
| Review code or report findings | `review-code` |
| Measure or assess performance | `benchmark-code` |
| Validate and exercise the real capability/artifact | `verify-behavior` |
| Write docs, comments or explanatory diagrams | `write-docs` |
| Group/stage authorized changes and write commits | `commit-changes` |
| Draft a reviewer-facing PR explanation | `prepare-pull-requests` |
| Release candidate, changelog or authorized publication | `release-software` |

Ordinary implementation stays with the actual domain owner below. Diagnosis,
review, planning and drafts do not authorize fixes or external publication.
Choose companions by changed decisions, not every technology mentioned.

| Decision | Domain/runtime companion |
| --- | --- |
| HTTP/service/gateway | `build-apis` |
| Authentication/session/provider and auth schema | `build-auth` |
| PostgreSQL, ClickHouse, queries, migrations, projections | `build-data` |
| Durable jobs, workers, replay, recovery | `build-workflows` |
| CLI grammar, streams, exits | `build-clis` |
| Reusable API, exports and resource ownership | `build-libraries` |
| Mise, CI, generators, harness and packaging mechanics | `build-devtools` |
| Deno execution or Deno/JSR package contract | `deno-software` |
| Python code/runtime | `python-software` |
| Rust source, Cargo, memory, SIMD, Wasm or native FFI | `rust-software` |
| Project utilities: `okikio/utils` for personal work or `Kaiju-Ind/Utils` for Kaiju | `use-utils`, starting with its project selector |
| Okikio libraries such as `@okikio/undent` | `use-okikio` |
| Material dependency comparison or integration | `explore-ecosystems` |
| Renderer/browser/hydration/focus/motion execution | `build-web` |
| Site content, routes, publishing and Astro | `build-sites` |
| Product sessions, URL/cache/local state | `build-web-apps` |
| Visual hierarchy, Apple interaction, motion purpose and catalogs | `design-interfaces` |
| Detailed accessibility audit | `accessibility` |
| Exact installed shadcn primitives/registry | `shadcn` |

## Read the page of the file before you edit it

These pages have the way we use each tool, every field that matters, and the
mistakes that cost time. One page is enough for one file. A project that chose
another tool keeps it.

| You touch, or you are about to write | Read | Skill |
| --- | --- | --- |
| `mise.toml`, `mise.lock`, `.env`, a CI workflow | [Mise](references/tools/mise.md) | `build-devtools` |
| `.mise/tasks/**`, a task, a cache rule | [Mise tasks](references/tools/mise-tasks.md) | `build-devtools` |
| `package.json`: exports, imports, dependencies, scripts | [package.json](references/tools/package-json.md) | `build-devtools` |
| `pnpm-workspace.yaml`, a catalog, `pnpm-lock.yaml` | [pnpm](references/tools/pnpm.md) | `build-devtools` |
| `tsdown.config.ts`, a build, a Docker image of a service | [tsdown](references/tools/tsdown.md) | `build-devtools` |
| A lint config, a style rule, a review comment that repeats | [Lint rules](references/tools/lint.md) | `build-devtools` |
| A new lint rule, its repair or its speed | [Write a lint rule](references/tools/write-a-lint.md) | `build-devtools` |
| `deno.json`, `deno.jsonc` | [deno.jsonc](references/tools/deno-json.md) | `deno-software` |
| `*.test.ts`, a fixture, a test command | [node:test](references/tools/node-test.md) and [@std/expect](references/tools/std-expect.md) | `test-code` |
| `*.bench.ts`, a number about speed | [Mitata](references/tools/mitata.md) | `benchmark-code` |
| A helper for a path, a glob, text, bytes or a stream | [@std](references/tools/std.md) | `deno-software` |
| A helper for time, cancellation, retries, limits, settings, IDs, SQL or requests | [@okikio/utils](references/tools/okikio-utils.md) | `use-utils` |

A review of Deno auth code needs review-code and build-auth; add deno-software when runtime-specific behavior matters.
A small Astro React island fix needs build-web for renderer/lifetime and the
state or publishing owner for the changed contract; it does not imply Next.js.
A benchmark still needs readable fixtures and accurate comments. A test, not the
benchmark, shows that the measured operation is correct.
Keep one discovery, plan and verdict; do not recursively load every companion.
If one is unavailable, inspect the contract and state the consequential limit.

Read the portions of a resource that control the decision. Recover truncated
material when it matters. Resource indexes are lookup maps, not reading
checklists. Historical entrypoints are available through Git rather than the
active skill tree.

For upkeep, run this collection's `deno task validate` and inspect an isolated
bundle from `deno task bundle`. Structural checks establish metadata, routing
and installation integrity. Model behavior and customer outcomes need their
own evidence. Source directories share files; use the documented bundle or
whole-pack adoption procedure before installing them elsewhere.
