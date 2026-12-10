# Format expressions and signatures

Formatting scope, calls, objects, arrays, function signatures, imports and type expressions.

Read the [guide index](../code-formatting-guide.md) to select adjacent decisions. The
[shared quality contract](../software-quality.md) owns common engineering obligations.
Use the target project's current instructions and selected tools.


> **Current cross-project rule:** read the applicable [engineering-standards](../engineering-standards.md) sections first; inspect headings to select them rather than reading unrelated chapters. This guide remains the detailed formatting reference. The current standard also requires functional and mechanical-only changes to stay separate.


## Applying the examples

Judge a convention by the reader contract it protects. Namespace-oriented
runtime operations do not require namespace imports for test runners, assertions,
schemas, or types. Keep protocol-required spellings exact. Preserve local
formatting and visible test scenarios; do not create public API documentation or
schemas for trivial private fixtures just to reproduce an example's shape.

## Purpose

This guide defines how code should be formatted so it remains compact, readable, easy to scan, and consistent across `utils/`, `packages/`, and `clis/`.

The objective is not to minimize the number of lines at any cost. The objective is to avoid unnecessary vertical expansion while preserving structure, clarity, and maintainability.

## Core principle

> Keep calls compact by default. Keep extra-short objects and arrays inline. Expand declarations and arguments only when the added vertical structure communicates something useful.

Formatting should make the code's shape obvious without forcing every value, argument, property, import, or condition onto its own line.


## Scope formatting to the change

Do not mix repository-wide mechanical cleanup with a functional change.
Formatting, import sorting, whitespace normalization, line-ending changes, and
generated-file refreshes can hide the behavior being reviewed.

For ordinary implementation work:

1. Format directly changed code with the repository formatter.
2. Inspect the diff.
3. Revert unrelated mechanical changes.
4. Keep a repository-wide formatting pass as a separate change unless the user
   explicitly requested it.

A formatter is a consistency tool, not authority to rewrite unrelated files.

## Function calls

Function calls should generally remain compact when the arguments are easy to scan.

Prefer:

```ts
await capturePage({ route, browserContext, archiveWriter, signal });
```

Avoid unnecessary expansion:

```ts example=counterexample
await capturePage({
  route,
  browserContext,
  archiveWriter,
  signal,
});
```

This remains true when a function receives an object argument. A short object does not need to become a tall call site.

### Expand calls when structure matters

Expand a call when it contains nested configuration, comments, long expressions, or meaningful conceptual groups.

```ts
await capturePage({
  route,
  browser: { context, page, processLease },
  archive: { writer, artifactDirectory },
  analysis: { extractors, threadPool },
  signal,
});
```

The expanded form is useful here because it reveals the browser, archive, and analysis subsystems.

### Avoid one-line calls that become difficult to parse

Do not force a call onto one line when it becomes dense or obscures important structure.

Avoid:

```ts example=counterexample
await capturePage({ route, browser: { context, page, processLease }, archive: { writer, artifactDirectory }, analysis: { extractors, threadPool }, signal });
```

Compact formatting must remain readable.

## Object literals

Object declarations may be expanded more freely than function calls because they often communicate configuration, state, or a public contract.

```ts
const captureOptions = {
  screenshots: true,
  lighthouse: true,
  captureAssets: true,
  observeServiceWorkers: true,
};
```

This is appropriate even when the object could technically fit on one line. The vertical form makes the configuration easier to review and compare.

### Keep extra-short objects flat

Use one line when the object is small and immediately understandable.

```ts
const retryOptions = { attempts: 3, delayMs: 500 };
const coordinates = { x: 12, y: 24 };
const routeLimit = { soft: 100, hard: 500 };
```

Avoid expanding tiny objects without a readability benefit:

```ts example=counterexample
const coordinates = {
  x: 12,
  y: 24,
};
```

### Expand objects when they communicate structure

Use multiple lines when:

- properties form a meaningful configuration block
- values are nested or complex
- properties require comments or TSDoc
- vertical alignment makes comparisons easier
- the object defines a public contract or persisted record
- the inline form would become visually dense

```ts
// Each limit belongs to the browser pool, not to the whole application.
const options = {
  /** Number of browser processes the pool may keep alive. */
  processCount: 4,
  /** Maximum simultaneous contexts owned by each process. */
  contextsPerProcess: 8,
  /** Maximum simultaneous tabs owned by each context. */
  tabsPerContext: 2,
  /** Completed captures per process before it is replaced. */
  restartAfterCaptures: 500,
  /** Milliseconds allowed for graceful shutdown before forced termination. */
  shutdownTimeoutMs: 15_000,
};
```

## Arrays and tuples

Keep short arrays and tuples flat.

```ts
const supportedProtocols = ['http:', 'https:'];
const statuses = ['pending', 'active', 'completed'] as const;
const coordinates = [12, 24] as const;
```

Expand arrays when entries are long, structured, commented, or easier to compare vertically.

```ts
const captureStages = [
  browser.prepare,
  page.observe,
  network.capture,
  lighthouse.report,
  archive.finalize,
];
```

Object arrays should normally use one object per visual block:

```ts
const queuePolicies = [
  { name: 'browser-capture', concurrency: 16, retryLimit: 2 },
  { name: 'lighthouse', concurrency: 4, retryLimit: 1 },
  { name: 'analysis', concurrency: 32, retryLimit: 3 },
];
```

Expand individual entries only when their internal structure benefits from it.

```ts
const queuePolicies = [
  {
    name: 'browser-capture',
    concurrency: 16,
    retryLimit: 2,
    leaseTimeoutMs: 120_000,
  },
  {
    name: 'lighthouse',
    concurrency: 4,
    retryLimit: 1,
    leaseTimeoutMs: 180_000,
  },
];
```

## Function signatures

Keep short function signatures on one line. These declaration examples omit
the bodies but retain each operation's contract. The first three belong to a
browser pool module; the capture examples belong to a capture module.

```ts
/** Create a browser pool that the caller must dispose after its final capture. */
export declare function create(options: OptionsType): Pool;
```

Avoid expanding a signature solely because it contains a typed parameter:

```ts example=counterexample
/** Create a browser pool that the caller must dispose after its final capture. */
export declare function create(
  options: OptionsType,
): Pool;
```

Expand signatures when multiple parameters, generics, or long types make the one-line form difficult to scan.

```ts
/** Create a pool using borrowed services; disposing it closes only its processes. */
export declare function create(
  options: OptionsType,
  resources: PoolResources,
): Pool;
```

Prefer object parameters over long positional parameter lists when the values form a coherent contract.

```ts
/** Capture one page and return its terminal result after owned resources close. */
export declare function capture(options: OptionsType): Promise<ResultType>;
```

Avoid:

```ts example=counterexample
/** Capture one page; this positional contract is difficult for callers to scan. */
export declare function capture(
  route: RouteType,
  browserContext: BrowserContext,
  archiveWriter: ArchiveWriter,
  lighthouse: LighthouseRunner,
  signal: AbortSignal,
): Promise<ResultType>;
```

## Imports

Keep imports on one line when they remain readable.

```ts
import { afterEach, beforeEach, describe, it } from 'node:test';
```

Expand long imports when the line becomes difficult to scan or exceeds the repository formatter's limit.

```ts
import {
  BrowserCaptureFailure,
  BrowserCaptureOptions,
  BrowserCaptureResult,
  BrowserCaptureSuccess,
} from '#/browser/capture/types.ts';
```

Do not use multiline imports for very short import lists without a formatting or readability reason.

## Generics and type expressions

Keep short generics and type expressions inline.

```ts
/** Capture events limited to the supported lifecycle transitions. */
type EventType = CaptureEvent<'started' | 'completed' | 'failed'>;
/** Validated routes indexed by their current capture status. */
type RoutesByStatus = ReadonlyMap<RouteStatus, readonly RouteType[]>;
```

Expand only when nested type structure becomes difficult to understand.

```ts
/** Queue record carrying capture input, delivery metadata and terminal failure. */
type RecordType = QueueRecord<
  CaptureInputType,
  DeliveryMetadataType,
  CaptureFailureType
>;
```

Prefer named intermediate types when deeply nested generics remain hard to read after formatting.

```ts
/** Queue record carrying capture input, delivery metadata and terminal failure. */
type RecordType = QueueRecord<InputType, MetadataType, FailureType>;
```

If that is still too dense, introduce a domain type rather than repeatedly expanding the same nested generic expression.

