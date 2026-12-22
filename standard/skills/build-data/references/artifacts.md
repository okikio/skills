# Data artifacts, manifests, and staging

Use this reference when a pipeline writes JSONL, Parquet, RDF, CSV, snapshots, profiles, or other files that must survive process loss or feed another system. A file extension is not a contract. The artifact contract includes identity, schema, commit protocol, provenance, reader compatibility, retention, and recovery.

## Contents

- Authority and lifecycle
- Artifact identity and directory layout
- JSONL contracts
- Parquet contracts
- Raw evidence and derived records
- Completion manifests
- Atomic publication and resume
- Configuration model
- Integration sequence
- Failure and recovery
- Test matrix
- Executable verification
- Deliberate exclusions
- Sources and freshness

## Authority and lifecycle

Classify every artifact before choosing its format:

| Class | Authority | Required recovery path |
|---|---|---|
| Raw capture | Immutable evidence of what a source returned | Reparse with a newer parser without refetching |
| Normalized staging | Derived, versioned interchange | Regenerate from raw capture and parser version |
| Transfer artifact | Contract between independently deployed systems | Compatibility test with every supported reader |
| Checkpoint | Authority for committed progress only | Reject or migrate incompatible state |
| Projection input | Rebuild source for a search, graph, or analytical sink | Replay deterministically and reconcile |
| Report/export | User-facing result | Reproduce from named source and query versions where required |

Do not let a convenient staging file silently become the source of truth. Record which upstream object, transaction, or retrieval produced it and whether it is replaceable.

A pipeline may write raw captures, staging JSONL, Parquet, RDF, search documents, profiles and run state. If these writes are independent, a later failure can leave a partial output set. A manifest must identify which outputs committed; a count or a daily append-only filename cannot establish that relationship.

## Artifact identity and directory layout

An artifact identity should be stable enough to answer “is this the same input and transformation?” without trusting a filename:

```ts
/** Provenance and content identity validated before an artifact is published. */
const ArtifactSchema = z.strictObject({
  /** Run that produced this immutable artifact. */
  runId: z.string(),
  /** Stable identity used by manifests and retry reconciliation. */
  artifactId: z.string(),
  /** Recovery role; a normalized artifact is derived rather than raw authority. */
  kind: z.enum(['raw', 'normalized', 'checkpoint', 'projection-input', 'export']),
  /** Source observation from which the artifact can be traced or rebuilt. */
  source: z.strictObject({
    /** Provider or system that owns the observed object. */
    system: z.string(),
    /** Object identity within that source system. */
    objectId: z.string(),
    /** Source revision when the provider exposes one; absent is not proof of immutability. */
    version: z.string().optional(),
    /** Provider ETag, retained with its provider-defined semantics. */
    etag: z.string().optional(),
    /** UTC instant at which the source observation was captured. */
    retrievedAt: z.iso.datetime(),
  }),
  /** Reader contract required to decode the artifact bytes. */
  schema: z.strictObject({
    /** Stable format/domain schema name. */
    name: z.string(),
    /** Version that selects a supported decoder or explicit migration. */
    version: z.string(),
  }),
  /** Transformation identity needed to reproduce the artifact. */
  producer: z.strictObject({
    /** Program or stage that wrote the artifact. */
    name: z.string(),
    /** Code version used for this output. */
    version: z.string(),
    /** Digest of the redacted, canonical transformation configuration. */
    configDigest: z.string(),
  }),
  /** Measurements of the exact stored bytes, after compression if enabled. */
  content: z.strictObject({
    /** Lowercase SHA-256 digest used to detect missing or changed bytes. */
    sha256: z.string().regex(/^[a-f0-9]{64}$/),
    /** Stored byte length, distinct from decompressed size. */
    bytes: z.int().nonnegative(),
    /** Logical record count when the format supplies one; zero means empty. */
    records: z.int().nonnegative().optional(),
  }),
})

/** Artifact identity inferred from its executable publication contract. */
type ArtifactType = z.output<typeof ArtifactSchema>
```

Prefer run-isolated directories over date-only append targets:

```text
artifacts/
  mediawiki/
    2026-07-17T142233Z_01J.../
      raw/
      normalized/
      rejected/
      profile/
      manifest.in-progress.json
      manifest.json
```

A date is not a run identity. Two retries on the same date must not ambiguously append into one logical artifact unless the append log has its own transactional framing and committed offsets.

## JSONL contracts

JSONL is useful for line-oriented replay, streaming exchange, and append-only evidence. Define all of these:

- UTF-8 encoding and exactly one serialized JSON value per terminated line;
- object envelope and schema version per record or per artifact manifest;
- whether blank lines are forbidden, ignored, or meaningful;
- maximum line size and decompression limits;
- ordering and duplicate rules;
- newline and control-character handling through the JSON serializer, never manual interpolation;
- compression format and whether concatenated compressed members are supported;
- corrupt/truncated final-line policy;
- committed byte offset or record identity used for resume;
- file checksum and, for append logs, segment checksums.

Use an envelope when provenance or multiple record types must travel with each item:

```json
{"schema":"mediawiki.toy.normalized","version":2,"record_id":"tfwiki:123:456","source":{"page_id":123,"revision_id":456},"data":{"name":"Example"}}
```

Do not infer a production table schema from the first sample of JSONL records. Later records can contain different fields, types or nested values. Use an explicit schema, code-owned identifiers, typed conversion, a rejected-record channel and count/hash reconciliation. Never hide rejected JSON or interpolate untrusted table and column names.

## Parquet contracts

Parquet is useful for typed columnar batches, analytical staging, and interoperability. Specify:

- explicit Arrow/Parquet schema rather than relying on whichever records appear first;
- nullability and distinction between absent, null, empty, and defaulted values;
- logical types for timestamps, dates, decimals, UUID-like values, and nested fields;
- timestamp unit and timezone semantics;
- decimal precision and scale;
- dictionary encoding choices for bounded-cardinality fields;
- compression codec and supported reader versions;
- target row-group size based on scan and memory behavior;
- partition keys based on common pruning, without creating tiny partitions;
- field-add, field-remove, rename, widening, and incompatible-change policy;
- empty artifact behavior and whether an empty schema is valid.

A writer that calls `list(records)` materializes the whole input even when its caller passes an iterator. Use an explicitly bounded writer, such as `ParquetWriter`, and flush record batches within the chosen memory budget:

```py
writer = pq.ParquetWriter(temp_path, declared_schema, compression="zstd")
try:
    # The source adapter rejects oversized records before this row-count batcher.
    for batch in bounded_batches(records, 10_000):
        table = pa.Table.from_pylist(batch, schema=declared_schema)
        writer.write_table(table, row_group_size=10_000)
finally:
    writer.close()
```

`bounded_batches` is an application-owned iterator. A row-count limit alone
does not bound bytes: set a maximum record size and a batch byte budget in the
source adapter as well. Validate the resulting metadata and read it with every
supported consumer. A successful writer call does not prove schema compatibility.

## Raw evidence and derived records

Raw capture should preserve enough context to replay and audit:

- retrieval timestamp and source endpoint;
- source object identity, revision, ETag, cursor, or version;
- request parameters that affect the response;
- response status and relevant headers;
- content digest and byte count;
- license, privacy, retention, and redaction classification;
- collection error if no payload was obtained.

Normalized records should add:

- deterministic record identity;
- parser, cleaner, mapper, ontology, and schema versions;
- raw artifact and source-object references;
- normalization warnings and rejected-field reasons;
- event time separately from processing time;
- transformation configuration digest.

Never overwrite raw capture during normalization. Never call a normalized field “source” if it actually identifies the parser or current website.

## Completion manifests

The manifest is the durable statement of what committed. A useful model is:

```ts
/** Durable publication record; the publisher also enforces state-transition rules. */
const ManifestSchema = z.strictObject({
  /** Manifest decoder version, independent of individual artifact schemas. */
  schemaVersion: z.literal(1),
  /** Run whose stages and required sinks must reconcile before completion. */
  runId: z.string(),
  /** Complete is published only after all required output receipts are verified. */
  state: z.enum(['in-progress', 'complete', 'failed', 'cancelled']),
  /** UTC start time of this run. */
  startedAt: z.iso.datetime(),
  /** UTC terminal time; absent while the run remains in progress. */
  finishedAt: z.iso.datetime().optional(),
  /** Immutable input identities that make replay reproducible. */
  inputs: z.array(ArtifactSchema),
  /** Independent stage progress, including rejected records and committed outputs. */
  stages: z.array(z.strictObject({
    /** Stable stage identifier within the pipeline. */
    name: z.string(),
    /** Transformation version that must match or migrate a resumed checkpoint. */
    version: z.string(),
    /** Stage outcome; skipped requires an explicit policy outside this shape. */
    state: z.enum(['pending', 'running', 'complete', 'failed', 'skipped']),
    /** Last committed source position; absent before the first durable output. */
    checkpoint: z.strictObject({
      /** Source identity checked before the stored position can be reused. */
      inputIdentity: z.string(),
      /** Opaque position interpreted by the source adapter, not a guessed line count. */
      committedOffset: z.string(),
    }).optional(),
    /** Published output identities, never temporary or partially written files. */
    outputs: z.array(ArtifactSchema),
    /** Records accepted by this stage. */
    accepted: z.int().nonnegative(),
    /** Records retained in the rejected-record channel. */
    rejected: z.int().nonnegative(),
    /** Recorded processing failures; detailed identities remain in stage evidence. */
    errors: z.int().nonnegative(),
  })),
  /** Per-sink commit evidence rather than one ambiguous global success flag. */
  sinks: z.array(z.strictObject({
    /** Destination identifier whose adapter owns the receipt schema. */
    name: z.string(),
    /** True means the run cannot complete while this sink remains incomplete. */
    required: z.boolean(),
    /** Confirmed write outcome after inspecting the destination's receipt. */
    state: z.enum(['pending', 'complete', 'failed']),
    /** Adapter-validated receipt; use a discriminated schema in the real sink registry. */
    receipt: z.record(z.string(), z.unknown()).optional(),
  })),
})

/** Manifest fields inferred from the schema instead of a parallel interface. */
type ManifestType = z.output<typeof ManifestSchema>
```

Counts alone are not completion evidence. Include output identity, checksum, schema version, and sink receipt/checkpoint. A global `errors: 3` does not reveal which records failed, whether a required sink failed, or whether retry is safe.

## Atomic publication and resume

For local filesystems:

1. Write to a run-scoped temporary path on the same filesystem.
2. Flush the application writer.
3. Close it and fsync the file when durability requires it.
4. Validate content, counts, and checksum.
5. Atomically rename to the final artifact path.
6. Atomically publish the final manifest last.

For object storage, a rename may be copy-plus-delete and not atomic. Write immutable content-addressed or run-scoped objects and publish a small final manifest/pointer after validation. Readers only consume objects named by a complete manifest.

A checkpoint must describe committed output. Advancing the input cursor before the file segment or sink batch commits can lose data. Advancing it afterward may replay the last unit after a crash, so the sink must accept deterministic identities or another idempotency mechanism.

On resume:

- verify input identity and producer/schema/config versions;
- validate the last committed artifact segment and checksum;
- reject ambiguous or incompatible checkpoints;
- replay from the last committed checkpoint;
- reconcile outputs before marking the resumed run complete.

## Configuration model

Keep artifact configuration explicit and validated. The consumer may choose Zod, Standard Schema, Effect Config, Pydantic, or another owner; this reference does not require one validator.

```yaml
artifacts:
  # Owned output root; resolve it against the configuration file's directory.
  root: ./var/artifacts
  # Generate once for a new run; resume uses its persisted identity.
  runId: auto
  raw:
    # Retention period for raw evidence, measured in days.
    retainDays: 90
    # Compression applied by the raw-artifact writer.
    compression: gzip
  jsonl:
    # Record contract and decoder version published in the manifest.
    schema: mediawiki.toy.normalized
    version: 2
    # Maximum UTF-8 bytes per encoded record, excluding its trailing newline.
    maxLineBytes: 1048576
  parquet:
    # Columnar compression codec selected by the Parquet writer.
    compression: zstd
    # Row count target; the writer also needs a separate byte budget.
    rowsPerGroup: 10000
    # Arrow schema resolved relative to the configuration file.
    schemaFile: schemas/toy.arrow.json
  publication:
    # This example permits buffered writes; enable fsync when durability requires it.
    requiredFsync: false
    # Decoder version for the complete publication manifest.
    manifestVersion: 1
```

Record the resolved configuration digest in the manifest. Redact secrets before recording configuration.

## Integration sequence

1. discover source version.
2. create run identity and in-progress manifest.
3. capture immutable raw evidence.
4. validate/decode into bounded batches.
5. normalize with explicit schema and provenance.
6. quarantine rejected records.
7. write staged temporary artifacts.
8. close, validate, checksum, and publish artifacts.
9. commit sink receipts and checkpoints.
10. publish final complete manifest.

If a downstream Typesense, QLever, ClickHouse, or PostgreSQL load is required, the manifest remains incomplete until the required sink receipt and reconciliation succeed.

## Failure and recovery

| Failure | Unsafe behavior | Recovery contract |
|---|---|---|
| Process dies mid-JSONL line | Append from attempted input offset | Truncate/discard uncommitted segment and resume from committed identity |
| Parquet writer dies before footer | Publish unreadable file | Keep temporary name; final manifest never references it |
| Schema changes during retry | Coerce old checkpoint silently | Reject or run a named checkpoint/schema migration |
| Invalid source record | Broad catch and continue | Quarantine raw identity, safe reason, stage, and retry disposition |
| Optional profile fails | Hide failure in global success | Mark optional stage failed and keep run complete only by explicit policy |
| Required projection load fails | Print error then “complete” | Keep run incomplete and persist retryable sink state |
| Daily file already exists | Append another run ambiguously | Use run identity or an append-log segment protocol |
| Checksum mismatch | Reprocess downstream anyway | Quarantine artifact and rebuild from its authoritative input |

## Test matrix

Test at least:

- zero records, one record, and a batch limit plus one;
- embedded newlines, Unicode normalization, very large values, and invalid encoding;
- truncated JSONL final line and corrupt middle line;
- stable Parquet schema with all-null early batches;
- decimals, timestamps, nested values, and reader round trips;
- process interruption before close, after close, before rename, and before manifest publication;
- duplicate delivery and replay of the last committed batch;
- schema/config/source-version mismatch on resume;
- required versus optional sink failure;
- disk full, permission denied, and object-store timeout;
- memory ceiling against a synthetic source larger than RAM;
- artifact retention without deleting objects still named by a live manifest.

## Executable verification

Adapt commands to the repository and installed tools:

```bash
jq -c . artifacts/run/normalized/*.jsonl >/dev/null
wc -l artifacts/run/normalized/*.jsonl
sha256sum -c artifacts/run/checksums.sha256
```

Use PyArrow or the chosen reader to assert the declared schema, row groups, counts, statistics, and a full scan of test artifacts. Then run the real downstream loader against a disposable store and compare accepted, rejected, and projected identities with the final manifest.

Verification is incomplete until an interruption test proves that no final manifest names a partial file and resume does not skip a committed record.

## Deliberate exclusions

- Do not require JSONL or Parquet when a database transaction or object is the actual appropriate commit mechanism.
- Do not prescribe Zod, LogTape, Effect, Python, Deno, or a particular storage provider. Preserve the consumer's chosen schema, logging, runtime, and storage owners.
- Do not infer schema from sample records for a production load.
- Do not treat a date-based filename, file existence, or non-zero size as identity or completion.
- Do not swallow required-stage errors to keep a batch moving.
- Do not promise exactly-once processing from a checkpoint alone.
- Do not publish temporary or partially validated artifacts.

## Sources and freshness

Primary format references: [Apache Parquet](https://parquet.apache.org/docs/) and [PyArrow ParquetWriter](https://arrow.apache.org/docs/python/generated/pyarrow.parquet.ParquetWriter.html). Artifact identity, publication and recovery are application design obligations. Confirm the actual writer and storage provider's atomicity, consistency and durability contract at the installed version, then test interruption and reconciliation.
