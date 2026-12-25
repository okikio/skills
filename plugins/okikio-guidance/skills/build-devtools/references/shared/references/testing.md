# Testing rules

## Select the runner and runtime

For Deno-first TypeScript libraries, default to the same source tests across runtimes:

```ts
import { describe, it } from "node:test";
import { expect } from "@std/expect";
import * as fc from "fast-check";
```

Use:

- `node:test` for `describe`, `it`, lifecycle hooks, and the normal test runner contract;
- `@std/expect` for Jest-style expectations;
- `fast-check` for high-value properties and adversarial generated inputs;
- Playwright Test for its browser journeys and lifecycle fixtures;
- Mitata for benchmarks.

Preserve a repository's established runner when it deliberately uses another
one. For frontend tests owned by Vitest, use the installed version's Browser
Mode when the contract needs a real browser. Read the focused
[Vitest reference](https://github.com/okikio/skills/blob/f87b6d8be913b4291ea90217739fd399cebd75bd/standard/skills/test-code/references/vitest.md) for version 5
configuration, provider ownership, assertions and benchmark migration. Do not
add another runner or duplicate test implementations merely to satisfy a
general preference or a second runtime.

Runtime-specific tests are appropriate when they prove a capability that cannot exist in the other runtime, such as OPFS, WebCodecs, a Node filesystem adapter, or a Bun-specific API.

## Apply the convention to its actual role

Namespace imports are useful for coherent runtime operation families, not a
blanket import style. Keep direct imports for test runners/assertions, schemas,
and types when they communicate the role. Document non-obvious test helpers and
invariants; trivial private fixtures do not require public API TSDoc. A runtime
schema owns validated serialized data, not every ephemeral object or live handle.
Preserve an explicit repository requirement and explain any material conflict.

## Test the contract, not the current line structure

A test should state which contract or regression it protects.

Before adding or moving a test, identify the failure it would catch, the
selected runner, the real fixture it needs, and why an existing test cannot
already cover it. Choose the smallest set of tests that exercises the changed
risk. The lifecycle list below is a set of scenarios to *consider*, not a
requirement to run every scenario on every PR.

Prefer tests near their owning package or capability. Do not create mirrored
`tests/unit/src/` trees, duplicate cross-runtime suites, or custom service
supervisors merely to match a reference layout. Use separate browser or
integration tests when the runtime or resource is itself part of the contract.
An assertion can be imported under an alias or executed by a helper; trace the
call before reporting a missing assertion from source text alone.

Prefer public behavior over private implementation state. Internal unit tests are appropriate for a complex parser, planner, state machine, or algorithm when that internal operation is itself a stable reasoning unit, but do not mirror private lines merely to increase coverage.

Source, syntax or AST checks are appropriate when the maintained contract is
an import rule, export shape, generated artifact or other structural property.
Use a parser for syntax-sensitive checks. A source-text assertion that freezes
private spelling, incidental file layout or call order cannot substitute for
the behavior that callers observe. Preserve security, schema, compatibility,
lifecycle and release checks that protect a real contract.

Tests are executable documentation. Keep the setup visible when it explains the scenario.

Tests must be deterministic and independent unless the test deliberately models shared state. Avoid order dependence, ambient wall-clock dependence, and shared mutable fixtures. Use a direct Arrange -> Act -> Assert story when it makes the protected contract easier to read. Do not over-abstract setup merely to remove repeated lines.

Public type inference is also part of the API. For schema-derived config helpers, generic APIs, overloads, discriminated unions, and adapter factories, compile small consumer fixtures that must succeed and fixtures that must fail. Check the inferred call-site surface directly instead of assuming implementation type checks prove caller ergonomics.

When renaming source, tests or benchmarks, trace imports and re-exports,
package entry points, fixture paths, runner discovery, task filters, snapshots,
coverage, reports, CI and cache inputs. Use the selected runner's native list
or discovery command to confirm the intended cases remain selected. Remove
obsolete paths with their consumers. A green command that discovers no tests
does not validate the change.

## Cover the lifecycle, not only the happy path

For a non-trivial capability, inspect and test the relevant layers:

- valid common path;
- invalid schema or malformed input;
- empty and minimum-size inputs;
- maximum configured limits and one step beyond;
- cancellation before start and during active work;
- cleanup after success, failure, and cancellation;
- close/abort or commit/rollback exclusivity;
- retries and exhausted retry policy;
- concurrency and stale/out-of-order completion;
- bounded memory and producer cancellation;
- partial reads/writes and range behavior;
- resource ownership and explicit disposal;
- real runtime behavior where the capability depends on runtime APIs.

Do not assume a type check proves I/O, streaming, browser storage, process signals, media behavior, or provider semantics.

## Diagnose a test process that will not finish

Find the live resource and its creation owner: a listener, pool, worker, timer,
subscription or unjoined task. Register cleanup immediately after acquisition,
make it run after setup/body failure, and await shutdown. Rerun the isolated
scenario and its affected checked lane. Use runner diagnostics available in the
installed version; Node-only handle diagnostics are optional and do not replace
Deno sanitizers. Do not hide ownership with process.exit, arbitrary sleeps or
forced shutdown. A finite timeout makes failure observable; it does not fix it.

## Property-based tests

Use `fast-check` for invariants where many equivalent inputs or operation sequences can reveal defects.

High-value properties include:

- parser chunk invariance;
- round-trip stability;
- canonicalization idempotence;
- no virtual-root escape after path normalization;
- schema acceptance/rejection stability;
- equivalence between optimized and reference implementations;
- state-machine legality under generated operation sequences;
- source preservation when an editor changes an unrelated field;
- no stale completion replacing a terminal canceled/failed state.

A property needs an independent oracle or invariant. Do not generate the expected result by calling the same logic under test.

## Browser tests

Use the selected runner with a real browser for browser-dependent contracts.
Vitest Browser Mode with its Playwright provider and Playwright Test have
different fixture and isolation contracts. Inspect the selected owner's
configuration and cleanup. An emulated DOM does not establish actual browser
policy or rendering behavior.

Probe capabilities rather than hard-code browser brand assumptions. Test fresh and persistent contexts when persistence matters. Use real workers, iframes, service workers, user activation, storage, media, or permission flows where those are part of the contract.

Keep portable algorithms in the repository's ordinary unit-test runner. Do not
move path math, record adapters or pure planners into a browser suite merely
because the final application runs in a browser.

## Benchmarks

Benchmarks answer performance questions; tests answer correctness questions. Keep
them in separate files. A test of the measured operation belongs in the test
suite, and a benchmark file has no assertion and no check mode. See
[give the file one job](benchmarks.md#give-the-file-one-job-measure).

Use the selected benchmark harness with representative inputs. Mitata remains
the default for this collection's portable TypeScript library work. Use
Vitest's version-specific benchmark fixture when that runner owns the scenario.
Measure the physical work that matters, such as throughput, latency,
allocations, heap growth, requests, writes, process count or cancellation
latency. Compare against a baseline or alternative when the result is meant
to justify an optimization.

Do not tune implementation on a tiny benchmark that does not resemble the production access pattern.

## Cross-runtime validation

When a package claims Deno, Node, Bun, browser, or worker support, use separate type/runtime views so one environment cannot accidentally provide globals for another.

Exercise the same deterministic TypeScript source in each declared runtime.
Keep Deno, Node and Bun executions separate when those hosts are supported. Add
browser execution for browser contracts, including behavior that a DOM
simulation cannot establish.

If the current host lacks a runtime, record that check as blocked. Do not replace production imports with host-specific shims merely to make an agent environment green. Keep disposable host adaptations in the repository-approved ignored investigation workspace, outside normal test discovery and shipped artifacts. Installed `.agents/` guidance is maintained source, not scratch storage. Keep durable tests in their normal owning package or test tree.

## Artifact tests

For a release or ZIP deliverable, rerun the relevant validation against the exact extracted artifact.

At minimum:

1. build or create the deliverable;
2. extract it into a clean directory;
3. compare expected source/package file lists;
4. recreate only validation-side host setup when needed;
5. rerun the applicable type, test, build, and package checks;
6. inspect generated ESM/declarations/manifests or other produced output;
7. compute and report a hash when practical.

A source tree passing while the delivered archive fails is a failed delivery.

## Anti-patterns

- tests that only execute code without meaningful assertions;
- generated expected values that reproduce the implementation;
- source assertions that freeze incidental implementation details;
- mocked behavior asserted against the same mock as its only oracle;
- giant snapshots for contracts better expressed structurally;
- timing-sensitive sleeps when an explicit signal/state transition can be awaited;
- hiding the scenario behind generic test helpers;
- marking browser or Bun behavior passed from type checking alone;
- using a compatibility shim as the only proof that the intended runtime works.
