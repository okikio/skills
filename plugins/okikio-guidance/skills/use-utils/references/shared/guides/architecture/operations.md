# Performance, recovery and durability

Workload-specific performance, admission, buffering, checkpoints, effects and actual recovery guarantees.

Read the [guide index](../library-first-architecture-guidebook.md) to select adjacent decisions. The
[shared quality contract](../software-quality.md) owns common engineering obligations.
Use the target project's current instructions and selected tools.

Read the [programming model and acceptance criteria](model.md) first. Adapt the
examples to the actual consumer, dependency graph and resource owners.

## Performance as an architectural contract

### Performance is workload-specific

A library is not performant in the abstract. It is performant for a workload, environment, and metric.

Measure at least:

| Dimension | Meaning |
|---|---|
| Cold-start latency | Time until the first useful result in a fresh process |
| Warm latency | Repeated operation cost after initialization |
| Throughput | Targets, records, batches, or bytes per second |
| Tail latency | p95, p99, and pathological completion times |
| CPU time | Computation consumed, separate from wall time |
| Peak memory | Maximum live working set |
| Allocation rate | Garbage created per unit of work |
| I/O volume | Reads, writes, requests, and transferred bytes |
| Resource count | Pages, browsers, workers, sockets, files, timers |
| Cleanup latency | Time to stop and release resources |
| Recovery latency | Time to continue useful work after interruption |
| Import and bundle cost | Cost of selecting one capability |

### Model memory before tuning

For a browser analysis pipeline:

```text
peak memory ~=
  fixed process and application state
  + browser processes
  + active concurrency * per-target working set
  + queued input batches
  + queued output batches
  + detector indexes
  + persistence buffers
  + logging buffers
  + retry and checkpoint state
```

An async iterable is not automatically memory-bounded. A producer can still fill an unbounded internal queue.

Expose a validated execution policy before admitting work:

```ts
/** Validate positive limits before starting an analysis pipeline. */
export const PolicySchema = z.strictObject({
  /** Maximum target operations active at once. */
  concurrency: z.int().positive(),
  /** Maximum records in one produced batch. */
  batchSize: z.int().positive(),
  /** Maximum estimated resident bytes in one batch. */
  maxBatchBytes: z.int().positive(),
  /** Maximum batches waiting for downstream capacity. */
  maxBufferedBatches: z.int().positive(),
  /** Maximum persistence operations waiting for completion. */
  maxPendingWrites: z.int().positive(),
});

/** Accepted limits; the application still checks their combined memory cost. */
export type PolicyType = z.output<typeof PolicySchema>;
```

Validate these values together. `concurrency: 100` with `maxBufferedBatches: 1000` may be technically valid and operationally disastrous.

### Separate admission, concurrency, and buffering

These concepts are different:

- **admission:** how much work may enter the system;
- **concurrency:** how many operations run simultaneously;
- **buffering:** how much completed or pending data may wait;
- **backpressure:** how downstream capacity slows upstream production;
- **fairness:** how capacity is distributed across targets or runs.

A queue package may implement these mechanics. The use case should express the policy and semantics it requires without exposing the queue implementation as its public model.

### Optimize fast CLI paths separately

The following should avoid loading browser, database, config, and detector graphs when possible:

```text
--help
--version
completion generation
manual generation
invalid token diagnostics
```

A modular parser ecosystem helps only if the executable preserves early paths. A root file that statically imports every command and adapter can erase the benefit.

Measure installed invocations, not only in-process parser calls:

```text
analyzer --help
analyzer analyze --help
analyzer completion zsh
analyzer analyze example.com
```

### Use lazy diagnostics, but do not hide results

LogTape supports lazy evaluation for expensive context and record fields.[source: logtape-lazy](sources.md#logtape-lazy)

```ts
logger.debug("detector index details", {
  summary: lazy(() => summarizeIndex(index)),
});
```

Do not make required domain results lazy merely to improve logging. Diagnostics can be skipped. Results must preserve their contract.

### Benchmark representative stories

Deno's benchmark tool reports distributions and supports explicit critical sections and baseline groups.[source: deno-bench](sources.md#deno-bench) The project skills recommend mitata by default where its controls are useful. Whichever harness is selected, benchmark stories should include:

- common input;
- large realistic input;
- pathological input;
- cold startup;
- steady-state hot path;
- cancellation and cleanup;
- checkpoint commit;
- recovery after interruption;
- installed CLI execution;
- bundle and import graph fixtures.

Every benchmark should state:

1. what workload it represents;
2. the baseline;
3. what changed;
4. which cost is expected to move;
5. what regression threshold matters;
6. whether the change is worth any readability cost.

### Performance gates

Use correctness gates before performance gates.

A useful initial policy:

Verify correctness and the packaged artifact before comparing performance.
Then check bounded memory, resource release after success, failure and
cancellation, allowed dependencies in selective bundles, cold-start cost and
throughput. Define material regressions from the application's measured needs.

Set numeric thresholds only after obtaining stable baselines on controlled hardware.

## Resumability and durability

### Name the actual guarantee

Do not use “resumable” or “durable” as vague marketing terms.

#### Restartable

The operation can safely run again from the beginning.

Requirements:

- deterministic logical identity;
- idempotent or deduplicated outputs;
- duplicate input handling;
- known partial-output policy.

#### Checkpoint-resumable

The operation can continue from committed progress.

Requirements:

- versioned checkpoint schema;
- stable request fingerprint;
- committed cursor or partition identity;
- output identity and reconciliation;
- atomic or recoverable commit protocol;
- compatibility rejection when inputs or engines change.

#### Durably orchestrated

The operation survives process or worker loss through a persistent execution engine or control plane.

Requirements may include:

- persisted intent before acknowledgement;
- durable timers and waits;
- leases and fencing;
- durable cancellation;
- replay or recovery semantics;
- operator inspection and repair;
- deployment and version compatibility.

An in-memory promise chain, retry loop, queue, or stage runner is not durable merely because it handles exceptions.

### Checkpoint committed work, not attempted work

The checkpoint schema records only durable progress. `CursorSchema` and
`ArtifactSchema` are the source and artifact owners' existing schemas.

```ts
/** Decode committed progress before deciding whether an analysis can resume. */
export const CheckpointSchema = z.strictObject({
  /** Checkpoint format version; incompatible versions require an explicit migration. */
  schemaVersion: z.literal(1),
  /** Analysis history identity preserved across execution attempts. */
  runId: z.string(),
  /** Fingerprint of the effective request used to reject mismatched resumes. */
  requestFingerprint: z.string(),
  /** Engine identity used for compatibility checks before resuming work. */
  engineVersion: z.string(),
  /** Detection rule identity used when the committed outputs were produced. */
  ruleSetVersion: z.string(),
  /** Last input position whose required outputs have been committed. */
  committedCursor: CursorSchema,
  /** Durable outputs covered by this checkpoint commit. */
  committedArtifacts: z.array(ArtifactSchema),
  /** UTC timestamp of the completed checkpoint write. */
  updatedAt: z.iso.datetime(),
});

/** Structurally valid progress; resume compatibility is checked separately. */
export type CheckpointType = z.output<typeof CheckpointSchema>;
```

Safe ordering:

1. Process the batch.
2. Persist its required outputs.
3. Verify or reconcile the persistence result.
4. Advance the checkpoint through the atomic or recoverable commit protocol.
5. Publish the committed progress.

Unsafe ordering:

A counterexample is advancing the checkpoint before attempting output
persistence. If the process crashes after that advance, the next run can skip
output that was never stored.

The unsafe order can skip uncommitted output after resume.

### Separate logical identity from attempts

Record:

- logical operation ID;
- run or history ID;
- execution attempt;
- batch or partition ID;
- external effect key;
- request fingerprint;
- artifact identity;
- checkpoint identity.

A retry of the same business operation should preserve the logical ID while receiving a new attempt ID.

### Design effects for at-least-once execution

Assume retryable work can execute more than once unless a stronger guarantee is proven at the effect boundary.

For external effects, capture:

```ts
/** Persist effect identity and outcome so retries can reconcile an earlier attempt. */
export const EffectSchema = z.strictObject({
  /** Stable idempotency key reused by attempts of the same logical operation. */
  operationKey: z.string(),
  /** Fingerprint that prevents reuse of a key with different effect input. */
  inputFingerprint: z.string(),
  /** Ambiguous means dispatch may have succeeded and requires provider lookup. */
  status: z.enum(["pending", "committed", "ambiguous", "failed"]),
  /** Provider request identity when dispatch returned one. */
  providerRequestId: z.string().optional(),
  /** Provider result identity when completion or reconciliation established one. */
  providerResultId: z.string().optional(),
});

/** Accepted effect record; retry policy also examines the recorded status. */
export type EffectType = z.output<typeof EffectSchema>;
```

Handle ambiguous timeouts through idempotency keys or provider lookup. Do not blindly retry payments, messages, provisioning, or irreversible uploads.

### Select a durable engine proportionally

| Mechanism | Prefer when | Additional proof required |
|---|---|---|
| Synchronous call | Short work, caller owns retry | Timeout, cancellation, transaction |
| Scheduled command | Periodic stateless or reconcilable work | Overlap, missed runs, locks, audit |
| Database job table | Moderate jobs and existing database operations | Atomic claim, lease, retry, poison state |
| Broker queue | High-throughput delivery and consumer decoupling | Durable state, dedupe, replay, visibility |
| Custom control plane | Product-specific admission and operator model | Persistence, atomic gaps, recovery, UI |
| Temporal | Long-lived workflows, durable timers/messages, replay | Deterministic workflow code and deployment policy |

Temporal resumes workflow execution through replay against persisted event history, and activity heartbeat payloads can carry checkpoint data across retries.[source: temporal-workflow](sources.md#temporal-workflow)[source: temporal-heartbeat](sources.md#temporal-heartbeat)

The CLI becomes a client when work outlives it:

```text
analyzer analysis start
analyzer analysis inspect <run-id>
analyzer analysis attach <run-id>
analyzer analysis cancel <run-id>
analyzer analysis retry <run-id>
analyzer analysis repair <run-id>
```

