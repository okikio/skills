# Trace CLI user flows and lifecycle

Browser, Common Crawl, WARC and domain examples; artifacts, lifetime, failure and verification.

Read the [guide index](../casebook.md) to select adjacent decisions. The
[shared quality contract](../../../../guides/software-quality.md) owns common engineering obligations.
Use the target project's current instructions and selected tools.

Read the [casebook scope](map.md#use-this-casebook) before adapting these
historical examples. Select [the library stack](../five-library-stack.md) for
shared handoffs and follow the current project's actual source and runtime.

## Trace: browser detect

Representative command:

```text
collector browser detect --route example.com --capture-profile max --wacz --out out/browser
```

Flow:

1. Parse browser options and the shared route, output, run, and logging terms.
2. Resolve and normalize the route URLs.
3. Build a sparse browser configuration patch.
4. Resolve that patch using the command's shared hook context.
5. Execute the browser project with the resolved configuration.
6. Perform optional discovery and the browser adapter's plan and collection phases.
7. Feed detection, facts, aggregates, derived values, and lead stages.
8. Commit the run summary, archive manifest, and optional WACZ artifact.
9. Publish the stable CLI result through the selected writer.

Key implementation details:

| Behavior | Implementation detail | Test idea |
|---|---|---|
| Host-only route convenience | browser route normalizer adds `https://` when no scheme exists | `example.com` becomes `https://example.com/` |
| Sparse route patch | routes assigned only when direct/file/stdin input exists | no route input preserves config routes |
| Max capture profile | `maxCaptureDefault()` fills discovery, WARC/WACZ, screenshots, CDP/storage/DNS/TLS/body policy | profile test asserts synthesized fields; normal omission test asserts absence |
| Headed flag | `--headed` maps to `headless: false` | absent headed does not patch headless |
| Output precedence | `resolveCliOutDir()` returns `out ?? outDir ?? default` | `--out` beats env/config `outDir` |
| Resume marker | existing `run.json` blocks unless resume/overwrite | subprocess or temp-dir test |
| WACZ dependency | WACZ requires WARC archive writer | WACZ enabled without archive throws |
| Archive profile | replay/analysis/forensic choose stage retention | WACZ package includes expected metadata set |

## Trace: Common Crawl detect

Representative command:

```text
collector commoncrawl detect --route https://example.com --crawls latest:2 --range-cache --out out/cc
```

Flow:

1. Parse Common Crawl options and route selection.
2. Build the sparse source patch and its named, latest, or range crawl selector.
3. Keep range-cache, network, and source overrides sparse during resolution.
4. Execute the resolved Common Crawl project.
5. Let the adapter query CDX and emit planning decisions.
6. Fetch ranges under the selected rate, retry, and cache policies.
7. Feed collected WARC units into the shared detection pipeline.
8. Summarize the planning and collection decisions.
9. Commit `run-summary.json` and publish the CLI result.

Key implementation details:

| Behavior | Implementation detail | Test idea |
|---|---|---|
| Multi-route output | explicit base plus route slug per route | two routes produce sibling subdirectories |
| Atomic crawl selector | `{ kind: "named" }`, `{ kind: "latest" }`, `{ kind: "range" }` replace each other | higher selector drops stale lower keys |
| Range cache tri-state | absent/true/false conflict handled by parser/schema | absent preserves config; negative flag sets false |
| Serialized range safety | range concurrency constrained until dedicated bounded parallel tests exist | invalid higher value errors with actionable message |
| Retry policy | 429/503/network retry with bounded delay and cap | retry-policy unit tests for Retry-After and max delay |
| Stage-derived summary | CDX decision summary is computed from stage lines | enqueue/reject/alias counts match stage fixtures |

## Trace: local WARC detect

Representative command:

```text
collector warc detect --warc ./capture.warc.gz --route https://example.com --out out/warc
```

Flow:

1. Parse WARC options and the shared route, output, run, and logging terms.
2. Require one WARC route URL and reject multiple routes.
3. Build and resolve the sparse WARC configuration patch.
4. Prepare the owned output directory and obtain the adapter plan.
5. Stream WARC records, resources, and observations through their declared stages.
6. Feed the shared detector and fact pipeline.
7. Complete the finalization audit, run summary, and CLI result.

Key implementation details:

| Behavior | Implementation detail | Test idea |
|---|---|---|
| Single route | WARC route helper rejects more than one route | route list with two URLs throws source-specific message |
| Marker conflict | existing `run-summary.json` blocks unless overwrite | temp output dir conflict test |
| Source terminology | WARC stages are written before detector observations | stage fixture includes source and detect layers |
| Worker lifecycle | detection worker pool closes in `finally` | failing adapter still closes workers |
| Resource records | browser-generated WARC resource records may be parsed separately from HTTP responses | readback test counts record types |

## Trace: domains verify

Representative command:

```text
collector domains verify --input domains.txt --audit --output accepted.txt --retry-output retry.txt
```

Flow:

1. Parse the domain-verification command and build its sparse source patch.
2. Resolve the patch and execute the domain-verification operation.
3. Stream input records through bounded verification.
4. Classify DNS and HTTP outcomes as accepted, retryable, or rejected.
5. Commit accepted records, routes, retry records, audit data, and summary outputs.
6. Emit the declared domain-verification and summary stages.
7. Publish the CLI summary result.

Key implementation details:

| Behavior | Implementation detail | Test idea |
|---|---|---|
| Direct input selects output root | input or explicit output files cause source/project outDir assignment | adapter test for input-only and output-only |
| `--no-www` | maps to `tryWww: false` | absence preserves config; flag disables www attempt |
| Window/concurrency relation | schema rejects window smaller than concurrency | domain config test |
| Retry classification | temporary DNS, timeout, invalid status, 5xx-like outcomes can be retryable | DNS/HTTP unit tests |
| Retry file semantics | retry output contains retryable inputs, not all rejects | run test with accepted/rejected/retry rows |
| Audit mode | writes per-domain stage records and summary | audit path and stage counts asserted |

## Stage, artifact, result, and diagnostic routes

Three channels stay separate:

```text
stable result:       requested stdout/destination bytes
operational logs:    stderr or diagnostic sinks
artifacts/stages:    typed durable files, archives, checkpoints, summaries
```

Stage writer contract:

```ts
/** Owned stage stream; successful writes and flushes follow the selected storage contract. */
export interface StageWriter {
  /** Validates and queues one stage record in that stage's sequence order. */
  write(stage: StageName, data: StageRecordInput): Promise<void>;
  /** Waits for queued writes and rejects if any required write failed. */
  flush(): Promise<void>;
  /** Returns retained diagnostic records when this writer has an in-memory view. */
  snapshot(stage: StageName): readonly StageLine[] | undefined;
  /** Reports the destination owned by this stage, not proof that it was committed. */
  pathFor(stage: StageName): string;
  /** Returns completed record counts used after flush when producing the summary. */
  counts(): Readonly<Record<string, number>>;
}
```

The application-owned `StageSchema` validates this envelope and dispatches
`data` to the schema registered for `stage` before publication:

```ts
const line = StageSchema.parse({
  /** Persisted envelope format version. */
  schemaVersion: 1,
  /** Run identity shared by its committed stage records. */
  runId,
  /** Registered stage whose schema owns data validation. */
  stage,
  /** Monotonic position within this stage's stream. */
  seq,
  /** Normalized target associated with this record. */
  target,
  /** Stage-specific JSON payload, validated before serialization. */
  data,
  /** UTC timestamp recorded by the writer. */
  writtenAt,
});
```

Rules:

- durable stage JSONL is written by the stage writer, not by arbitrary log calls;
- known payloads use stage-specific Zod schemas;
- unknown payloads must still be JSON-compatible;
- `Date` values serialize to ISO strings;
- `undefined` object fields are dropped;
- raw `ArrayBuffer` or typed-array payloads are rejected;
- binary evidence belongs in WARC/WACZ/artifact storage with digest, byte count,
  and path/reference in the stage line;
- LogTape may mirror the validated stage line under a structured property, but
  that mirror is not the durable source of truth.

Result/diagnostic rules:

- stable JSON output must not contain pretty diagnostics, colors, timestamps, or
  category labels;
- diagnostics must not go to stdout in machine-result mode;
- route-specific redaction must happen before rendering when required;
- pre-handler failures recover only raw logging controls and must leave stdout
  empty unless the command explicitly requested a result.

## Lifecycle, concurrency, cancellation, and cleanup

Target lifecycle:

The composition root owns one cancellation tree and passes its signal through
the invocation resource to HTTP, browser, worker, and queue operations. The first
interrupt requests cooperative shutdown. A second interrupt can force
termination under the documented escalation policy. Cooperative shutdown drains
or aborts stage, diagnostic, and artifact writers before returning the stable
cancellation status; forced termination cannot promise the same cleanup.

Illustrated behaviors to check in the active repository:

| Area | Behavior | Guardrail |
|---|---|---|
| Source run signal | WARC/Common Crawl/browser runs create an `AbortController` internally | Do not claim process-level cancellation until a root signal handler is traced and subprocess-tested |
| Browser route queue | `runBoundedQueue()` limits active routes and stops taking new work when `shouldStop()` is true | active work must also observe the signal |
| Ordered map helper | `mapBoundedAsyncOrdered()` permits concurrent transforms but yields in input order with bounded reorder window | stalled early item can apply backpressure after window fills |
| Detection worker pool | workers compile registry once and process whole observation batches | close in `finally`; fail queued/pending tasks if worker fails |
| Stage writer | per-stage promise queue serializes append order | always `flush()` before summary trust or process exit |
| Diagnostics sink | JSONL writes are queued and reset flushes high-volume buffers | avoid reconfiguring LogTape while active work may still log |
| Browser archive | archive closes on success and in error catch; WACZ packaging reads closed WARC output | close before packaging and verify WACZ readback when claiming replay support |
| Output overwrite | browser uses `run.json`; WARC/Common Crawl use `run-summary.json` marker | destructive overwrite must be explicit and scoped |

## Verification matrix

| Behavior | Evidence target |
|---|---|
| Static command reachability | installed/compiled executable reaches every registered command and generated help |
| Help-only defaults | parser docs show default; parse output omits the value |
| Sparse adapters | adapter tests assert omitted options do not enter patch |
| Profile expansion | browser max profile tests assert only documented policy-implied fields |
| Alias precedence | route/output/log aliases map to one canonical field and provenance path |
| c12 loader semantics | real config fixtures cover `extends`, env branch, JS/TS factory, malformed export |
| App merge semantics | unit tests cover high-to-low caller order, low-to-high evaluation, arrays, operations, atomic unions, immutability |
| Zod final defaults | sparse patch parse has no complete defaults; complete schema parse does |
| Provenance | env/config/default/explicit CLI/equal-value overlay cases are all tested |
| Result isolation | stdout, stderr, diagnostic file, and result string are separately asserted |
| Redaction/exposure | verified secrets are hidden before rendering on applicable routes, while required diagnostic evidence remains visible |
| Stage writer | seq, queue ordering, known schemas, JSON fallback, binary rejection, noop snapshot, counts, flush |
| Browser source | discovery, resume, overwrite, WARC, WACZ, screenshots, failed route stages |
| Common Crawl source | CDX query/page/row/decision stages, retry stages, rate limiter, range cache, summary counts |
| WARC source | single route, record/resource classification, worker close, output marker |
| Domains source | accepted/routes/retry outputs, audit stages, retry classifications, summary file |
| Cancellation | subprocess sends interrupt and checks active work stops, resources flush, exit class is stable |
| Command-language compatibility | long names, aliases, hidden aliases, suggestions, help, completion, and man surfaces stay consistent |
| Interaction safety | `--no-input`, CI/non-TTY, prompts, and missing required values never hang |
| Dangerous operations | dry-run emits executor plan; `--force` and `--confirm=<target>` gates match risk |
| Standard streams | `-` maps to stdin/stdout only for file-like fields; required piped input fails fast on TTY |
| Secrets | argv/env snapshots, config views, URLs, diagnostics, support bundles, and results redact references/values |
| Pager policy | pager activates only for long human TTY output and never for JSON/JSONL/redirected stdout/CI |
| Config edits | target, diff, dry-run, consent, atomic write, and authored-schema validation are all covered |
| Checkpoints/resume | interrupted runs reconcile state, reject incompatible fingerprints, and resume idempotent units |
| Telemetry consent | remote sinks are disabled by default, revocable, redacted, and non-blocking |
| Installed shape | compiled/packed artifact reaches commands, assets, workers, config loading, help, and uninstall/path inspection |

## Failure signatures

| Symptom | Likely ownership bug |
|---|---|
| Config value ignored when CLI flag omitted | parser default polluted sparse patch |
| Help default appears in dry-run patch | documented default was implemented as executable source value |
| Dynamic config factory executes twice | source context and handler both call full resolver |
| `extends` is rejected | strict runtime validation ran inside c12 loading |
| `$append` merges into `$append` object | c12/app merger distinction or standalone operation lowering is missing |
| Plain arrays concatenate | default defu behavior leaked past app merger policy |
| Common Crawl range selector keeps stale named selector fields | atomic union path was not handled |
| Equal CLI/config value loses config provenance | provenance inferred from final value only |
| `config explain` shows only static precedence | resolver did not retain field decisions and shadowed values |
| JSON stdout contains warning text | The result writer and diagnostic routes share stdout |
| A result that should hide a secret leaks it | result policy ran after the object was flattened/stringified, or the route inherited the wrong exposure policy |
| Stage JSONL contains bytes | artifact writer was bypassed |
| WACZ exists but replay fails | package structure was validated without URL-targeted WARC/CDX readback |
| `Ctrl-C` does not stop work | AbortSignal type exists but is not connected to process and active operations |
| Retry file contains all rejects | domain retry classification collapsed retry and terminal rejection |
| Raising Common Crawl concurrency passes type-check | service-safety policy lacks behavior tests |
| Source command works from source but not binary | dynamic command discovery or assets are invisible to bundler/compiler |
| `--no-input` still prompts | prompt adapter bypasses interaction policy or TTY/CI gate |
| Severe destructive command accepts `--force` alone | risk policy collapsed moderate and severe operations |
| Dry-run summary differs from execution | dry-run renderer builds an approximate explanation instead of executor `OperationPlanSchema` |
| `-` creates a file named `-` unexpectedly | endpoint parser did not map standard-stream sentinel contextually |
| Secret appears in shell history or support bundle | CLI accepted secret value directly or stringified before redaction |
| JSON output opens in pager | pager attached to stdout/result route without output-mode and TTY checks |
| Config edit rewrites unrelated formatting | editor ignored format-preserving adapter or broad formatted authored config |
| Resume corrupts output after argument change | checkpoint lacks normalized request fingerprint/precondition check |
| Telemetry failure changes exit code | remote diagnostic/product sink is on critical execution path |
| Uninstall docs miss user state/cache paths | distribution contract lacks owned-path inventory command |

## Sources and freshness

- Historical source scope: CLI and configuration reviews from 2026-07-22,
  adapted into anonymized examples of Optique 1.2 integration, c12 merge policy,
  LogTape routing, artifact writers, source work, and Zod defaults.
- Portable contract guidance: [architecture](../architecture.md),
  [configuration](../config.md), and the
  [CLI policy audit](../../../../guides/cli-guidelines-audit-and-expansion.md).
- Verify installed package exports, lockfile versions, active consumers, and
  executed tests before adopting an example. These traces do not establish
  current maintained APIs or successful execution in another repository.
