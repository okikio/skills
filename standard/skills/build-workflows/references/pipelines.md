# Resumable, bounded, multi-sink data pipelines

## Select the utility owner

Use `use-utils` when the consumer selects the public `okikio/utils` contracts. Verify source or release resolution. Query parsing,
local Task control, recorded workflow instructions, and durable external
execution have distinct owners and guarantees. Inspect the selected package and
adapter; apply transaction, authorization, and recovery criteria to the actual
claim. Verify public exports in the resolved artifact and keep the consumer's existing
architecture when it already meets the task.


Use this reference when work discovers, fetches, parses, normalizes, enriches, loads, aggregates, indexes, or projects data over time. A durable pipeline is not a `for` loop with retries. It has stage contracts, stable identities, committed checkpoints, bounded resources, explicit required/optional sinks, and recovery from every crash window.

## Contents

- Pipeline authority and execution owner
- Stage contract
- Identity, provenance, and versions
- Bounded processing and backpressure
- Checkpoints and resume
- Multi-sink commit model
- Error and quarantine policy
- Configuration and capability model
- Worker/runtime integration
- Operational state and controls
- Integration example
- Failure and recovery
- Test matrix
- Executable verification
- Deliberate exclusions
- Sources and freshness

## Pipeline authority and execution owner

Name:

- trigger owner: endpoint, event, webhook, schedule, CLI, or operator;
- execution authority: workflow store, job database, artifact manifest, or another durable owner;
- input authority and snapshot/change capture point;
- stage output authority versus rebuildable intermediates;
- worker/lease owner and deployment;
- sink authority and required/optional status;
- operator controls for pause, cancel, retry, replay, repair, and backfill.

Do not add Effect, Temporal, or another workflow engine automatically. A short bounded import can use an ordinary job runner with a durable manifest. A long-running pipeline with waits, schedules, external effects, or operator control may benefit from a durable workflow runtime. Preserve the consumer's selected owner and prove its adapter/deployment.

## Stage contract

Each stage needs a contract:

```ts
/** One stage's behavior and admission limits; persistence belongs to its execution owner. */
interface Stage<Input, Output> {
  /** Stable identifier used by checkpoints and operator controls. */
  name: string
  /** Transformation version required to interpret a resumed checkpoint. */
  version: string
  /** True means stage failure prevents overall completion. */
  required: boolean
  /** Identifier of the registered input validator, not a second copied data shape. */
  inputSchema: string
  /** Identifier of the registered output validator checked before publication. */
  outputSchema: string
  /** Deterministic record identity retained across retries of this stage. */
  identityOf: (input: Input) => string
  /** Transforms one admitted batch using the context's cancellation and borrowed resources. */
  transform: (batch: readonly Input[], context: StageContext) => Promise<BatchType<Output>>
  /** Bounded retry policy for failures whose effects are safe to repeat. */
  retry: RetryPolicy
  /** Admission limits enforced by the execution owner before calling transform. */
  limits: {
    /** Maximum records admitted together; byte limits must also be enforced by the source. */
    batchSize: number
    /** Maximum active batches for this stage instance. */
    concurrency: number
    /** Milliseconds allowed for one batch, including owned cleanup. */
    timeoutMs: number
  }
}

/** In-memory stage result; the publication owner validates and persists its receipt. */
type BatchType<T> = {
  /** Accepted records kept with their source identity for sink reconciliation. */
  accepted: Array<{
    /** Stable record identity reused on replay. */
    identity: string
    /** Output checked by the stage's registered validator. */
    value: T
  }>
  /** Records excluded with a machine-readable recovery decision. */
  rejected: Array<{
    /** Source identity used to retrieve raw evidence without logging the payload. */
    identity: string
    /** Stable rejection code whose details are stored in controlled diagnostics. */
    code: string
    /** Whether replay is permitted after the cause is resolved. */
    retryable: boolean
  }>
  /** Evidence describing this batch's accepted output, not proof of every sink commit. */
  receipt: {
    /** Logical batch identity shared across attempts. */
    batchId: string
    /** Digest of the canonical accepted output. */
    checksum: string
  }
}
```

Common stages are hypotheses, not mandatory folders:

1. discover.
2. fetch.
3. capture raw.
4. decode.
5. observe/profile.
6. normalize.
7. detect/change.
8. derive/enrich.
9. validate.
10. load authority.
11. aggregate.
12. search/graph/analytics projections.
13. reconcile.
14. publish.

For every transition define input/output schema, stable identity, provenance, version compatibility, error policy, resource bounds, and checkpoint commit point. A mapper mutating an in-memory graph may be useful implementation detail but is not itself a stage commit.

## Identity, provenance, and versions

Use identities that survive retries:

- run ID: one invocation/backfill/retry lineage;
- source identity: provider/system plus object/page/file/event ID;
- source version: revision, ETag, sequence, snapshot, or content digest;
- record identity: deterministic domain/source mapping;
- batch/segment ID;
- stage name/version/config digest;
- artifact/sink target version;
- durable change/checkpoint identity.

Keep event time, source retrieval time, and processing time distinct. Store the original raw identity on normalized/derived records. A downstream failure should be traceable back to raw evidence without searching log text.

Schema/code/config changes can make a checkpoint incompatible. Reject resume or run a named migration/replay. Never silently continue a new mapper against old partially normalized output.

## Bounded processing and backpressure

Bound every resource:

- source page/batch size;
- decoded records held at once;
- network concurrency and per-host rate;
- open files/sockets;
- mapper/graph size;
- sink batch size;
- queue depth;
- rejected-record buffer;
- profiling cardinality/sample/sketch memory;
- output line/row size;
- total runtime and per-item timeout.

Use a bounded producer/consumer pipeline:

1. source iterator.
2. bounded channel(batch capacity N).
3. worker pool(concurrency C).
4. ordered/unordered result policy.
5. sink batcher(size B, timeout T).
6. committed receipt.
7. source checkpoint.

Backpressure means the source pauses when downstream capacity is full. A streaming loop that appends every record to a profiling array is still unbounded. Inspect profiling and output stages as well as the source. Use bounded sketches, samples and writer batches when the full input need not remain in memory.

For RDF, flushing a graph at a configured batch limit bounds that graph. The sink still needs durable receipts and a recovery contract when committed output must survive interruption. Batching and durable publication solve different problems.

## Checkpoints and resume

A checkpoint means outputs through a stage are committed:

```ts
/** Persistent progress published only after every required output is reconciled. */
const CheckpointSchema = z.strictObject({
  /** Logical run shared by resumed attempts. */
  runId: z.string(),
  /** Stage whose progress this record advances. */
  stage: z.string(),
  /** Transformation version that must match or explicitly migrate on resume. */
  stageVersion: z.string(),
  /** Digest of the canonical redacted configuration used for the committed output. */
  configDigest: z.string(),
  /** Source snapshot and position that the next attempt must verify. */
  input: z.strictObject({
    /** Authoritative input identity. */
    sourceId: z.string(),
    /** Immutable source revision or content digest. */
    sourceVersion: z.string(),
    /** Adapter-owned position immediately after the committed batch. */
    position: z.string(),
  }),
  /** Confirmed per-sink results, retained to avoid replaying completed writes. */
  outputReceipts: z.array(z.strictObject({
    /** Destination adapter whose receipt contract applies. */
    sink: z.string(),
    /** Versioned destination identity. */
    target: z.string(),
    /** Durable acknowledgement or reference to its validated record. */
    receipt: z.string(),
    /** Output digest when the sink supports content reconciliation. */
    checksum: z.string().optional(),
  })),
  /** UTC time after all required output receipts were verified. */
  committedAt: z.iso.datetime(),
})
```

Commit order:

1. read batch.
2. transform.
3. write required output(s).
4. inspect receipts and reconcile batch identities.
5. atomically commit checkpoint.
6. release source/batch.

If the process dies after sink write but before checkpoint, replay occurs. Sinks need deterministic/version-aware idempotency. If checkpoint commits first, output can be permanently skipped; that ordering is invalid unless a stronger transaction spans both.

Resume preflight:

1. Load checkpoint and referenced receipts/artifacts.
2. Verify source identity/version and target still exist.
3. Verify stage/schema/config compatibility.
4. Validate last artifact/receipt/checksum.
5. Determine whether replay of the stage is safe.
6. Continue from the last committed position.
7. Reconcile before final completion.

## Multi-sink commit model

PostgreSQL, ClickHouse, Typesense, RDF/N-Triples/QLever, JSONL, and Parquet are separate commits unless proven otherwise. Track each sink:

```ts
/** Independent destination progress used by the run's completion predicate. */
const SinkSchema = z.strictObject({
  /** Destination identifier within this pipeline. */
  name: z.string(),
  /** True prevents run completion until this sink reconciles. */
  required: z.boolean(),
  /** Observed write state; complete requires a verified receipt. */
  state: z.enum(['pending', 'writing', 'complete', 'failed']),
  /** Schema/build version of the destination being written. */
  targetVersion: z.string(),
  /** Durable sink acknowledgement, absent before a confirmed commit. */
  receipt: z.string().optional(),
  /** Records accepted by this destination. */
  accepted: z.int().nonnegative(),
  /** Records whose per-item results require repair or an explicit policy. */
  rejected: z.int().nonnegative(),
  /** Failure classification; absent while no retry decision applies. */
  retryable: z.boolean().optional(),
})
```

Choose a policy:

- required all: run is incomplete until every required sink reconciles;
- optional degraded: run can complete but capability/failed sink stays visible with retry/operator action;
- staged authority then projections: authoritative load commits, run enters `projecting` until required projections complete;
- immutable build/cutover: build all versioned outputs, validate, then publish a final manifest/pointer.

Never print “complete” after a required sink error. Never use one global error count instead of per-stage/per-sink identity.

## Error and quarantine policy

Classify errors:

| Disposition | Use when | Durable evidence |
|---|---|---|
| retry item/batch | transient and replay-safe | identity, attempt, next time, safe cause code |
| quarantine | record invalid/unsupported but rest may proceed | raw identity, stage/version, safe issues, replay status |
| skip by policy | explicitly irrelevant | policy code and count |
| fail stage/run | contract/infrastructure/required sink compromised | last checkpoint, affected range, operator action |
| best-effort optional | non-required output | visible failed sink, retry/waive decision |

Broad `except Exception: pass` destroys the distinction. Cleaning failure followed by mapping can produce malformed downstream state; raw capture failure removes replay evidence; profile/Parquet/PostgreSQL failure can make the run incomplete. Decide each independently.

Do not include secrets or entire sensitive records in quarantine reasons. Store a safe raw-artifact reference and access-control classification.

## Configuration and capability model

Validate resolved pipeline configuration:

```yaml
pipeline:
  name: mediawiki-toys
  version: 3
  source:
    base_url: https://example.invalid/api.php
    page_size: 100
    rate_per_second: 1
    snapshot: revision-checkpoint
  execution:
    batch_size: 500
    concurrency: 4
    queue_capacity: 8
    item_timeout_ms: 30000
  artifacts:
    raw_required: true
    normalized_schema: toy.v3
  sinks:
    postgres: { required: true }
    typesense: { required: true, target: toys_v3 }
    parquet: { required: false }
```

Keep secret references out of manifests. Record a redacted resolved config digest. Distinguish unsupported capabilities from disabled ones and unavailable dependencies.

## Worker/runtime integration

Workers need:

- atomic lease/claim with owner and expiry;
- heartbeat for long batches;
- bounded attempt and backoff policy;
- idempotent stage/batch execution;
- acknowledgement only after commit receipt;
- dead-letter/quarantine and operator redrive;
- graceful shutdown: stop claiming, cancel/drain bounded work, release/expire leases;
- version compatibility between queued work and deployed worker;
- readiness that checks required store/schema/runtime.

If integrated with a workflow runtime, store stage/checkpoint facts in the chosen durable owner and use activities for side effects. Do not assume the runtime automatically makes an external bulk API, file append, or database write idempotent.

Choose the current activity/workflow package and selected history/dispatch owners for the recovery claim. In-memory replay can demonstrate instruction reuse; production persistence, atomic transitions, and cross-process recovery require their own implementations and executable evidence.

## Operational state and controls

Expose:

- run and stage state;
- last committed source/checkpoint;
- required/optional sink state;
- throughput, lag, retry/quarantine counts;
- current worker/lease and heartbeat;
- pause/cancel/retry/replay/repair actions;
- input/schema/config/runtime versions;
- links to safe artifacts and error summaries.

Cancellation is cooperative. Define whether current batch commits, rolls back, or is abandoned and replayed. Pause should stop new claims without losing committed progress. Replay should create a new run lineage or clearly record the relationship.

## Integration example

The complete path below freezes one source snapshot, commits each required
output, and only then publishes success. A retry starts from the last receipt
whose identity and version still match the source.

1. schedule/operator/API trigger.
2. create durable run and freeze source snapshot.
3. worker leases discover stage.
4. fetch page and commit raw artifact.
5. decode/normalize bounded batch.
6. write authority transaction plus change identities.
7. write versioned projection batches.
8. inspect per-item receipts.
9. commit checkpoint.
10. continue until the frozen source range is exhausted.
11. reconcile all required sinks.
12. publish complete manifest and run status.

## Failure and recovery

| Crash/failure window | Expected recovery |
|---|---|
| before run record | request may retry with idempotency key; no accepted claim |
| after run record before queue | reconciler enqueues visible orphan or marks failed |
| after raw capture before normalized output | replay parser from raw artifact |
| after sink write before checkpoint | replay same batch; sink returns already-applied/version wins |
| after checkpoint before acknowledgement | redelivery reads committed checkpoint and no-ops/continues |
| after one of several sinks | resume only incomplete sink from batch manifest |
| wait/cancel during batch | apply declared batch commit/abort policy and persist terminal state |
| new code sees old checkpoint | reject or run explicit migration/replay |
| required sink unavailable | remain incomplete with retry/backoff/operator visibility |
| optional sink waived | record operator/policy waiver; do not erase failure |

## Test matrix

Test:

- empty, one-item, batch edge, and input much larger than RAM;
- duplicate, out-of-order, late, malformed, and oversized source records;
- source pagination/revision changes and rate limiting;
- each stage schema/version/config mismatch;
- process loss before/after every receipt/checkpoint commit point;
- required and optional sink partial/batch failures;
- per-item bulk rejection;
- duplicate replay and old-version delivery;
- disk full, network timeout/reset, pool exhaustion, dependency restart;
- lease expiry, two workers, heartbeat loss, and redrive;
- cancellation/pause during fetch, transform, and sink write;
- graceful worker shutdown;
- quarantine access/redaction/replay;
- backfill racing live changes;
- final identity/count/hash/domain reconciliation;
- memory, file-descriptor, queue-depth, and latency limits.

## Executable verification

Use a disposable source fixture and real sink containers/services where feasible. Record a baseline run, kill the process at deterministic failpoints, restart, and compare authoritative/projection identities with the baseline. Require:

- no skipped committed input;
- no semantically duplicated effects;
- no final manifest before required sinks complete;
- bounded memory/concurrency;
- visible quarantines and failed optional sinks;
- safe cancellation/shutdown;
- successful targeted repair and full rebuild.

Run native queries against PostgreSQL/ClickHouse/Typesense/QLever and validate JSONL/Parquet manifests. Unit tests of a stage function are necessary but not sufficient.

## Deliberate exclusions

- Do not force Effect, Temporal, a queue, or a workflow engine for every pipeline.
- Do not call iterative code bounded if profiling/artifact writers retain all records.
- Do not advance checkpoints before required output receipts.
- Do not swallow required failures or collapse all sinks into one success bit.
- Do not promise exactly-once; prove idempotent/version-aware replay and reconciliation.
- Do not force Zod, LogTape, Drizzle, or particular sinks when the consumer selected alternatives.
- Do not treat a placeholder adapter/sink as implemented.
- Do not resume across incompatible code/schema/config silently.

## Sources and freshness

Public utility source: [`workflow`](https://github.com/okikio/utils/blob/32ecdf41cf9d29ea2cd0ffe2605f9199d4afa0a7/packages/workflow/mod.ts), [`streams`](https://github.com/okikio/utils/blob/32ecdf41cf9d29ea2cd0ffe2605f9199d4afa0a7/packages/streams/mod.ts) and [`storage`](https://github.com/okikio/utils/blob/32ecdf41cf9d29ea2cd0ffe2605f9199d4afa0a7/packages/storage/mod.ts). These provide focused contracts, not a universal pipeline commit protocol. Treat the stage, receipt and recovery examples as application design requirements. Test bounded memory and crash windows in the selected engine and runtime.
