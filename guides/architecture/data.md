# Data shape and data-oriented work

Values, arrays, iterables, streams, batching, transformation graphs and hot data.

Read the [guide index](../library-first-architecture-guidebook.md) to select adjacent decisions. The
[shared quality contract](../software-quality.md) owns common engineering obligations.
Use the target project's current instructions and selected tools.

Read the [programming model and acceptance criteria](model.md) first. Adapt the
examples to the actual consumer, dependency graph and resource owners.

## Choosing the correct data shape

### Data shape is part of the contract

A library should not return `Promise<T[]>` by habit. The type should express the operation's cardinality, timing, ownership, and consumption semantics.

| Shape | Meaning | Best use |
|---|---|---|
| `T` | One immediate value | Compiled index, parsed identifier |
| `Promise<T>` | One eventual value | Transaction result, complete summary |
| `readonly T[]` | Complete bounded reusable collection | Rules, final report rows, small snapshots |
| `Iterable<T>` | Lazy synchronous sequence | In-memory transforms |
| `AsyncIterable<T>` | Incremental asynchronous values | Observations, pages, batches, result records |
| `ReadableStream<T>` | Queueing, cancellation, locking, and backpressure | Transport, bytes, standardized piping |
| `WritableStream<T>` | Incremental sink | Archive output, response body, upload |
| `TransformStream<I, O>` | Backpressured transform | Encoding, decoding, compression, framing |

The Streams Standard defines queueing strategies, cancellation, reader locking, byte streams, BYOB readers, and adaptation from iterables and async iterables.[source: whatwg-streams](sources.md#whatwg-streams)

### Arrays are deliberate materialization boundaries

Arrays are correct when the consumer needs:

- a bounded snapshot;
- repeated traversal;
- random access;
- sorting or grouping;
- global validation;
- stable ordering;
- a small complete result.

For example, a compiled rule set may reasonably be materialized:

```ts
/** Compiled rules borrowed by each detector pass; compilation owns their ordering. */
export interface DetectionIndex {
  /** Rules in stable index order for the lifetime of this compiled index. */
  readonly rules: readonly CompiledDetectionRule[];
  /** Rule positions grouped by the signal kind that can match them. */
  readonly rulesBySignal: ReadonlyMap<SignalType, readonly number[]>;
}
```

Large observations should not automatically be collected into one array:

```ts example=counterexample
// Avoid as the only API for large workloads.
export declare function collect(
  domains: readonly string[],
): Promise<readonly Observation[]>;
```

The API forces the caller to wait, retains all records, prevents overlap with downstream processing, and makes cancellation discard more completed work.

Prefer a streaming contract, then make materialization explicit:

```ts
/** Yield bounded observation batches; the caller owns cancellation and consumption. */
export declare function collect(
  domains: Iterable<string>,
  collector: DomainCollector,
  options?: CollectionOptions,
): AsyncIterable<ObservationBatch>;

const all = await collectToArray(collect(domains, collector));
```

### Expose protocols, not generator implementations

A generator is a useful implementation mechanism. The public contract should normally expose the broader protocol.

```ts
/** Normalize accepted observations lazily without retaining the complete source. */
export declare function normalize(
  source: Iterable<RawObservation>,
): Iterable<Observation>;
```

The implementation may use `function*`, but callers should not depend on generator-specific methods unless those methods are part of the intended contract.

The same applies to asynchronous generators:

```ts
/** Verify batches in source order while borrowing the verifier. */
export declare function verify(
  source: AsyncIterable<ObservationBatch>,
  verifier: ObservationVerifier,
  options?: VerifyOptions,
): AsyncIterable<VerifiedObservationBatch>;
```

### Async iterables fit domain records

Async iterables work well for records produced over time:

```ts
/**
 * Verify one batch at a time so the next consumer controls admission.
 * Cancellation reaches the verifier; exiting the loop closes the source iterator.
 */
export async function* verify(
  source: AsyncIterable<ObservationBatch>,
  verifier: ObservationVerifier,
  options: VerifyOptions = {},
): AsyncIterable<VerifiedObservationBatch> {
  for await (const batch of source) {
    options.signal?.throwIfAborted();
    yield await verifier.verifyBatch(batch, options);
  }
}
```

They support incremental delivery, ordinary `for await...of`, and generator-based transforms without requiring a stream controller for every domain operation.

### Streams fit transport and pressure-sensitive boundaries

Use Web Streams when the contract needs:

- byte-oriented I/O;
- `pipeTo()` or `pipeThrough()`;
- explicit queueing strategies;
- reader locking;
- standardized cancellation;
- integration with `fetch`;
- compression, decompression, or framing;
- BYOB allocation control.

A useful division is:

```text
domain values
  AsyncIterable<ObservationBatch>
  AsyncIterable<DetectionBatch>

transport and archives
  ReadableStream<Uint8Array>
  WritableStream<Uint8Array>
  TransformStream<Uint8Array, Uint8Array>
```

Adapters should make conversions visible:

```ts
/** Encode accepted batches as archive bytes; canceling the stream closes the source. */
export declare function encode(
  source: AsyncIterable<ObservationBatch>,
): ReadableStream<Uint8Array>;

/** Decode archive bytes; iterator completion or failure releases the reader lock. */
export declare function decode(
  source: ReadableStream<Uint8Array>,
): AsyncIterable<ObservationBatch>;
```

### Stream between subsystems, batch within subsystems

One record per `yield` can create excessive overhead:

- generator resumption per record;
- promise and await transitions;
- object allocation per record;
- callback and logging overhead;
- tiny writes to databases and networks;
- weak locality in hot processing loops.

Prefer bounded batches for high-volume paths:

```ts
/** A bounded in-process batch whose contents stay stable while a consumer uses it. */
export interface ObservationBatch {
  /** Monotonic position within this source, used to preserve processing order. */
  readonly sequence: number;
  /** Accepted records borrowed by the consumer until the batch is released. */
  readonly observations: readonly Observation[];
  /** Estimated resident bytes for admission control; this is not encoded length. */
  readonly estimatedBytes: number;
}
```

For hotter kernels, internal columnar batches may be appropriate:

```ts
/** Borrowed column buffers; corresponding positions describe one observation. */
export interface ObservationColumns {
  /** Number of initialized rows; allocated buffers may have additional capacity. */
  readonly length: number;
  /** Target dictionary keys for the initialized rows. */
  readonly targetIds: Uint32Array;
  /** Signal-kind dictionary keys aligned with targetIds. */
  readonly signalTypeIds: Uint16Array;
  /** Value dictionary keys aligned with targetIds. */
  readonly valueIds: Uint32Array;
  /** Observation instants in milliseconds since the Unix epoch. */
  readonly timestamps: Float64Array;
  /** Confidence values from zero to one, aligned with the same row positions. */
  readonly confidence: Float32Array;
}
```

The public boundary can remain ergonomic while the internal representation is optimized for the transform.

## Data-oriented design

### Correct definition

Data-oriented design is not the same as data-driven design.

Data-driven design represents variable rules or policy as declarative data.

Data-oriented design begins with the actual data, the transformations applied to it, the hardware on which it exists, and the access patterns that dominate the workload. Richard Fabian describes it as designing transformations for well-formed data, where the meaning of well-formed is guided by the target hardware and the transforms that operate on it.[source: dod](sources.md#dod)

The questions are concrete:

- What data exists?
- How much exists at common, large, and pathological scales?
- Which fields are read together?
- Which fields are hot or cold?
- In what order are records processed?
- What must remain resident?
- What can be streamed or spilled?
- Which transformations dominate CPU time?
- Which allocations dominate garbage collection?
- Which boundaries encode, copy, or reshape data?
- Which operations require complete datasets?
- What retry or checkpoint identity belongs to each batch?

### Start from the transformation graph

For a web observation system, map each transformation to the data it produces:

| Transformation | Produced data |
| --- | --- |
| Select targets | Acquisition requests |
| Collect from a browser or archive | Observations |
| Normalize | Observation batches |
| Detect | Candidate matches |
| Group evidence | Evidence groups |
| Resolve and aggregate | Facts and summaries |
| Encode and persist | Artifacts and storage projections |

For each transition, record:

- input and output representation;
- expected cardinality ratio;
- ordering requirements;
- CPU complexity;
- allocations and copies;
- concurrency;
- buffer bounds;
- persistence boundary;
- checkpoint boundary;
- failure and retry semantics.

This is more useful than beginning with a class hierarchy.

### Separate hot data from cold metadata

An observation object may contain fields needed on every detector pass and
fields needed only for audit output. These examples describe accepted
in-process values and borrowed buffers. Decode external input with the owning
schema before building them; a second schema would repeat that validation.

```ts
/** Accepted observation before the detector separates hot fields from audit detail. */
export interface Observation {
  /** Target dictionary key, stable across the current analysis. */
  readonly targetId: number;
  /** Signal kind used to select candidate detection rules. */
  readonly signalType: SignalType;
  /** Value dictionary key interpreted with the same analysis dictionary. */
  readonly valueId: number;
  /** Observation instant in milliseconds since the Unix epoch. */
  readonly timestamp: number;
  /** Confidence from zero to one; it does not establish a verified fact by itself. */
  readonly confidence: number;
  /** Supporting detail for audit output; absence means no detail was retained. */
  readonly evidence?: ObservationEvidence;
  /** Source and collection history when retained by the collection policy. */
  readonly provenance?: ObservationProvenance;
}
```

If `evidence` and `provenance` are large and rarely accessed during detection, keeping them attached to every hot record increases memory pressure and cache traffic.

A more data-oriented representation may separate them:

```ts
/** Borrowed detector columns with equal row counts and stable position mapping. */
export interface HotColumns {
  /** Target dictionary key for each row. */
  readonly targetIds: Uint32Array;
  /** Signal-kind dictionary key for each row. */
  readonly signalTypeIds: Uint16Array;
  /** Value dictionary key for each row. */
  readonly valueIds: Uint32Array;
  /** Observation instants in milliseconds since the Unix epoch. */
  readonly timestamps: Float64Array;
  /** Confidence from zero to one for each row. */
  readonly confidence: Float32Array;
}

/** Audit details addressed by the stable row identities of the associated batch. */
export interface ColdStore {
  /** Supporting evidence retained for a row; a missing key means none was retained. */
  readonly evidenceByObservation: ReadonlyMap<number, ObservationEvidence>;
  /** Collection history retained for a row, independent of detector traversal. */
  readonly provenanceByObservation: ReadonlyMap<number, ObservationProvenance>;
}
```

Do this only where the measured workload justifies the complexity.

### Keep object shapes stable in hot paths

V8 uses hidden classes and specialized element representations. Stable object shapes and dense homogeneous arrays improve the engine's ability to optimize access, while repeated property additions, deletions, sparse arrays, and mixed element kinds can push values into less efficient representations.[source: v8-properties](sources.md#v8-properties)[source: v8-elements](sources.md#v8-elements)

Practical TypeScript guidance:

- initialize hot objects with consistent fields and order;
- avoid adding and deleting properties repeatedly;
- avoid sparse arrays in hot loops;
- avoid mixing numbers, objects, and holes in one performance-critical array;
- use typed arrays for dense numeric identifiers or flags when useful;
- use dictionary encoding for repeated strings at large scale;
- reuse bounded buffers where ownership is clear;
- avoid wrapper objects that exist only for one intermediate expression;
- prefer explicit batch transforms over deep per-record virtual dispatch.

### Avoid premature representation complexity

Data-oriented design does not mean converting every collection into typed arrays.

Use ordinary objects and arrays when:

- datasets are small;
- transforms are infrequent;
- developer comprehension dominates;
- serialization or boundary conversion would cost more than the optimization;
- the operation is I/O-bound;
- profiles do not identify the representation as material.

Introduce packed or columnar forms when:

- volumes are large and predictable;
- the same fields are scanned repeatedly;
- allocation pressure is high;
- object metadata is significant;
- cache behavior is material;
- database or columnar storage alignment reduces conversion cost;
- a benchmark demonstrates a meaningful improvement.

