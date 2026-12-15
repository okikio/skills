# Names for values and behavioral contracts

Types, booleans, collections, results, processes, contexts and useful terminology comments.

Read the [guide index](../naming-and-folder-structure-guide.md) to select adjacent decisions. The
[shared quality contract](../software-quality.md) owns common engineering obligations.
Use the target project's current instructions and selected tools.

Read the [current naming contract](names.md) before applying these examples.
Use [engineering contracts](../engineering/contracts.md) for schema and field ownership.

## Types, classes, schemas, and domain abstractions

Use `PascalCase` for:

- type aliases
- interfaces
- classes
- schemas
- domain abstractions
- discriminated-union members

The capture package owns this validated option. The schema owns the field
meaning, and the inferred type follows the same contract.

```ts
/** Limit the routes admitted by one capture invocation. */
const OptionsSchema = z.strictObject({
  /** Maximum routes to capture; excess routes remain unprocessed. */
  routeLimit: z.int().positive(),
});

/** Capture options after the positive route limit has been validated. */
type OptionsType = z.output<typeof OptionsSchema>;
```

Use a consistent suffix when it conveys the symbol's role:

| Suffix | Meaning |
| --- | --- |
| `Options` | Caller-controlled configuration |
| `Dependencies` | Required collaborating services or resources |
| `Input` | Operation or workflow input |
| `State` | Mutable or persisted lifecycle state |
| `Record` | Stored, serialized, or transport-oriented data |
| `Result` | Completed operation result, usually success or failure |
| `Success` | Successful result variant |
| `Failure` | Failed result variant |
| `Problem` | Structured issue that may not represent an execution failure |
| `Schema` | Runtime validation schema |
| `Definition` | Declarative description interpreted elsewhere |
| `Resource` | Acquired capability with ownership or disposal semantics |
| `Policy` | Rules that constrain or select behaviour |

Do not add suffixes that repeat information already supplied by the containing namespace or folder.

## Boolean names

Boolean values should read as factual questions or state assertions.

Prefer:

```ts
const isCaptureComplete = true;
const hasArchiveWriter = archiveWriter !== undefined;
const shouldRestart = captureCount >= restartAfterCaptures;
const canAcquireLease = activeLeaseCount < leaseLimit;
```

Avoid ambiguous booleans:

```ts example=counterexample
const capture = true;
const archive = false;
const restart = true;
const valid = false;
```

Use the prefixes `is`, `has`, `should`, `can`, `was`, or `did` when they clarify the meaning. Do not apply them mechanically when the property already reads naturally.

```ts
const enabled = true;
const required = false;
```

## Collections and indexed values

Pluralize collections and identify keyed structures explicitly when the key matters.

```ts
const routes: readonly Route[] = [];
const routesByDomain = new Map<DomainName, readonly Route[]>();
const definitionsById = new Map<TechnologyId, TechnologyDefinition>();
const failuresByStage = new Map<CaptureStage, readonly CaptureFailure[]>();
```

Avoid names that hide the collection shape:

```ts example=counterexample
const routeData = new Map();
const items = [];
const map = new Map();
```

Use `By<Key>` for lookup structures when it improves comprehension.

## Results, successes, problems, and failures

Use `result` for the complete returned value of an operation.

```ts
const captureResult = await capturePage({ route, browserContext, archiveWriter, signal });
```

Use `success` and `failure` for mutually exclusive operation result variants.

```ts
/** The terminal capture outcome; failure retains the stage that could not finish. */
type ResultType = SuccessType | FailureType;
```

Keep `problems` distinct from `failures`:

- A **problem** describes invalid input, incomplete evidence, an unsupported condition, or another issue that can be reported without an execution failure.
- A **failure** means the operation could not complete as intended.

These records can cross a package or persistence interface, so schemas own
their shapes. The referenced route, stage and reason schemas are existing
domain contracts.

```ts
/** Separate accepted routes from input problems that callers can correct. */
const ValidationSchema = z.strictObject({
  /** Routes that passed validation and may be admitted for capture. */
  acceptedRoutes: z.array(RouteSchema),
  /** Rejected inputs and their reasons; these are not execution failures. */
  problems: z.array(ProblemSchema),
});

/** Record where capture stopped and why it could not complete. */
const FailureSchema = z.strictObject({
  /** Last active stage when the operation failed. */
  stage: StageSchema,
  /** Stable failure category used by retry and reporting policy. */
  reason: ReasonSchema,
});
```

Avoid collapsing every non-success state into `error`, `issue`, or `outcome`.

## Processes, threads, tasks, and consumers

Do not use `worker` as the primary type name when a more precise runtime resource is known.

Prefer:

```text
BrowserProcess
AnalysisThread
CaptureTask
RouteConsumer
LighthouseProcess
BrowserTab
BrowserContext
```

Avoid:

```text
BrowserWorker
AnalysisWorker
CaptureWorker
GenericWorker
```

A descriptive phrase may still use “worker” informally, but public APIs, folders, types, metrics, and lifecycle code should identify the actual resource.

Use `Pool` only for a component that owns or coordinates multiple reusable resources of the same kind.

```text
BrowserProcessPool
AnalysisThreadPool
```

Do not call a single process, queue, scheduler, or registry a pool.

## Context names

Use `ctx` only for a well-defined execution context whose type makes its contents and lifecycle clear.

```ts
/** Capture one route while borrowing the caller's browser and archive writer. */
export async function capture(route: RouteType, ctx: CaptureContext): Promise<ResultType> {
  return await ctx.writer.capture({ route, browser: ctx.browser, signal: ctx.signal });
}
```

For ordinary objects or dependencies, use a concrete name instead of `ctx`.

```ts
const capabilities = { pool, writer, lighthouse };
```

Avoid abstract names such as `OwnedContext` when the actual concept is an execution context, resource scope, browser session, or workflow context.

## Comments and TSDoc establish terminology

Use names to identify the concept, then use comments and TSDoc to teach the reader what that concept means in the project. Documentation should add the domain meaning, lifecycle, ownership, constraints, or reason that the name alone cannot carry.

Use TSDoc for public symbols and reusable internal contracts:

```ts
/**
 * Resources available to one route capture.
 *
 * The browser context belongs to the surrounding domain capture and must not be
 * disposed by the route operation. The signal ends only this route capture.
 */
export interface CaptureContext {
  /** Borrowed browser context; the enclosing domain capture closes it. */
  readonly browser: BrowserContext;
  /** Borrowed archive writer; completing this route must not close it. */
  readonly writer: ArchiveWriter;
  /** Cancels this route without ending other captures in the browser context. */
  readonly signal: AbortSignal;
}
```

Use focused comments for local invariants and non-obvious terminology:

```ts
// A settled route has produced a terminal capture record, even when archival upload is still pending.
const settledRoutes = routes.filter((route) => route.captureState.isTerminal);
```

Document shortened names when the surrounding context makes them valid but the underlying concept is specific. For example, document what `ctx`, `scope`, `lease`, `record`, or `settled` means in that module rather than assuming every reader shares the author's mental model.

Do not use documentation to rescue a fundamentally vague name. Rename the symbol first, then document the remaining domain-specific meaning.

