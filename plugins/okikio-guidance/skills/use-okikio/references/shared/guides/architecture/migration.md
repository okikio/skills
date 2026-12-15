# Migrate and verify the architecture

Staged consumer cutover, verification matrix, anti-patterns, decision checks and final principles.

Read the [guide index](../library-first-architecture-guidebook.md) to select adjacent decisions. The
[shared quality contract](../software-quality.md) owns common engineering obligations.
Use the target project's current instructions and selected tools.

Read the [programming model and acceptance criteria](model.md) first. Adapt the
examples to the actual consumer, dependency graph and resource owners.

## Refactoring handoff

### Phase 0: establish evidence

Before changing architecture:

- inventory packages, entry points, exports, and runtime targets;
- trace every command from parser to domain side effect;
- identify import-time effects;
- record configuration loading and precedence;
- trace LogTape configuration and disposal;
- identify every resource and owner;
- identify all arrays that can grow with workload;
- identify queues and their bounds;
- identify restart, checkpoint, and durability claims;
- capture installed CLI behavior;
- create cold-start, throughput, memory, and cancellation baselines.

Produce a dependency graph for representative entry points:

```text
core import
browser import
WARC import
CLI --help
full browser analysis
```

### Phase 1: preserve one representative command

Choose a command that exercises the most important path. Add characterization tests around:

- inputs and source precedence;
- output bytes and artifacts;
- structured failures and exit classes;
- cancellation;
- cleanup;
- partial result behavior;
- checkpoint behavior if present.

Do not refactor every command simultaneously.

### Phase 2: write the desired consumer first

Create a failing integration test that expresses the target library API. The
fictional testing subpath supplies a disposable fixture with the required
capabilities; use the actual project's fixture owner.

```ts
import { it } from "node:test";
import { expect } from "@std/expect";
import * as analysis from "@example/analysis";
import * as fixtures from "@example/analysis/testing";

it("analyzes domains without the CLI", async () => {
  await using fixture = await fixtures.create();

  const operation = analysis.create(fixture.capabilities);
  const result = await operation.run({
    domains: ["example.com"],
    policy: fixture.policy,
  });

  expect(result.summary.targetCount).toBe(1);
});
```

The test should not construct an application runtime, parse arguments, configure sinks, or write terminal output.

### Phase 3: define four stable contracts

Define only what the programmatic consumer needs:

1. request;
2. result;
3. structured failures;
4. domain events.

Do not export the internal queue, stage objects, mutable context, or concrete runtime.

### Phase 4: classify the existing context

For every field in a large context object, classify it as one of:

| Classification | Destination |
|---|---|
| Domain input | Request or domain value |
| Execution policy | Options or policy value |
| Required capability | Focused capability contract |
| Resource | Disposable handle with owner |
| Diagnostic context | LogTape context or event metadata |
| Application concern | CLI composition root |
| Internal implementation | Private module state |

Delete fields that merely duplicate information available from another owner.

### Phase 5: extract the use-case orchestration

Move the meaningful domain sequence behind the named use case. Keep existing stage implementations internally if necessary, but stop exposing them as the public integration contract.

| Design | What the caller depends on |
| --- | --- |
| Before extraction | The CLI's runtime, stage registry, stages and shared context |
| After extraction | `analysis.run(request)`, with capabilities supplied to `analysis.create` during composition |

Keep orchestration private to the analysis implementation. It composes focused
capabilities and batches without making the caller manage stage objects.

### Phase 6: introduce explicit resource scopes

For each resource:

- define acquisition;
- define ownership;
- implement `Disposable` or `AsyncDisposable` where supported;
- add `try/finally` fallback where required;
- verify partial construction cleanup;
- verify cancellation cleanup;
- add leak checks.

Begin with high-cost resources:

- browsers;
- contexts and pages;
- workers;
- database clients and transactions;
- stream readers and writers;
- temporary directories;
- LogTape configuration and sinks;
- c12 watchers.

### Phase 7: replace accidental materialization

Find APIs returning large `Promise<T[]>` results.

For each, decide:

- bounded final array;
- `Iterable<T>`;
- `AsyncIterable<T>`;
- `AsyncIterable<Batch<T>>`;
- byte stream;
- external artifact reference.

Introduce bounds before increasing concurrency.

### Phase 8: establish data-oriented kernels

Profile and identify hot transforms. For each:

1. document input volume and layout;
2. document field access patterns;
3. measure allocations and copies;
4. create a representative benchmark;
5. compare object, batched, and columnar representations where justified;
6. retain the simplest representation that meets the target.

Do not optimize command parsing while browser memory dominates the workload.

### Phase 9: isolate ecosystem owners

- Optique owns CLI grammar and generated surfaces.
- c12 owns config discovery and layer evaluation.
- The application resolver owns final precedence and provenance.
- LogTape records diagnostics; the executable configures and disposes it.
- unstorage is used only where its selected driver meets the checkpoint guarantee.
- Hookable is used only for supported extension surfaces.
- Temporal or another engine is used only when durable execution requirements justify it.

### Phase 10: add the second consumer

Add one of:

- an HTTP API endpoint;
- a worker entry point;
- a direct library example;
- a scheduled process;
- a test harness that substitutes all I/O.

The second consumer must use the same use-case contract without importing the CLI.

### Phase 11: validate selective adoption

For each public entry point:

- bundle a fixture;
- inspect retained dependencies;
- run it in its target runtime;
- verify no import-time I/O;
- record startup and memory;
- assert excluded adapters are absent.

### Phase 12: remove compatibility scaffolding deliberately

After all consumers use the new contract:

- remove generic `run...` aliases that retain CLI terminology;
- remove the shared mutable runtime context;
- remove stage registration surfaces that are no longer extensions;
- remove duplicate configuration loading;
- remove library-owned sink setup;
- remove eager adapter registries;
- update TSDoc, examples, and package exports;
- run installed-artifact and clean-environment verification.

## Verification matrix

### API and composition

- Core use case runs without CLI imports.
- Each low-level capability is independently testable.
- A second consumer composes the same use case.
- Strategic ecosystem semantics are preserved.
- No public type exposes a private implementation type.

### Packaging and tree-shaking

- ESM output remains static and analyzable.
- `sideEffects` metadata is accurate.
- Subpath exports are explicit.
- Core-only fixture excludes browser and storage adapters.
- Browser-only fixture excludes WARC-only code.
- CLI help path avoids heavy command imports where practical.

### Data flow

- Large operations do not require complete in-memory materialization.
- Batch count and byte size are bounded.
- Early consumer termination cancels or closes upstream work.
- Stream writers await backpressure.
- Partial-failure behavior is documented and tested.

### Resources

- Success disposes every owned resource.
- Failure during construction disposes earlier resources.
- Cancellation disposes browsers, workers, streams, and transactions.
- Cleanup has a deadline and stable outcome.
- No test leaves handles, timers, watchers, or subprocesses alive.

### Performance

- Cold-start and installed `--help` baseline recorded.
- Common and large workloads benchmarked.
- p95 and p99 reported where meaningful.
- Peak memory and allocation behavior measured separately.
- Throughput is measured with the real batch and persistence path.
- Cleanup and recovery latency are measured.
- Performance claims identify hardware and runtime versions.

### Recovery

- Checkpoint records committed output only.
- Changed inputs reject incompatible resume.
- Duplicate delivery does not create duplicate logical effects.
- Crash after output commit but before checkpoint is reconciled.
- Crash after checkpoint but before acknowledgement is safe.
- Operator can inspect and repair non-terminal runs.
- Durable claims survive process and worker termination tests.

## Anti-patterns

### The library-shaped CLI

Symptoms:

- exported options mirror command flags;
- functions read environment variables or current working directory;
- output format is selected inside domain code;
- errors are terminal strings;
- handlers call `Deno.exit()`;
- a browser package exports `runBrowserPackage...()`.

Correction: move process interaction to the CLI and expose domain requests and results.

### The universal runtime

Symptoms:

- one object contains every dependency and state value;
- every package imports runtime types;
- tests construct dozens of irrelevant fields;
- importing one capability reaches every adapter;
- lifecycle ordering is implicit.

Correction: focused capabilities and resource scopes.

### The stage framework for code you control

Symptoms:

- every operation implements the same stage interface;
- shared context mutates across phases;
- order is known only by registry configuration;
- domain values are hidden inside context fields;
- extension hooks exist without external extensions.

Correction: named use cases, explicit data flow, and stage events for observation only.

### The lowest-common-denominator adapter

Symptoms:

- LogTape reduced to `log(string)`;
- storage reduced to methods that cannot express required atomicity;
- streams reduced to arrays;
- configuration layers flattened before provenance is captured;
- durable engines hidden behind an interface that omits replay and operator controls.

Correction: preserve strategic semantics or define a richer minimally sufficient contract.

### Streaming in name only

Symptoms:

- source buffers everything before yielding;
- internal queue is unbounded;
- downstream persistence collects all records;
- logs serialize full batches eagerly;
- cancellation does not reach producers.

Correction: trace the pipeline end to end and bound every queue and materialization point.

### Data-oriented cargo culting

Symptoms:

- typed arrays introduced without a profile;
- ergonomic APIs replaced with packed structures everywhere;
- conversion costs ignored;
- I/O-bound paths optimized for CPU cache;
- benchmark inputs are tiny and synthetic.

Correction: start with transformations, volumes, access patterns, and measured bottlenecks.

### Fake resumability

Symptoms:

- an index is saved before output commits;
- retry starts a new logical operation;
- changed input is accepted under the same checkpoint;
- memory queue state is called durable;
- external effects have no idempotency key.

Correction: versioned identity, committed checkpoints, reconciliation, and proportional durable infrastructure.

## Decision checklist

Before introducing an abstraction, answer:

1. What concrete use case needs it?
2. What knowledge or design decision does it hide?
3. Is it a domain capability, application concern, ecosystem adapter, or internal mechanism?
4. Can it be used independently?
5. What data shape reflects its workload?
6. Who owns every resource it creates?
7. What are its concurrency and buffer bounds?
8. What does cancellation do?
9. What happens after early termination?
10. What restart or durability claim does it make?
11. Which ecosystem semantics must be preserved?
12. Which dependencies are retained when only this capability is imported?
13. How will performance be measured?
14. What evidence would justify a more complex representation?
15. What is the simplest design that still meets the contract?

## Final architecture principles

1. **Use-case first, not flowchart first.** Start from the programmatic operation and the caller's desired code.
2. **Organize around hidden decisions.** Modules own knowledge likely to change, not merely phases of one workflow.
3. **Compose at every scale.** Values, data flows, capabilities, policies, ecosystems, lifecycles, packages, and operations all matter.
4. **Preserve semantics.** Do not reduce strong ecosystems to weak generic interfaces.
5. **Make selective adoption physical.** Module and package graphs should match conceptual boundaries.
6. **Choose truthful data shapes.** Arrays, iterables, async iterables, streams, and artifacts express different contracts.
7. **Stream between systems and batch within systems.** Preserve incrementality while controlling per-record overhead.
8. **Design around actual data.** Volumes, layouts, transforms, access patterns, and hardware determine hot-path representation.
9. **Make ownership lexical where possible.** Acquire, use, transfer, and dispose resources explicitly.
10. **Bound everything that can grow.** Concurrency, queues, bytes, retries, logs, and cleanup time all need limits.
11. **Measure the workload users run.** Cold start, throughput, memory, tail latency, cleanup, and recovery are separate metrics.
12. **Name recovery guarantees precisely.** Restartable, checkpoint-resumable, and durably orchestrated are different systems.
13. **Keep the CLI thin but capable.** It owns interaction and process lifecycle, not domain semantics.
14. **Provide convenience without captivity.** Common use cases should be easy, lower-level capabilities should remain available, and neither should force a universal framework.

> **Final standard**  
> A good library composes without erasing semantics, performs without hiding costs, owns resources without leaking them, and resumes without pretending that in-memory progress is durable.

