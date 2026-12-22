# Application composition over libraries

Ownership map, composition roots, use cases, observable stages and runtime scope.

Read the [guide index](../library-first-architecture-guidebook.md) to select adjacent decisions. The
[shared quality contract](../software-quality.md) owns common engineering obligations.
Use the target project's current instructions and selected tools.

Read the [programming model and acceptance criteria](model.md) first. Adapt the
examples to the actual consumer, dependency graph and resource owners.

## Recommended architecture

### Package and ownership map

```text
@example/analysis-kernel
  pure or controlled data transforms
  detector compilation and indexes
  batch evaluation
  fact aggregation
  no config discovery
  no process globals
  no terminal output

@example/analysis
  named use cases
  request/result/failure/event contracts
  bounded async batch pipelines
  cancellation
  checkpoint protocol

@example/browser
  browser acquisition and pooling
  disposable leases
  browser-specific collection and verification
  observation batch production

@example/warc
  WARC/WACZ reading and writing
  byte streams
  archive-specific resources
  normalized observation production

@example/config
  c12 loading
  application-specific defu merger
  schemas, defaults, and transforms
  provenance and explanation

@example/checkpoints
  checkpoint schemas and compatibility
  unstorage adapters for suitable use cases
  database adapters for stronger guarantees

@example/observability
  LogTape category conventions
  domain-event-to-log adapters
  redaction helpers
  no global sink configuration

@example/cli
  Optique grammar
  early help/version/completion paths
  config source composition
  LogTape configuration
  terminal and machine renderers
  root cancellation
  exit mapping
```

Architectural boundaries may begin as modules. Promote them to packages when dependency graph, runtime target, release cadence, or independent consumption justifies it.

### The composition root

The executable parses arguments before opening application resources. Optique's
`run` function from `@optique/run` returns the parsed value; help and parse errors
use its process integration. It does not call an application `run` option.
See the [official runner contract](https://optique.dev/concepts/runners).

The `@example/` modules below illustrate application-owned contracts. Their
factories, parser, output adapter and imported domain types belong to this
fictional application; they are not additional Optique or LogTape APIs.

```ts
import { getLogger } from "@logtape/logtape";
import { run } from "@optique/run";
import * as analysis from "@example/analysis";
import * as collection from "@example/browser";
import * as configuration from "@example/config";

/**
 * Compose one invocation and close its resources before returning an exit code.
 * Parser help and failures occur before this operation acquires application state.
 */
async function main(parsed: ParsedType): Promise<number> {
  const config = await configuration.resolve(parsed);
  await using resources = new AsyncDisposableStack();

  resources.use(await loggingScope.open(config.logging));
  const controller = resources.use(cancellation.install());
  const browser = resources.use(await collection.create(config.browser));
  const operation = analysis.create({
    collect: browser.collect.bind(browser),
    detect: detection.detect,
    persist: repository.persist.bind(repository),
  });

  try {
    const result = await operation.run(config.request, { signal: controller.signal });
    await output.result(result, config.output);
    return 0;
  } catch (error) {
    return await output.failure(error, getLogger(["example", "cli"]));
  }
}

const parsed = await run(parser, { programName: "analyzer" });
const exitCode = await main(parsed);
Deno.exit(exitCode);
```

The resource stack closes the browser before removing cancellation hooks and
flushing logging. Acquisition failures close resources already registered.
The final process exit occurs only after the invocation's disposers finish.
An acquisition or cleanup failure rejects `main`; the executable's top-level
failure policy must retain that error instead of reporting a successful exit.

### Named use-case contract

The request and result are serialized contracts. The referenced policy, summary
and artifact schemas are owned by those domains. Options carry live behavior,
so they use an interface instead of a runtime schema.

```ts
/** Validate one analysis request before any targets are admitted. */
export const RequestSchema = z.strictObject({
  /** Domain names selected for this invocation. */
  domains: z.array(z.string()),
  /** Admission, concurrency and buffering limits for this request. */
  policy: PolicySchema,
});

/** Accepted request with the domain policy already validated. */
export type RequestType = z.output<typeof RequestSchema>;

/** Live controls borrowed only for the duration of one invocation. */
export interface Options {
  /** Requests cancellation of active work; cleanup still completes before settlement. */
  readonly signal?: AbortSignal;
  /** Awaited event observer; rejection fails the invocation and triggers cleanup. */
  readonly onEvent?: (event: EventType) => void | Promise<void>;
}

/** Validate terminal output before exposing or persisting it. */
export const ResultSchema = z.strictObject({
  /** Analysis history identity used to correlate events and checkpoints. */
  runId: z.string(),
  /** Completed target counts and failures according to the summary contract. */
  summary: SummarySchema,
  /** Committed artifacts available to downstream consumers. */
  artifacts: z.array(ArtifactSchema),
});

/** Accepted terminal output; completion does not imply every target succeeded. */
export type ResultType = z.output<typeof ResultSchema>;

/** A use case composed from borrowed capabilities, without application configuration. */
export interface Analysis {
  /** Complete one request, including owned-resource cleanup, before settling. */
  run(request: RequestType, options?: Options): Promise<ResultType>;
}

/** Compose an analysis operation; the caller retains ownership of each capability. */
export declare function create(capabilities: AnalysisCapabilities): Analysis;
```

Lower-level batch APIs remain separately importable where needed.

### Demote stages to observable state

Stages can remain useful as:

- progress event names;
- checkpoint identifiers;
- audit timeline entries;
- operator status;
- performance measurement spans;
- artifact metadata.

They should not automatically be the package decomposition or universal execution interface.

```ts
/** Observable phase of analysis; it does not select the implementation to execute. */
export type StageType =
  | "acquire"
  | "collect"
  | "verify"
  | "detect"
  | "resolve"
  | "persist";
```

```text
better
  domain operations drive execution
  stage events describe execution

worse
  generic stage objects own all execution
```

### Avoid a universal runtime package

A broad runtime tends to accumulate:

- configuration;
- logging;
- signals;
- queues;
- browser pools;
- workers;
- repositories;
- artifact writers;
- metrics;
- cleanup;
- stage state.

Every function then accepts the whole world. This counterexample hides the
capabilities each operation actually needs:

```ts example=counterexample
runBrowserAnalysis(runtime, input);
resolveFacts(runtime, input);
writeArchive(runtime, input);
```

This increases mental cost, dependency retention, and temporal coupling.

Use focused resource scopes and capability records instead. A runtime package is justified only when the runtime protocol itself is an independently useful product with a precise contract.

