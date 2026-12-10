# Composition and selective adoption

Composition at each scale, ecosystem semantics, explicit exports and tree-shaking verification.

Read the [guide index](../library-first-architecture-guidebook.md) to select adjacent decisions. The
[shared quality contract](../software-quality.md) owns common engineering obligations.
Use the target project's current instructions and selected tools.

Read the [programming model and acceptance criteria](model.md) first. Adapt the
examples to the actual consumer, dependency graph and resource owners.

## Composability at every scale

### Composability is broader than function pipelines

Connecting functions through values is important, but insufficient. Libraries such as LogTape, c12, defu, Hookable, unstorage, and Optique demonstrate composition across an ecosystem.

A complete model includes at least seven scales.

#### Value composition

Functions accept and return ordinary values:

```ts
const compiled = compileDetectionRules(definitions);
const candidates = evaluateBatch(batch, compiled);
const facts = resolveFactCandidates(candidates, policy);
```

#### Data-flow composition

Operations connect through arrays, iterables, async iterables, streams, or explicit batches:

```ts
const observations = collectTargets(targets, collector, { signal });
const detections = detectObservationBatches(observations, index, { signal });
await persistDetectionBatches(detections, repository, { signal });
```

#### Capability composition

Use cases depend on focused capabilities rather than one universal runtime:

```ts
/** Capabilities borrowed by analysis; the application owns their resources. */
export interface AnalysisCapabilities {
  /** Produce accepted observations with bounded buffering and cancellation. */
  readonly collect: CollectTargets;
  /** Derive detection batches without taking ownership of the source collector. */
  readonly detect: DetectObservationBatches;
  /** Persist accepted results and report completion only after the required commit. */
  readonly persist: PersistAnalysisBatches;
}
```

#### Policy composition

The application supplies explicit policies without replacing the entire operation:

```ts
const resolver = createFactResolver({
  confidence: confidencePolicy,
  contradictions: contradictionPolicy,
  freshness: freshnessPolicy,
});
```

#### Ecosystem composition

A library participates in a broader contract without owning the whole system. Examples include:

- a library records structured LogTape events but does not configure application sinks;
- c12 owns config discovery and layer evaluation while an application merger owns domain-specific precedence;
- unstorage supplies a common storage API while drivers preserve different durability guarantees;
- Optique owns command grammar and generated surfaces while handlers remain portable.

#### Lifecycle composition

Resources can be acquired, borrowed, transferred, and disposed with explicit ownership.

#### Operational composition

A capability can participate in checkpoints, queues, workers, observability, and durable workflows without pretending that every in-process operation is durable.

### Do not confuse composability with genericity

This is composable because it exposes a domain sequence:

```ts
/** Detect batches lazily while borrowing the compiled index and source iterator. */
export declare function detect(
  source: AsyncIterable<ObservationBatch>,
  index: DetectionIndex,
  options?: DetectionOptions,
): AsyncIterable<DetectionBatch>;
```

This is generic, but may be less composable in practice:

```ts example=counterexample
export interface Stage<TContext extends RuntimeContext> {
  run(context: TContext): Promise<TContext>;
}
```

Every stage now depends on:

- the stage protocol;
- a shared context shape;
- sequencing rules;
- mutation conventions;
- lifecycle conventions;
- failure propagation;
- the framework's registration model.

The pieces are replaceable only inside the framework. They are not independently useful.

A useful test is:

> Can this capability be called, tested, replaced, or combined without first constructing the rest of the system?

### Preserve ecosystem semantics

A narrow interface can be too narrow.

This abstraction erases most of LogTape:

```ts example=counterexample
export interface Logger {
  log(message: string): void;
}
```

It discards structured records, category hierarchy, contextual properties, filters, redaction, lazy evaluation, sink routing, adapters, and lifecycle disposal.

When a dependency is strategically selected, use it directly at the boundary it genuinely owns:

```ts
import { getLogger } from "@logtape/logtape";

const logger = getLogger(["example", "analysis", "browser"]);
```

LogTape specifically supports library authors recording namespaced logs while the application retains control of sinks, levels, and filters.[source: logtape-library](sources.md#logtape-library) Its adapter model also exists so applications can route those records into established logging systems instead of forcing one isolated logger per library.[source: logtape-adapters](sources.md#logtape-adapters)

The principle is:

> Abstract to preserve the needed contract, not to maximize theoretical swappability.

### Prefer direct strategic dependencies and domain events together

Diagnostics and domain events serve different purposes. The event schema is
the serialized contract; `SummarySchema` is the analysis package's existing
summary owner.

```ts
/** Validate caller-visible events before encoding or accepting persisted history. */
export const EventSchema = z.discriminatedUnion("type", [
  z.strictObject({
    /** The analysis has admitted its first work. */
    type: z.literal("analysis.started"),
    /** Identity shared by events from this analysis invocation. */
    runId: z.string(),
  }),
  z.strictObject({
    /** One target has reached its terminal result. */
    type: z.literal("target.completed"),
    /** Target identity used by the request and its result records. */
    targetId: z.string(),
    /** Elapsed target processing time in milliseconds. */
    durationMs: z.number().nonnegative(),
  }),
  z.strictObject({
    /** Required outputs and their resume position are durably committed. */
    type: z.literal("checkpoint.committed"),
    /** Identity of the committed checkpoint, not an attempted write. */
    checkpointId: z.string(),
  }),
  z.strictObject({
    /** All admitted targets have reached terminal results. */
    type: z.literal("analysis.completed"),
    /** Aggregate results, including failures represented by the summary contract. */
    summary: SummarySchema,
  }),
]);

/** Caller-visible event after validation against the serialized contract. */
export type EventType = z.output<typeof EventSchema>;
```

Domain events are stable, caller-visible operational facts. They can be rendered, streamed, persisted, tested, or translated into LogTape records.

LogTape diagnostics are implementation and support information. They belong to category and sink policy selected by the application.

```text
domain events
  stable progress and outcome semantics

LogTape diagnostics
  implementation details, debugging, support, and telemetry
```

## Tree-shakability and selective adoption

### Tree-shaking begins in the architecture

Tree-shaking is not achieved by adding only:

```json
{
  "sideEffects": false
}
```

Bundlers remove code when they can statically prove that unused modules and exports have no required effects. Esbuild explicitly uses conservative side-effect analysis, which means surprising top-level work blocks elimination.[source: esbuild-tree](sources.md#esbuild-tree)

A tree-shakable architecture has these properties:

- ESM remains ESM through distribution;
- public exports are statically analyzable;
- importing modules does not initialize application state;
- optional adapters have separate entry points;
- registries do not eagerly import every implementation;
- the package metadata describes side effects truthfully;
- the build preserves useful module boundaries;
- convenience facades do not become mandatory dependency hubs.

### Use explicit subpath exports

Node's package `exports` field allows package authors to expose supported subpaths while encapsulating internal implementation files.[source: node-exports](sources.md#node-exports)

```json
{
  "name": "@example/analysis",
  "type": "module",
  "exports": {
    ".": "./dist/index.js",
    "./browser.js": "./dist/browser.js",
    "./warc.js": "./dist/warc.js",
    "./checkpoints.js": "./dist/checkpoints.js",
    "./testing.js": "./dist/testing.js"
  },
  "sideEffects": false
}
```

A consumer that analyzes WARC files should not import Playwright, browser pools, or Chromium-related code merely because they share a package.

```ts
import { analyzeArchive } from "@example/analysis/warc.js";
```

### Separate integrations physically

LogTape and Optique both demonstrate ecosystem composition through optional packages. Optique describes a dependency-free core and opt-in packages for runtime execution, configuration, environment variables, prompts, LogTape, schemas, Temporal values, completion, and manual generation.[source: optique](sources.md#optique)

A similar package strategy can be used internally:

```text
@example/analysis
@example/analysis-browser
@example/analysis-warc
@example/analysis-commoncrawl
@example/analysis-clickhouse
@example/analysis-checkpoints
@example/analysis-temporal
```

Do not split packages merely to create a large monorepo. Split when a boundary has a distinct dependency graph, runtime target, release concern, or independently useful contract.

### Avoid eager registries

This registry defeats selective adoption:

```ts example=counterexample
import { browserCollector } from "./browser.ts";
import { warcCollector } from "./warc.ts";
import { commonCrawlCollector } from "./common-crawl.ts";

export const collectors = {
  browser: browserCollector,
  warc: warcCollector,
  commonCrawl: commonCrawlCollector,
};
```

Prefer caller-selected static imports:

```ts
import * as browser from "@example/analysis-browser";

await using collector = await browser.create();
```

When runtime selection is necessary, use explicit dynamic import boundaries:

```ts
/** Load only the selected adapter; importing this table acquires no resources. */
export const loaders = {
  /** Load browser integration after the caller selects browser collection. */
  browser: () => import("@example/analysis-browser"),
  /** Load archive integration without pulling in the browser adapter. */
  warc: () => import("@example/analysis-warc"),
} as const;
```

The runtime selection is now visible and the dependency cost is delayed intentionally.

### Validate tree-shaking as an artifact property

Add fixture applications that import one entry point at a time:

```text
fixtures/
  core-only/
  browser-only/
  warc-only/
  cli-help/
```

For each fixture, assert:

- output bundle size;
- imported package graph;
- absence of forbidden adapters;
- absence of import-time work;
- cold startup time where relevant.

Do not claim tree-shakability based only on source style.

