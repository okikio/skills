# Data-flow contracts: arrays, iterables, async iterables, streams, and batches

Use this reference when choosing an API's collection shape, removing accidental
materialization, designing incremental processing, or connecting domain records
to byte-oriented transport.

## Choose the narrowest truthful shape

| Shape | Contract | Typical use |
| --- | --- | --- |
| `T` | One immediate value | compiled rule, parsed definition |
| `Promise<T>` | One eventual value | transaction result, remote metadata |
| `readonly T[]` | Complete bounded reusable collection | rule set, final summary |
| `Iterable<T>` | Lazy synchronous sequence | filtering or mapping existing data |
| `AsyncIterable<T>` | Incremental asynchronous records | observations, pages, detections |
| `ReadableStream<T>` | queued readable source with cancellation and backpressure | bytes, transport, standard pipelines |
| `WritableStream<T>` | incremental sink | archive, upload, encoder destination |
| `TransformStream<I, O>` | backpressured transform | compression, framing, decoding |
| `AsyncIterable<readonly T[]>` | incremental batches | high-volume domain pipeline |

Do not expose a union of every sequence type unless the operation genuinely
accepts all of them with defined semantics. A universal sequence type pushes
replayability, ownership, cancellation, cardinality, and backpressure questions
to every caller.

## Arrays are explicit materialization points

Use an array when the operation needs a complete snapshot, repeated traversal,
random access, sorting, grouping, global aggregation, atomic validation, or a
known small bound.

```ts
/** Bounded immutable rule snapshot reused across detections. */
export interface RuleSet {
  /** Revision that identifies the exact rule semantics used for a result. */
  readonly version: string;
  /** Complete rule set; callers can traverse it repeatedly without consuming it. */
  readonly rules: readonly DetectionRule[];
}
```

Avoid returning `Promise<readonly T[]>` for a large or live source merely
because it is easy to implement. Materialization delays first output, retains all
records, prevents pipeline overlap, and increases loss when cancellation occurs.

Provide explicit collectors when callers need an array:

```ts
/** Materializes at most limit records and closes the source if the next record exceeds it. */
export async function collect<T>(
  source: AsyncIterable<T>,
  options: {
    /** Maximum retained records; zero accepts only an empty source. */
    readonly limit: number;
  },
): Promise<readonly T[]> {
  if (!Number.isSafeInteger(options.limit) || options.limit < 0) {
    throw new RangeError("Collection limit must be a nonnegative safe integer");
  }
  const values: T[] = [];
  for await (const value of source) {
    if (values.length >= options.limit) {
      throw new RangeError("Collection limit exceeded");
    }
    values.push(value);
  }
  return values;
}
```

The call site makes buffering visible and requires a finite bound. Detecting
overflow reads one extra record but does not retain it. The `for await` exit
calls the iterator's cleanup hook; the source still owns the implementation of
that hook. Record size needs its own bound when records can contain large bytes.

## Iterables and generators

Use `Iterable<T>` for lazy synchronous transforms:

```ts
/** Lazily normalizes valid observations; each returned generator is single-pass. */
export function* normalize(
  source: Iterable<RawObservation>,
): Iterable<Observation> {
  for (const value of source) {
    const normalized = normalizeObservation(value);
    if (normalized !== undefined) yield normalized;
  }
}
```

Expose the protocol, not the implementation:

```ts
/** Public signature for the same lazy, single-pass normalization operation. */
export function normalize(
  source: Iterable<RawObservation>,
): Iterable<Observation>;
```

Do not promise `Generator<T>` unless callers require generator-specific
`return()`, `throw()`, or return-value semantics.

Document whether an iterable is reusable or single-pass. A generator object is
single-pass. A container that creates a new iterator may be replayable.

## Async iterables and async generators

Use `AsyncIterable<T>` for domain values produced over time:

```ts
/** Verifies records in source order and forwards cancellation to the borrowed verifier. */
export async function* verify(
  source: AsyncIterable<Observation>,
  verifier: ObservationVerifier,
  options: {
    /** Stops this traversal; the source must also observe it during pending reads. */
    readonly signal?: AbortSignal;
  } = {},
): AsyncIterable<VerifiedObservation> {
  for await (const observation of source) {
    options.signal?.throwIfAborted();
    const result = await verifier.verify(observation, options);
    if (result.accepted) yield result.observation;
  }
}
```

Expose `AsyncIterable<T>` rather than `AsyncGenerator<T>` unless consumers need
the generator's implementation-specific methods or return type.

An async iterable is pull-shaped at the consumer handoff. It does not guarantee
that the producer is bounded. Inspect internal queues, promises, worker pools,
and retained buffers.

## Early termination

Consumers can stop:

```ts
for await (const detection of detections) {
  if (isDesiredDetection(detection)) break;
}
```

Define what happens to:

- pending network and browser work;
- queued items and worker leases;
- stream readers and locks;
- partial batches;
- output writers;
- temporary files;
- resource handles;
- checkpoint state.

Async generators should clean up in `finally`. Streams cancel by default when
an async iterator returns early unless cancellation is prevented. Custom
iterators must implement `return()` when early close owns cleanup.

Test early break, consumer error, source error, abort, and normal exhaustion.

## Streams

Use web streams when queueing strategy, backpressure, locking, piping,
cancellation, byte transport, or platform integration is part of the contract.

```ts
/** Encodes batches incrementally; cancelling the stream must close its source iterator. */
export function encode(
  source: AsyncIterable<ObservationBatch>,
): ReadableStream<Uint8Array>;

/** Decodes batches while owning the reader lock; early return cancels the source. */
export function decode(
  source: ReadableStream<Uint8Array>,
): AsyncIterable<ObservationBatch>;
```

Do not call an async iterable a stream when the API does not offer stream
backpressure or stream operations. Do not wrap domain objects in a stream merely
for terminology when `AsyncIterable<T>` is simpler and sufficient.

## Backpressure and bounded buffers

A pipeline is bounded only when every producer/consumer handoff has a limit:

1. source admission.
2. queue capacity Q.
3. workers C.
4. output batches B.
5. destination in-flight limit W.

Separate:

- admission: how much work enters the system;
- concurrency: how many operations execute;
- buffering: how many completed or pending values are retained;
- ordering: whether results can be emitted as completed;
- destination pressure: how slow sinks propagate upstream.

An async iterator over an unbounded promise set is still unbounded.

## Stream between subsystems, batch within subsystems

Per-record iteration can create one suspension, object allocation, callback,
log record, database write, or network frame per item. Use explicit batches to
amortize overhead:

```ts
/** Bounded in-memory group passed between collection and detection. */
export interface ObservationBatch {
  /** Records retained until the batch consumer finishes or transfers ownership. */
  readonly values: readonly Observation[];
  /** Encoded byte count used by the configured batch-size admission policy. */
  readonly encodedBytes: number;
}

/** Collects targets incrementally and releases target resources after each bounded batch. */
export function batches(
  targets: Iterable<Target>,
  options: CollectionOptions,
): AsyncIterable<ObservationBatch>;
```

Bound batches by one or more of:

- record count;
- encoded bytes;
- elapsed time;
- destination limits;
- memory budget;
- checkpoint frequency.

Do not choose one global batch size for every stage. Network collection,
detection kernels, database inserts, and archive writes can have different
optimal bounds.

## Ordering and concurrency

State ordering explicitly:

```ts
/** Input order may retain slow gaps; completion order emits each result as it settles. */
export type OrderingType = "input" | "completion";
```

Input ordering may require buffering slow gaps. Completion ordering reduces
latency and memory but changes observable order. Preserve deterministic identity
when order is not guaranteed.

Bound concurrent mapping rather than creating all promises:

```ts
/** Independent concurrency and buffering limits for one mapping traversal. */
export interface MapOptions {
  /** Maximum operations executing at once. */
  readonly concurrency: number;
  /** Maximum completed values retained while waiting for the consumer or an earlier input. */
  readonly maxBuffered: number;
  /** Determines whether a slow early input delays later results. */
  readonly ordering: OrderingType;
  /** Cancels admitted work and waits for owned cleanup before traversal ends. */
  readonly signal?: AbortSignal;
}
```

## Materialization audit

Trace each interface:

1. source.
2. decode.
3. normalize.
4. verify.
5. detect.
6. resolve.
7. persist.

For each arrow record:

- input and output shape;
- maximum cardinality and bytes;
- replayability;
- ownership;
- concurrency and buffer bound;
- early-termination behavior;
- checkpoint commit point;
- reason for any full materialization.

One hidden `await Array.fromAsync(...)`, `Promise.all(...)`, global accumulator,
or writer that buffers the full source can collapse an otherwise incremental
pipeline.

## Failure signatures

- large operations return `Promise<T[]>` with no explicit bound;
- generator implementation types leak into the public contract unnecessarily;
- an async iterable starts all work eagerly;
- early break leaves pages, readers, workers, or temporary files open;
- `Promise.all()` scales with total input cardinality;
- queues grow while throughput metrics appear healthy;
- every record is logged or persisted independently on a hot path;
- one batch size is applied to unrelated subsystems;
- input ordering is promised without accounting for gap buffering;
- a byte stream is converted to one giant `Uint8Array` before processing.

## Verification

- assert first-item latency separately from completion latency;
- run a large input under a peak-memory limit;
- instrument maximum queue depth, in-flight work, and buffered bytes;
- break after a small number of items and assert upstream cleanup;
- inject a slow destination and prove source production slows;
- compare per-record and batched throughput with identical outputs;
- verify ordering under skewed task durations;
- assert a deliberate materialization limit and failure behavior.

## Sources and freshness

- WHATWG Streams Standard, reviewed 2026-07-23.
- TypeScript async iterator and generator documentation, reviewed 2026-07-23.
- Library-first guidebook, reviewed 2026-07-23.
