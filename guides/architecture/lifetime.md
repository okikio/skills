# Ecosystem integration and resource lifetime

Selected ecosystem owners, scoped resources, partial construction, ownership transfer and cancellation.

Read the [guide index](../library-first-architecture-guidebook.md) to select adjacent decisions. The
[shared quality contract](../software-quality.md) owns common engineering obligations.
Use the target project's current instructions and selected tools.

Read the [programming model and acceptance criteria](model.md) first. Adapt the
examples to the actual consumer, dependency graph and resource owners.

## Ecosystem composition

### LogTape: diagnostics without library-owned configuration

A reusable library may obtain category loggers and emit structured records:

```ts
import { getLogger, lazy } from "@logtape/logtape";

const logger = getLogger(["example", "analysis", "detector"]);

logger.debug("processed observation batch", {
  batchSize: batch.length,
  durationMs,
  expensiveDetails: lazy(() => summarizeBatch(batch)),
});
```

The application owns:

- sinks;
- levels and category routing;
- formatting;
- redaction;
- adapters to other logging systems;
- shutdown and disposal.

LogTape supports lazy values to avoid expensive diagnostic computations when records are filtered out.[source: logtape-lazy](sources.md#logtape-lazy) Its configuration can dispose sinks and filters that implement disposal protocols during a reset or explicit application shutdown.[source: logtape-config](sources.md#logtape-config)

Do not use LogTape as the storage owner for durable artifacts or result records. Keep stable results and operational diagnostics separate.

For streaming machine output, validate each typed result batch, apply its
explicit exposure policy, encode JSONL and await the stdout writer's
backpressure. Send operational progress through LogTape categories to the
selected diagnostic sinks, such as stderr, a file or telemetry. A diagnostic
sink's acceptance does not establish that the result reached its consumer.

### c12 and defu: discovery is not domain merge semantics

c12 owns configuration discovery, formats, environment branches, `extends` layers, dynamic factories, and loader concerns. It uses defu by default and allows a custom options merger.[source: c12](sources.md#c12)

Defu recursively applies defaults, gives leftmost arguments priority, concatenates arrays by default, skips nullish values, and supports custom merger construction.[source: defu](sources.md#defu)

Those defaults are useful mechanics, not necessarily the application's public configuration semantics.

Keep the loader merger and application resolver as distinct owners:

| Owner | Contract |
| --- | --- |
| c12-aware loader merger | Preserve c12 layer and extension mechanics |
| Application resolver | Define source precedence, arrays, unions, resets, append/prepend/replace operations, defaults and provenance |

Do not expose `defu(cli, env, file)` as the specification for configuration behavior unless array concatenation, null handling, and recursive defaults are exactly the intended contract.

Resolve configuration once per invocation:

```ts
const loaded = await loadConfig({ cwd, configFile, envName });
const resolved = resolveApplicationConfig({
  cliPatch,
  environmentPatch,
  loadedConfig: loaded.config,
  layers: loaded.layers,
});

const request = RuntimeConfigSchema.parse(resolved.value);
```

The handler receives the validated request and, where needed, a redacted provenance view. It does not load configuration again.

### unstorage: common API, unequal guarantees

Unstorage provides an asynchronous key-value API, multiple drivers, mounting, snapshots, binary values, metadata, and watching around a small tree-shakable core.[source: unstorage](sources.md#unstorage)

It is useful for:

- local caches;
- lightweight checkpoints;
- test stores;
- driver-selectable state;
- simple manifests;
- mounted namespaces.

The common API does not make all drivers equivalent.

For every use, state the required guarantees:

```ts
/** Guarantees an application must verify before choosing a checkpoint driver. */
export interface StoreRequirements {
  /** Completed writes survive process restart when true. */
  readonly durable: boolean;
  /** Conditional writes can reject a stale checkpoint generation. */
  readonly compareAndSet: boolean;
  /** All writes in one checkpoint commit become visible together. */
  readonly atomicBatch: boolean;
  /** The driver can exclude stale owners through the application's lease protocol. */
  readonly leases: boolean;
  /** Largest expected encoded checkpoint, in bytes. */
  readonly expectedMaxBytes: number;
}
```

An in-memory driver is not durable because it implements the same methods as Redis or a database-backed driver. A key-value write is not an atomic checkpoint commit unless the driver and protocol prove it.

### Hookable: extension points only when extension is a product requirement

Hookable provides typed awaitable hooks, and `HookableCore` offers a smaller footprint when only basic registration and invocation are needed.[source: hookable](sources.md#hookable)

Hooks are useful for third-party or independently deployed extensions. They are not a replacement for ordinary function composition inside one codebase.

Every public hook requires a contract for:

- ordering;
- serial versus parallel invocation;
- error handling;
- cancellation;
- reentrancy;
- mutation rights;
- cleanup and unregistration;
- compatibility across versions.

Do not add hooks merely to avoid making an architectural decision.

### Optique: command grammar as a composable value

Optique models parsers as composable values and derives parsing, types, help, completion, and man pages from the same structure.[source: optique](sources.md#optique)

Use it at the CLI boundary for:

- command grammar;
- structurally exclusive modes;
- aliases and public spelling;
- generated help and completion;
- sparse CLI source values;
- prompt and source adapters where appropriate.

Do not let parser defaults prematurely materialize values that should participate in configuration precedence. Do not pass parser-specific deferred wrappers into domain libraries when the final domain value can be resolved at the composition root.

### Ecosystem selection rule

Use ecosystem packages when they preserve a useful contract and reduce duplicated infrastructure. Select each package for a capability the application needs.

For each package, record:

- the capability it owns;
- the semantics it adds;
- the runtime and bundle cost;
- optional dependencies and entry points;
- lifecycle and disposal requirements;
- failure behavior;
- how it is tested in the installed artifact;
- the simpler alternative that was rejected.

## Explicit resource management

### Resources are values with lifetimes

Browsers, pages, database transactions, file handles, stream readers, worker leases, locks, temporary directories, watchers, and logging sinks are not ordinary values. They must be released.

The API should answer:

1. Who acquires the resource?
2. Who owns it?
3. Is it borrowed or transferred?
4. When is it released?
5. Is cleanup synchronous or asynchronous?
6. What happens after partial initialization failure?
7. What happens during cancellation?
8. What happens when cleanup fails?

### Prefer disposable handles

ECMAScript explicit resource management defines `Disposable`, `AsyncDisposable`, `DisposableStack`, `AsyncDisposableStack`, `using`, and `await using`.[source: erm-spec](sources.md#erm-spec) TypeScript supports the syntax and types, and `await using` awaits cleanup as control leaves the scope.[source: typescript-erm](sources.md#typescript-erm)

```ts
/** Exclusive browser use until asynchronous disposal returns it to the pool. */
export interface BrowserLease extends AsyncDisposable {
  /** Borrowed browser; callers must not close it independently of the lease. */
  readonly browser: Browser;
  /** Lease identity used to reject release requests from an earlier owner. */
  readonly leaseId: string;
}

await using lease = await browserPool.acquire({ signal });
const result = await inspectTargets(targets, lease.browser, { signal });
```

The scope makes ownership visible.

### Use disposal stacks for partial construction

Factories often acquire several resources before they can return a usable
handle. In this illustrative session factory, `createSession` accepts the
resources only when it returns successfully. A failed constructor leaves their
cleanup with the caller.

```ts
/**
 * Acquire one analysis session and transfer its resources only to a returned handle.
 * Acquisition and handle-construction failures release every acquired resource.
 */
export async function create(
  dependencies: AnalysisDependencies,
): Promise<AnalysisRun> {
  await using pending = new AsyncDisposableStack();

  const workspace = pending.use(await createTemporaryWorkspace());
  const browserLease = pending.use(
    await dependencies.browserPool.acquire(),
  );
  const transaction = pending.use(
    await dependencies.repository.beginTransaction(),
  );

  const resources = pending.move();
  try {
    return createSession({ workspace, browserLease, transaction, resources });
  } catch (error) {
    try {
      await resources.disposeAsync();
    } catch (cleanup) {
      // Preserve the construction failure when cleanup also fails.
      throw new SuppressedError(cleanup, error, "Session construction and cleanup failed");
    }
    throw error;
  }
}
```

`move()` empties the pending stack before the handle constructor runs. The
explicit failure path disposes that moved stack if construction fails. Earlier
acquisition failures leave cleanup with `pending`. Both paths dispose resources
in reverse order; the returned handle owns them only after successful creation.

### Keep lifetimes narrow and distinct

Do not place all resources in one `Runtime` merely because they are disposable.

```text
application lifetime
  database pool
  browser pool
  object store client
  LogTape configuration

analysis-run lifetime
  run row or workflow handle
  temporary workspace
  checkpoint session
  leased workers

single-target lifetime
  browser context
  page
  response readers
  target-local buffers
```

Different lifetimes deserve different owners.

### Make ownership transfer explicit

This is ambiguous:

```ts example=counterexample
export declare function create(
  destination: WritableStream<Uint8Array>,
): ArchiveWriter;
```

Does disposal close or abort the destination?

Prefer an explicit policy:

```ts
/** Whether the returned writer owns destination completion and failure cleanup. */
export type OwnershipType = "borrow" | "transfer";

/**
 * Create an archive writer with an explicit destination owner.
 * Borrowing releases the writer lock without closing or aborting the destination.
 * Transfer closes it on success and aborts it on failure or cancellation.
 */
export declare function create(
  destination: WritableStream<Uint8Array>,
  options: Readonly<{
    /** Required ownership policy; there is no implicit transfer. */
    ownership: OwnershipType;
  }>,
): ArchiveWriter;
```

Document early termination, successful completion, failure, and cancellation separately.

### Cancellation and disposal are complementary

`AbortSignal` requests that active work stop. Disposal invokes owned resources'
cleanup and awaits it when asynchronous. A failed disposer can leave resources
unreleased; preserve that failure with the operation's result.

```ts
await using session = await browserPool.acquire({ signal });
return await inspectTargets(targets, session.browser, { signal });
```

On cancellation:

1. the signal reaches active operations;
2. producers stop admitting work;
3. queues reject or drain according to policy;
4. iterators stop producing values;
5. the scope exits;
6. disposers run and are awaited;
7. the operation settles with a stable cancellation outcome.

Verify target runtime support. MDN currently marks some disposal-stack APIs as unavailable in some widely used browsers, so cross-runtime libraries may need explicit fallbacks.[source: mdn-erm](sources.md#mdn-erm)

