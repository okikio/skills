# `@okikio/observables` 1.4.0

Read [package evidence](packages.md) before choosing an artifact. For composition,
read [workflow ownership](workflows.md) when local observation meets Task or
durable work, and [utility selection](https://github.com/okikio/skills/blob/16eb1682f173b6d20372c62172146684357eda70/standard/skills/use-utils/references/projects.md)
when the selected project also uses Context or another utility package.
Examples below isolate one contract; application callbacks and DOM inputs must
come from the consuming application.

## Contents

- Status and runtime support
- Core Observable contract
- Creation and consumption
- Operator families
- Error model
- EventBus and EventDispatcher
- Backpressure and pull consumption
- Resource lifetime and cancellation
- Custom operators and interop
- Selection guide
- Failure signatures
- Verification
- Sources and freshness

## Status and runtime support

JSR reports `@okikio/observables` 1.4.0 as the latest release on 2026-07-17. It is a TC39-inspired, Web-Streams-backed Observable implementation for Deno, Node, Bun, browsers, and workers. It has no runtime dependencies according to the published package page.

Pin the version before using exact behavior:

```ts
import { Observable, filter, map, pipe } from "jsr:@okikio/observables@1.4.0";
```

The npm-compatible package is also documented as `@okikio/observables`. Verify which registry produced the installed lockfile.

## Core Observable contract

An `Observable<T>` is cold by default: the subscriber body runs independently for each subscription. The observer receives `next`, `error`, and `complete`; subscription teardown runs once on unsubscribe, completion, error, abort, or disposal according to the source contract.

```ts
// Each subscriber owns its timer; the returned teardown releases only that timer.
const ticks = new Observable<number>((observer) => {
  let value = 0;
  const id = setInterval(() => observer.next(value++), 1_000);
  return () => clearInterval(id);
});

using subscription = ticks.subscribe({
  next: (value) => consume(value),
  error: (error) => report(error),
  complete: () => finish(),
});
```

`observer.start(subscription)` runs before the subscriber body. If an attached signal is already aborted, `start()` still sees a closed subscription and the subscriber body is skipped.

Do not confuse cold Observables with an `EventBus`, which is hot and multicasts one event source.

## Creation and consumption

Confirmed creation/consumption surfaces:

- `new Observable(subscriber)` for an owned producer;
- `Observable.of(...values)` for fixed values;
- `Observable.from(...)` for supported promises, iterables, async iterables, array-like inputs, and objects implementing `Symbol.observable`;
- `subscribe(observer)`;
- `subscribe(next, error?, complete?)`;
- subscribe options with `AbortSignal` cancellation;
- `for await ... of observable`;
- `observable.pull(...)` for sequential async consumption;
- `using`/`Symbol.dispose` and async disposal.

Verify exact overloads from 1.4.0 types before wrapping third-party subscribables; `Observable.from()` is intentionally narrower than the interop helper.

## Operator families

Operators are tree-shakeable pipeline stages used through `pipe(source, ...operators)`, not prototype methods.

Published and documented families include:

| Concern | Confirmed operators/helpers |
|---|---|
| transform/filter | `map`, `filter`, `scan` |
| bounds/search | `take`, `drop`, `find`, `findIndex`, `first`, `elementAt` |
| flatten/concurrency | `mergeMap`, `concatMap`, `switchMap` |
| combination | `withLatestFrom`, `combineLatestWith`, `zipWith`, `raceWith` |
| identity/change | `changed`, `unique` |
| scheduling | `debounce`, `throttle` |
| errors | `catchErrors`, `ignoreErrors`, `mapErrors`, `tapError` |
| custom stages | `createOperator`, `createStatefulOperator` |
| native/foreign interop | `fromStreamPair`, `fromObservableOperator` |

`pipe()` in 1.4.0 supports up to 19 operators per call at the type level. Split longer chains into named, testable helpers.

Choose flattening semantics deliberately:

- `switchMap`: intended latest-inner selection; verify the cancellation limit below;
- `concatMap`: preserve order and run one inner operation after another;
- `mergeMap`: permit concurrency; define a bound and output ordering expectation.

The following helper owns one request per direct subscription. Unsubscribing
aborts that request. The parsed response remains `unknown` until the product's
response schema validates it. This is a single-request lifecycle example; the
application still owns input changes, request replacement and result display.

```ts
import { Observable } from "jsr:@okikio/observables@1.4.0";

/** Fetch one search response; unsubscribe aborts both the request and body read. */
function search(query: string): Observable<unknown> {
  return new Observable((observer) => {
    const controller = new AbortController();
    const url = `/search?q=${encodeURIComponent(query)}`;
    fetch(url, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) {
          await response.body?.cancel();
          throw new Error(`Search failed: ${response.status}`);
        }
        const body: unknown = await response.json();
        if (!controller.signal.aborted) {
          observer.next(body);
          observer.complete();
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted) observer.error(error);
      });
    return () => controller.abort();
  });
}
```

The consumer owns the returned Observable's subscription and its failure
policy. A direct callback subscription receives HTTP or JSON failures through
`error`; the helper does not substitute an empty result. A synchronous `map()`
returns its callback value, so mapping to `response.json()` would emit a Promise
instead of awaiting the parsed body.

The inspected source has a material `switchMap` limitation: replacing an inner
Observable can wait for its pending `pull()` read before disposal runs. In a
controlled probe, a second valid query suppressed the first result but did not
start or abort the old transport until the old response was released. Do not
present this operator as prompt request cancellation at this revision.

There are two separate composition hazards. Filtering out a short or cleared
query before replacement leaves the previous request selected. Also, `switchMap`
uses pass-through error mode: a callback subscriber can receive an
`ObservableError` through `next`, while default async iteration rethrows it.
Use the application's verified request owner for live search, and test cleared
input, replacement, failure channels and disposal before adopting a composed
pipeline. Operator names alone do not establish those behaviors.

## Error model

The package's operator system has four modes:

| Mode | Behavior/intent |
|---|---|
| `pass-through` | thrown transformation failures become `ObservableError` values for later recovery; documented default |
| `ignore` | skip the failure/value path |
| `throw` | intended terminal failure; see the observed cleanup limitation below |
| `manual` | custom operator owns error detection and delivery |

This differs materially from RxJS-style terminal error assumptions. Built-in 1.4.0 operators use pass-through behavior by default. A failed mapping can continue as an `ObservableError` value until `catchErrors`, `ignoreErrors`, `mapErrors`, or `tapError` handles it.

Do not silently choose `ignore` for data ingestion. Decide whether one bad record is rejected, emitted as a typed result, stops the stream, or enters a dead-letter path. Preserve correlation and redacted diagnostics.

At the inspected source revision, a stateful transformation failure in `throw`
mode produced an unhandled rejection during a Deno probe, even with a
try/catch around the consumer's async iteration. Do not recommend that mode as a verified
failure path for this revision. The examples below deliberately pass failures
as `ObservableError` values and make their consumer policy explicit.

This decoder produces an unknown JSON value or an `ObservableError`. A later
schema owns the product's shape; JSON syntax alone does not establish a record
or its fields. A malformed record is reported without hiding later records.

```ts
import {
  createOperator, isObservableError, type ObservableError,
} from "jsr:@okikio/observables@1.4.0";

/** Decode JSON syntax; pass parse failures as error values for explicit handling. */
const decode = createOperator<string | ObservableError, unknown>({
  name: "decode-json",
  errorMode: "pass-through",
  /** Emit the parsed value without asserting an unvalidated object shape. */
  transform(value, controller) {
    if (isObservableError(value)) throw value;
    controller.enqueue(JSON.parse(value));
  },
});
```

Callback consumers must distinguish error values before passing successful data
to their domain validator. This example reports rejected records and continues.
The caller owns the returned subscription and releases it when the consumer
closes. The callbacks own validation and diagnostics; they must handle their own
failures instead of throwing into the observer.

```ts
import { Observable, pipe, type Subscription } from "jsr:@okikio/observables@1.4.0";

/**
 * Observe decoded records while keeping rejected records out of the value handler.
 * @param source JSON text supplied by the application's producer.
 * @param accept Domain validation and processing for a parsed JSON value.
 * @param report Reporting for rejected records and terminal source failures.
 * @returns The caller-owned subscription; unsubscribe when the consumer closes.
 */
function observe(
  source: Observable<string>,
  accept: (value: unknown) => void,
  report: (failure: unknown) => void,
): Subscription {
  return pipe(source, decode).subscribe({
    next: (value) => {
      if (isObservableError(value)) report(value);
      else accept(value);
    },
    error: report,
  });
}
```

Default async iteration rethrows `ObservableError` values. A consumer that needs
to inspect and continue past them must select `pull({ throwError: false })` and
perform the same discrimination inside its loop. This controls error delivery;
it does not establish producer pacing or prompt cancellation of pending reads.

## EventBus and EventDispatcher

Use `EventBus<T>` for one hot typed channel:

```ts
import { EventBus } from "jsr:@okikio/observables@1.4.0";

/** Progress announced by the parser after it finishes each batch. */
interface Progress {
  /** Operation that produced this update; this example has only a parse stage. */
  stage: "parse";
  /** Count of records completed since this parse operation began. */
  completed: number;
}

using bus = new EventBus<Progress>();
using display = bus.events.subscribe((progress) => console.log(progress.completed));
bus.emit({ stage: "parse", completed: 10 });
```

Use `createEventDispatcher<EventMap>()` for distinct typed event names:

This in-process event map carries identifiers, not complete mutable records.
The scope owns the dispatcher and subscription. A real view would replace the
log call with its own invalidation operation.

```ts
/** Events shared by the authentication and list views in one process. */
interface Events {
  /** Announce which account completed sign-in; do not include its credentials. */
  signedIn: {
    /** Stable account identifier used to select the visible session. */
    userId: string;
  };
  /** Invalidate the named list after its update has been accepted. */
  listUpdated: {
    /** Stable list identifier; subscribers fetch the current list themselves. */
    listId: string;
  };
}

using events = createEventDispatcher<Events>();
using listener = events.on("listUpdated", ({ listId }) => console.log(listId));
events.emit("signedIn", { userId: "user_123" });
events.emit("listUpdated", { listId: "list_123" });
```

Published docs also describe waiting for events. Inspect exact `waitForEvent` signature in the pinned types before use.

An in-memory bus is not durable, replayable, cross-process, transactional, or guaranteed delivery. Do not use it as a Temporal/queue/outbox replacement. It is appropriate for process-local fan-out and UI coordination.

## Backpressure and pull consumption

The library uses Web Streams internally. `pull()` exposes an async generator so
the consumer can await each operation before requesting its next value. Its
`highWaterMark` configures the internal queue strategy; it is not a maximum queue
size and does not pause an Observable producer.

```ts
for await (
  const batch of source.pull({ strategy: { highWaterMark: 8 } })
) {
  await persist(batch);
}
```

In a probe with `highWaterMark: 8`, a synchronous source produced all 100 values
before the first value reached the consumer. DOM events, WebSockets and other
push sources can likewise continue producing. The producer must have a separate
demand or capacity protocol. Define its overflow policy: drop, latest, bounded
buffer, pause upstream, spill or fail.

Use callback subscription for low-cost push reactions and `pull()`/async
iteration for sequential async processing. Choose a producer contract that
actually observes demand when end-to-end backpressure is required.

## Resource lifetime and cancellation

Teardown may be a cleanup function, subscription `unsubscribe`, `Symbol.dispose`, or `Symbol.asyncDispose`. It must run exactly once.

Every source must handle:

- synchronous subscriber throw;
- observer cancellation before setup completes;
- abort during async work;
- completion/error race;
- inner `switchMap` cancellation;
- early `for await` break;
- disposal of EventBus/dispatcher;
- timers/listeners/socket/readable stream cleanup.

Prefer scoped `using` when target runtimes/toolchains support it. Otherwise use `try/finally` or explicit unsubscribe. Test teardown counts; do not infer cleanup from types.

## Custom operators and interop

`createStatefulOperator` creates per-subscription state:

```ts
import {
  createStatefulOperator, isObservableError, type ObservableError,
} from "jsr:@okikio/observables@1.4.0";

/**
 * Average the latest finite samples independently for each subscriber.
 * Size is a positive integer; reject an invalid window before creating state.
 * Invalid samples and overflowing window totals produce ObservableError values.
 */
function average(size: number) {
  if (!Number.isSafeInteger(size) || size < 1) {
    throw new RangeError("The average window must be a positive integer.");
  }
  return createStatefulOperator<number | ObservableError, number, number[]>({
    name: "moving-average",
    errorMode: "pass-through",
    createState: () => [],
    /** Retain at most size samples; incomplete windows average the samples seen. */
    transform(value, state, controller) {
      if (isObservableError(value)) throw value;
      if (!Number.isFinite(value)) throw new TypeError("A sample must be finite.");
      state.push(value);
      if (state.length > size) state.shift();
      const total = state.reduce((sum, item) => sum + item, 0);
      if (!Number.isFinite(total)) throw new RangeError("Window total overflowed.");
      controller.enqueue(total / state.length);
    },
  });
}
```

This simple summation can overflow even when every sample is finite. It reports
that window as an error value and keeps its finite samples until later input
displaces them. A non-finite sample is rejected before it changes the window.
The consumer must handle error values as above. Use an appropriate numerical
method and error budget when the product needs a wider range or tighter accuracy.

Use `fromStreamPair(() => new CompressionStream("gzip"))` to adapt readable/writable platform transforms.

Use `fromObservableOperator()` for RxJS operator functions. Standard RxJS operators need a `sourceAdapter`, commonly RxJS `from(source)`. Alias overlapping imports. The wrapper accepts a wider direct-subscribable result than `Observable.from()` and wraps synchronous subscription failures as `ObservableError` values.

Interop has cost and semantic risk. Verify cancellation, error, scheduling, hot/cold behavior, backpressure, and teardown across the handoff.

## Selection guide

| Need | Choose |
|---|---|
| one eventual value | Promise/Effect, not Observable |
| multiple push values with transformations | Observable pipeline |
| sequential async processing of received values | `pull()` / async iteration |
| process-local one-to-many channel | `EventBus` |
| typed named process-local events | EventDispatcher |
| durable/replayable cross-process event | queue/workflow/event log, not this package |
| existing Web TransformStream | `fromStreamPair` |
| isolated reuse of an RxJS operator | `fromObservableOperator` |

## Failure signatures

| Signature | Likely defect | Correction |
|---|---|---|
| interval/listener survives unsubscribe | source omitted teardown | return cleanup and assert once |
| old search response wins or replacement waits | request ownership or cancellation differs from intent | verified replacement owner, abort propagation and stale-result tests |
| memory grows under ingestion | push source outruns consumer | bounded producer protocol and pause/drop/spill policy |
| error appears as ordinary value | pass-through mode not handled | discriminate errors or use a verified recovery operator |
| two subscribers duplicate request | cold source assumed hot | share through deliberate bus/cache owner |
| EventBus loses restart events | in-memory bus used durably | durable workflow/queue/outbox |
| RxJS stage leaks | interop teardown not propagated | lifecycle handoff test |
| typing fails at giant chain | over 19 operators/inference depth | split named pipelines |

## Verification

- test each cold subscription gets independent setup/state;
- assert cleanup once on complete, error, unsubscribe, abort, dispose, and early iterator return;
- test all four error modes with sync/async failures;
- test `switchMap`, `concatMap`, and bounded `mergeMap` ordering/cancellation;
- test backpressure/overflow under a fast producer and slow consumer;
- test EventBus/EventDispatcher hot multicast and disposal;
- test native stream and RxJS interop both directions;
- benchmark representative pipelines and retained memory in fresh processes;
- run Deno, Node, and browser compatibility checks required by the consumer.

## Sources and freshness

- The corrected `search`, `decode`, `observe` and `average` examples were extracted from this
  page, type-checked and exercised under Deno against source commit
  [`b3c8447bbaf4ba90da86284d6a64c0b9ade23b8c`](https://github.com/okikio/observables/tree/b3c8447bbaf4ba90da86284d6a64c0b9ade23b8c)
  on 2026-12-08. The source declares version 1.4.0. Tests covered independent
  averaging state through a reused operator, invalid sizes and samples, overflow
  error values and recovery, JSON values and parse failures, callback delivery,
  awaited response parsing and fetch cancellation on direct unsubscribe.
  Additional probes exposed the pending-read replacement, queue and throw-mode
  limitations described above. This is source-checkout evidence, not
  registry-artifact, Node or browser compatibility evidence.
- Versioned reference: [JSR `@okikio/observables@1.4.0`](https://jsr.io/@okikio/observables/1.4.0) for lifecycle, operators, errors, events, streams and interop.
- Current package metadata: [npm `@okikio/observables`](https://registry.npmjs.org/@okikio/observables), rechecked 2026-11-26; it reports 1.4.0 and declared root/focused exports.

Consumer examples do not establish package APIs. This package remains separate from `okikio/utils`; `@okikio/context/state` composes it for state observation. Verify the resolved artifact and required runtime behavior before adopting undocumented scheduler, buffering or disposal assumptions.
