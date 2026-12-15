# A library provides a useful programming model

The problem, desired consumer, acceptance criteria and capability depth.

Read the [guide index](../library-first-architecture-guidebook.md) to select adjacent decisions. The
[shared quality contract](../software-quality.md) owns common engineering obligations.
Use the target project's current instructions and selected tools.

> **Current standards note (2026-08-19):** Use [Okikio Engineering Standards](../engineering-standards.md) for current cross-project naming, schema/type, comments/TSDoc, formatting, testing, logging, dependency, compatibility, validation, and delivery rules. This document remains authoritative for its domain-specific design and dated implementation evidence where it is more specific.

## Library-First Architecture Guidebook

Package names under `@example/` and `analyzer` commands are illustrative, not
published APIs. Adapt the ownership model to the project's actual contracts.

### Composable, tree-shakable, data-oriented TypeScript libraries with a CLI as an optional application interface

**Status:** Architecture guide and refactoring handoff  
**Audience:** Library authors, CLI engineers, platform engineers, and implementation agents  
**Runtime baseline:** Deno v2, strict TypeScript, ESM, explicit file extensions  
**Research reviewed:** July 23, 2026

> **Working definition**  
> A good library is a coherent, selectively adoptable capability. It composes at the value, protocol, policy, lifecycle, ecosystem, package, and operational levels without erasing the semantics of the systems around it. Its public data shapes reflect the real workload. Its resources have visible owners. Its package graph lets consumers pay only for the work, dependencies, data, and lifetimes they choose.

## Executive handoff

### Apply the model to current capabilities

The corrective examples address a CLI-shaped extraction; they do not prohibit
verified Context, Task, resource, endpoint, or workflow programming models.
Name what each concept owns and inspect its actual public contract. The public
[okikio/utils source](https://github.com/okikio/utils) separates definitions,
bindings, compilation, runtime lifetime and host transport. Its source package
identities do not prove registry availability. Ownership does not require a
literal `utils/` directory. A coherent local
Task does not become a durable engine, and a compiled service does not need an
application-wide stage registry. Preserve the consumer's actual recovery claim
and use the smallest independently useful level.

### The problem this guide addresses

Consider a CLI whose internal phases were later extracted into packages and
reusable functions. The extraction can retain assumptions that make the new
library difficult to compose independently.

The likely cause is not simply that the library should have been written before the CLI. The deeper problem is that the extracted abstractions preserved the CLI's execution sequence:

The command parses input, resolves configuration, acquires resources, collects
and verifies observations, detects results, exports them and uploads the output.

Those are phases in one application workflow. They are not automatically the right ownership boundaries for a reusable library.

A design organized around phases tends to grow generic concepts such as `Runtime`, `Context`, `Stage`, `Handler`, `Executor`, and `run...()`. These abstractions can look reusable while quietly coupling every capability to the same control flow, shared state, lifecycle, and terminology.

Begin with the use case and its request, result, failure and event contracts.
Identify independently useful capabilities, then define their data and resource
contracts. Compose them in the application and expose that composition through
the CLI adapter.

This follows the information-hiding principle: modules should be organized around design decisions and knowledge that are likely to change, not around a flowchart of the current execution sequence.[source: parnas](sources.md#parnas)

### The decision

The architecture should treat the CLI as one application interface over a library ecosystem.

The CLI owns:

- token grammar, commands, aliases, completion, help, and manuals;
- configuration source selection and precedence;
- logging configuration and terminal diagnostics;
- process signals, standard streams, prompts, and exit status;
- application-level dependency selection;
- human and machine rendering.

The libraries own:

- domain values and invariants;
- named use cases;
- independently useful capabilities;
- data transforms and batch kernels;
- resource-producing factories and disposable handles;
- checkpoint and recovery contracts where they are genuinely part of the capability;
- structured results, failures, and domain events.

The CLI may still be implemented first as a user-facing vertical slice. The reusable boundary should be designed from the desired programmatic call site rather than extracted from the command handler after the fact.

### The acceptance standard

A refactored library is not successful merely because code moved into packages. It should satisfy all of the following:

1. A consumer can use one capability without constructing the entire application.
2. A consumer can combine capabilities through explicit values and documented protocols.
3. Importing one adapter does not import or initialize unrelated adapters.
4. Importing a module performs no surprising work.
5. The public API uses the correct shape for its data: value, array, iterable, async iterable, stream, or disposable resource.
6. Concurrency, buffering, and memory growth are bounded.
7. Resources have visible ownership and deterministic cleanup.
8. Configuration and observability ecosystems retain their useful semantics.
9. Restart, checkpoint, resume, and durable execution are named separately and tested according to the claim made.
10. Performance is evaluated against representative workloads, not inferred from aesthetics.

## A better mental model for libraries

### A library is a programming model, not a folder

Moving code from `cli/` to `packages/core/` does not make it a library. A library provides a coherent way to express and perform work in a domain.

A strong API describes the problem:

```ts
import { analyzeDomains } from "@example/analysis";

const result = await analyzeDomains(
  {
    domains: ["example.com"],
  },
  {
    collector,
    detector,
    factRepository,
  },
);
```

A framework-shaped API describes the implementation machinery. This is a
counterexample when the product is domain analysis and the framework has no
independent consumer:

```ts example=counterexample
import { createRuntime, runStages } from "@example/runtime";

const runtime = await createRuntime(options);
const result = await runStages(runtime, stages);
```

The second form can be appropriate when the execution framework itself is the product. It is a poor default when the real product is domain analysis and the framework merely reflects how one CLI currently performs it.

The practical test is clarity at the point of use. Swift's API design guidelines make this the primary goal and recommend evaluating APIs by reading actual use cases, not declarations alone.[source: swift-api](sources.md#swift-api)

### Use-case first is safer than either extreme

There are three common development orders.

| Approach | Strength | Failure mode |
|---|---|---|
| CLI first, extract later | Real user feedback quickly | Extracts process and terminal assumptions |
| Pure library first | Protects core from application concerns | Speculative abstraction without real consumers |
| Use-case first, library-shaped implementation | Real workflow plus a deliberate programmatic contract | Requires discipline at the composition boundary |

The recommended sequence is:

1. Choose one concrete operation.
2. Write the programmatic call site you wish existed.
3. Define request, result, failure, event, cancellation, and ownership contracts.
4. Implement the operation behind those contracts.
5. Make the CLI translate human and process input into that operation.
6. Add a second consumer before generalizing further.

The second consumer might be a test fixture, API endpoint, worker, scheduled job, desktop app, or another command. It exposes which concerns are truly domain-level and which are still residue from the first application.

### Library depth matters more than exported surface area

A good library often has a small surface backed by substantial implementation depth.

```ts
const analysis = createDomainAnalysis({
  collect,
  detect,
  resolveFacts,
  persist,
});

const result = await analysis.run(request, { signal });
```

That operation may internally perform:

- bounded concurrency;
- browser leasing;
- observation normalization;
- batch formation;
- detector indexing;
- evidence verification;
- fact aggregation;
- checkpoint commits;
- artifact persistence;
- diagnostic emission;
- cancellation and cleanup.

The caller should not need to reconstruct that sequence for the common case. Advanced consumers should still be able to import lower-level capabilities where there is a genuine use case.

This leads to a layered API:

```text
convenience use cases
  analyzeDomains()
  analyzeArchive()
  verifyObservations()

independently useful capabilities
  collectDomains()
  evaluateObservationBatches()
  resolveFactCandidates()
  writeAnalysisArtifacts()

internal mechanisms
  queue implementation
  batch buffers
  detector indexes
  browser lease scheduler
```

