# Verify behavior and the delivered artifact

Tests, property checks, workloads, bounds, native tooling, artifacts and completion evidence.

Read the [guide index](../engineering-standards.md) to select adjacent decisions. The
[shared quality contract](../software-quality.md) owns common engineering obligations.
Use the target project's current instructions and selected tools.

Read [review and authority](review.md) before an engineering change. Then load
only the owners affected by the task.

## Tests use `node:test` and `@std/expect` by default

Deno-first package tests should normally import:

```ts
import { describe, it } from 'node:test';
import { expect } from '@std/expect';
```

Use the same test source in Deno and Node when the behavior is portable.

Public type inference is part of the API. Compile small consumer fixtures that must type-check and fixtures that must fail with the intended type error when a generic, schema-derived authoring helper, overload, or discriminated union exposes non-trivial inference.

Use `fast-check` when generated adversarial inputs can expose an invariant violation.

Use the selected browser runner for actual browser behavior. A Vitest-owned
frontend can use Browser Mode with its Playwright provider; Playwright Test has
a different fixture and isolation contract. Follow the
[Vitest version-specific reference](https://github.com/okikio/skills/blob/f87b6d8be913b4291ea90217739fd399cebd75bd/standard/skills/test-code/references/vitest.md)
before changing browser configuration or benchmark fixtures.

Use Mitata for portable benchmarks unless the repository has selected another
harness for that scenario.

A frontend application that already uses Vitest can keep Vitest. The rule is not to replace a deliberate local runner only for stylistic consistency.

## Test contracts at several levels

The exact layers depend on the capability, but a mature package often needs:

```text
schema tests
unit tests
integration tests
lifecycle tests
runtime-specific tests
browser tests
conformance tests
performance tests
consumer/package tests
```

A type-only pass does not prove media I/O, filesystem behavior, process signals, browser storage, HLS parsing, network cancellation, or SQL semantics.

### Non-happy paths are first-class

Review and test:

- empty input;
- malformed input;
- exact minimum and maximum values;
- one value beyond each limit;
- cancellation before and during work;
- partial reads/writes;
- close versus abort;
- cleanup after failure;
- stale completion;
- concurrent operations;
- bounded buffering;
- retry exhaustion;
- unsupported runtime capability;
- process or worker shutdown;
- persisted recovery where applicable.

## Property tests protect invariants

Good `fast-check` properties include:

```text
round trip
idempotence
chunk invariance
canonical path never escapes root
optimized result equals reference result
source-preserving rewrite keeps unrelated syntax
state machine never reaches illegal state
late completion never replaces terminal cancellation
```

The oracle must be independent. Do not compute the expected value by reusing the function under test.

## Benchmarks use representative workloads

Use the selected harness to measure a real performance question. Mitata is this
collection's default for portable TypeScript library benchmarks.

Record the physical metrics that matter:

- operations or domains per second;
- bytes per second;
- p50/p95/p99 latency when relevant;
- peak and retained memory;
- allocations;
- active processes, workers, tabs, or requests;
- provider request count;
- write count;
- cancellation latency;
- startup and cleanup.

Compare the implementation against a baseline, previous version, reference implementation, or alternative when the benchmark is meant to justify a design choice.

Do not optimize against an input that bears no resemblance to production.

## Every growing operation needs a limit

Ask what can grow:

```text
buffer
queue
cache
parts
files
requests
workers
processes
browser tabs
routes
retries
response body
log retention
```

Then make the limit explicit or prove the operation is inherently bounded.

A streaming API is not memory-bounded merely because it accepts a stream. An unbounded producer can still outrun a consumer unless backpressure or admission limits exist.

## Optimizations that can change behavior need an off switch

Examples include:

- partitioning;
- caching;
- prefetching;
- native copy/move selection;
- multipart promotion;
- speculative reads;
- alternate parser fast paths.

When the optimization changes observable behavior, durable layout, consistency, request shape, or failure semantics, make it independently disableable and inspectable.

Document the physical work it changes and the tradeoff it introduces.

## Validation is layered

A substantial code change is not done after one green test command.

Run the applicable matrix:

```text
format changed code
lint
strict type checks
unit tests
integration tests
lifecycle tests
browser/runtime tests
conformance tests
benchmarks
build
package
runtime smoke tests
generated output inspection
documentation checks
consumer flow
```

Use the repository's canonical Deno tasks when available. Record every native gate as **passed**, **failed**, **blocked**, or **not applicable**. A blocked runtime check is not success. State the exact runtime/tool that was unavailable.

When Deno or JSR is unavailable in an agent host, keep production imports unchanged. A disposable host adaptation can prove only the behavior it actually exercises. Keep it in the repository-approved ignored investigation workspace, and record the native checks that remain unavailable. Do not migrate production code to Node to satisfy the validation host.

## Keep maintained guidance separate from disposable investigation

An installed `.agents/` tree contains maintained skills, guides and references.
Preserve its source ownership and complete document dependencies. Do not place
temporary shims, generated test builds or one-off scripts beside that guidance.

Use the repository's established ignored investigation directory for:

- temporary host shims;
- generated test builds;
- browser test servers;
- compatibility declarations used only by the validation host;
- investigation scripts and reports.

Verify that Git ignores the directory and that normal test discovery, package
contents, build inputs and container contexts exclude it. Do not impose a new
directory name when the project already has an appropriate location. Temporary
validation code must not become a production dependency or package export.

Keep durable regression tests and recurring tooling with their maintained
owners. Preserve useful investigation evidence through the project's recovery
process before discarding scratch files.

## `.mise/tasks/` owns repository tasks

Do not add a root `scripts/` dumping directory for normal developer
operations. Use `.mise/tasks/` for repository tasks when Mise is the selected
task runner. Prefer short shell file tasks that directly invoke the real tool
or project-owned CLI. Do not create another task planner or `.mise/lib/`
application around them. Required GitHub checks should guard failures relevant
to the changed source or artifact; benchmarking and production apply are
separate deliberate workflows.

## A deliverable is verified only after the artifact is verified

For a source change that produces a ZIP, npm package, JSR package, executable,
bundle or generated site, check the working tree first. Create the artifact,
extract or install that exact output in a clean location and repeat the relevant
checks there. This catches packaging omissions that a source check cannot see.

For a ZIP:

1. run the available checks in the working tree;
2. inspect the diff and remove generated/validation debris;
3. create the ZIP;
4. extract that exact ZIP into a clean directory;
5. compare the expected file list;
6. recreate only validation-side host setup;
7. rerun the applicable checks;
8. inspect generated output and package manifests;
9. compute SHA-256;
10. report any runtime that remained unavailable.

A working tree passing while the delivered ZIP fails means the delivery failed.

## Completion report

A useful final engineering report states:

- what changed;
- why the change exists;
- exact changed files;
- important behavioral differences;
- commands run and their results;
- runtime/browser/provider checks that passed;
- checks that were blocked and why;
- artifact path and hash;
- unresolved issues that still affect the claim.

Do not call work complete when a claimed behavior remains untested.

## Freshness notes for selected ecosystem rules

These cross-project rules were rechecked on 2026-08-19. Repository lockfiles and current primary documentation still decide version-specific implementation details.

- LogTape: https://logtape.org/ and https://logtape.org/changelog. LogTape 2.3.1 is the current release verified for this refresh. A plain `Sink` remains synchronous; asynchronous output uses `AsyncSink` and `fromAsyncSink()`.
- Optique: https://optique.dev/ and its changelog. The earlier source snapshot used Optique 1.2.1 and treated 1.3.0 as unreleased. Check the installed version and current release evidence before applying those examples.
- Oxc: https://oxc.rs/docs/. Reuse the repository-selected Oxc parser, transform, lint, format, or resolver path when it satisfies the need instead of silently creating a parallel compiler stack.
- Standard Schema: https://standardschema.dev/. Standard Schema validator interoperability and Standard JSON Schema representation are separate contracts.
- Unplugin Icons: https://github.com/unplugin/unplugin-icons. Verify the exact bundler/framework compiler and generated SSR/SSG output rather than assuming an integration is correct because the package is installed.
