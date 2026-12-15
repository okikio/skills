# Integrations retain their selected owners

Logging, CLI grammar, configuration, compiler tooling, UI lifecycle and library reuse.

Read the [guide index](../engineering-standards.md) to select adjacent decisions. The
[shared quality contract](../software-quality.md) owns common engineering obligations.
Use the target project's current instructions and selected tools.

Read [review and authority](review.md) before an engineering change. Then load
only the owners affected by the task.

## LogTape is the default diagnostics model when selected by the project

Reusable packages can use LogTape to record structured diagnostics. They do not configure global logging.

| Owner | Responsibility |
| --- | --- |
| Reusable package | Obtain a logger for its category and emit structured diagnostics |
| Application or CLI | Configure sinks, formatting, levels, exposure policy, telemetry and retention; await logger shutdown before process exit |

Use hierarchical categories that follow subsystem ownership:

```text
media.convert
media.download
app.browser.capture
app.analysis.collect
```

Avoid encoding all searchable dimensions in a message string. Keep stable properties structured. Use lazy properties for expensive diagnostic values and rate controls for repetitive hot paths when the record volume justifies them.

Keep a repository-selected formatter when it communicates its records, stages, metrics, resource trees and completion summaries clearly. Treat `@logtape/pretty` as a useful reference or fallback, not an automatic replacement. Test narrow terminals, non-TTY output, multiline values, causes, and structured property rendering.

### Logs do not replace domain authority

A log record can observe a stage, result, event, or metric without becoming the only durable representation of that information.

Keep these concepts separate when they serve different consumers:

```text
command result
domain event
workflow history
task state
artifact
metric
diagnostic record
```

Successful work is also evidence. Do not make a fingers-crossed or sampling sink the only record of success. Human output can collapse repetitive successful records into counted summaries, while a durable diagnostic route can retain the full structured records according to the configured retention policy.

### Redaction is a route-specific data policy

Redaction can remove exactly the field needed to diagnose a failure. Trace real log call sites before enabling broad patterns. Determine:

- which fields are verified secrets or personal data;
- which fields are required to debug failures;
- which sinks can leave the process;
- what stable result schemas are allowed to expose;
- whether the chosen redaction preserves useful non-secret evidence.

Do not automatically apply diagnostic redaction to stable user-requested results such as `config show`, exports, or support bundles. Those outputs need their own schema and exposure policy. Keep structured values intact until after the relevant policy runs. Add tests that prove both sides: known secrets are hidden and known diagnostic IDs, paths, causes, or URLs remain visible when they are not secret.

Use `@logtape/testing` when log behavior is part of the contract. Recorder and failure-reporting helpers are preferable to assertions against formatted console text when the structured record is the real API.

### Sinks and reusable writers stay runtime-neutral

Reusable CLI output code should accept a small writer contract instead of calling `Deno.stdout`, `Deno.stderr`, or Node streams directly. The executable adapter can bind those host streams.

LogTape 2.3.1 keeps a plain `Sink` synchronous. When output requires async backpressure or I/O, use `AsyncSink` plus `fromAsyncSink()`. The resulting sink uses asynchronous disposal, so configure and shut it down through the async LogTape lifecycle. Verify the installed LogTape version before copying version-specific code.

## Optique is selected per CLI, not imposed on every library

CLIs that use Optique should let Optique own command grammar, choices, aliases, typo suggestions, source-aware parsing, help, completion, and manuals instead of duplicating those systems. Use `@optique/logtape` when its logging grammar matches the CLI instead of hand-building equivalent verbosity/output options.

That does not make Optique the parser for every project. A project can deliberately own a native parser. Luchalibre is an example of the distinction:

| Package | Role |
| --- | --- |
| `@luchalibre/cli` | Owns native argument parsing |
| `@luchalibre/optique` | Provides the optional compatibility, reference and conformance adapter |

The reusable core must not depend on Optique parser types merely because one executable uses Optique.

Inspect the repository lockfile and the [official runner documentation](https://optique.dev/concepts/runners) before using version-specific APIs. The earlier audit recorded Optique 1.2.1 on 2026-08-19; that dated observation does not establish the version installed in a consuming project.

## Parsing, resolution, and execution are separate responsibilities

A parser interprets one representation that has already been supplied. It does not need to become the owner of every place a value could come from.

A resolver combines sparse values from independent sources, records precedence/provenance, and applies declared defaults at the correct stage.

Execution owns live effects and resources.

| Stage | Input | Result |
| --- | --- | --- |
| Parse | One supplied representation | Sparse authored values |
| Resolve | Sparse values from each supported source | A runtime request with declared precedence and defaults |
| Execute | The resolved request and injected capabilities | Effects with explicit resource ownership |

Do not make parser inspection, help generation, or source discovery execute callbacks that acquire resources. Do not represent missing, deferred, pending, or skipped control state by inventing a fake value of the domain type.

## Configuration keeps authored layers sparse

CLI, environment, file, and programmatic sources are authoring layers. Defaults should not erase provenance before precedence resolution.

For example, CLI, environment and file readers each produce a sparse patch.
The resolver applies precedence and explicit operations to those patches. Only
then does the runtime schema apply defaults and transforms to produce the
complete configuration.

Plain arrays normally replace inherited arrays unless the project defines explicit append/prepend/replace operations.

Discriminated union variants should replace atomically when recursive merge would create an impossible hybrid.

Record provenance during resolution. Do not attempt to infer the winning source afterward from the final value.

## Unplugin integrations belong to the build layer that uses them

When the repository already uses the Unplugin ecosystem and a maintained integration removes framework-specific glue, prefer that integration over a custom compiler plugin.

For Unplugin Icons, for example, verify:

- the selected bundler adapter;
- the selected renderer compiler;
- on-demand virtual imports;
- SSR/SSG behavior;
- custom icon collections when used;
- auto-import configuration when used;
- generated TypeScript support;
- production bundle inclusion.

Do not add an Unplugin package merely because another project uses it. Confirm it solves the current build problem and is compatible with the current framework and lockfile.

## Oxc and build tooling follow repository ownership

When a repository has selected Oxc for parsing, transforms, linting, or build work, reuse the maintained Oxc integration instead of introducing Babel or another parallel compiler stack without a concrete capability gap. The same rule applies to Unplugin and mise: reuse the owner the repository selected, verify its current API and generated output, and avoid creating a second tool graph that can drift.

Tool popularity elsewhere is not enough reason to add it. The owner must solve the exact current job and survive the repository's real runtime, bundler, type, and artifact checks.

## Web UI uses the renderer's actual lifecycle

Do not copy React lifecycle code mechanically into Solid or vice versa.

When a project uses Astro + React, Base UI, Tailwind CSS v4, cnfast, TanStack Router, Motion, and Unplugin Icons, preserve the ownership model of those tools rather than wrapping them into one generic UI abstraction.

Generated component code must be adapted to the local renderer, accessibility primitives, tokens, icons, and font ownership.

## Motion has a job

Motion should explain a state change, preserve continuity, confirm action, guide attention, or express deliberate product character.

Before adding an animation, ask:

1. What changed?
2. What should the user understand because of the motion?
3. How often will the user trigger it?
4. Can the user interrupt it?
5. What happens under reduced motion?
6. Can the real target device render it smoothly with production data?

High-frequency actions should be shorter and quieter than one-time onboarding moments.

Test origin, interruption, keyboard use, touch use, reduced motion, offscreen work, cleanup, and slower devices.

## Prefer established libraries over project-local reinvention

Before writing a custom implementation, inspect:

1. Web platform APIs;
2. `@std/*` packages;
3. existing project utilities;
4. existing project dependencies;
5. focused well-maintained ecosystem libraries.

A dependency is useful when its contract matches the problem. Do not add a dependency only to avoid writing ten lines, and do not rewrite a mature parser, storage driver, or runtime integration merely to avoid a focused dependency.

For adapters, bridges, and protocols, inspect the upstream source and official documentation. When the contract is subtle, review relevant issues, pull requests, or conformance tests too.

