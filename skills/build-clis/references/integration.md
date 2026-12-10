# CLI integration sequences

## Contents

- [Composition invariants](#composition-invariants)
- [Five-library execution graph](#five-library-execution-graph)
- [Normal command execution](#normal-command-execution)
- [Bootstrap failure](#bootstrap-failure)
- [Configuration explanation](#configuration-explanation)
- [Machine-readable streaming result](#machine-readable-streaming-result)
- [Interactive configuration initialization](#interactive-configuration-initialization)
- [Long-running recoverable command](#long-running-recoverable-command)
- [Durable workflow client](#durable-workflow-client)
- [Project mutation command](#project-mutation-command)
- [Completion and manual generation](#completion-and-manual-generation)
- [Release sequence](#release-sequence)
- [Cross-cutting verification](#cross-cutting-verification)
- [Sources and freshness](#sources-and-freshness)

## Composition invariants

Keep these invariants across every sequence:

1. parse early controls before loading fallible domain configuration;
2. evaluate each external source once;
3. preserve sparse values until precedence resolution finishes;
4. validate the complete request before harmful work;
5. inject capabilities and one abort signal into portable handlers;
6. keep stable results and diagnostics on separate routes, with observed write
   success when output publication determines the exit status;
7. persist durable artifacts through typed writers/stores, not log sinks;
8. render one public failure at one error mapper;
9. flush/close owned resources before returning an exit status;
10. verify the exact installed invocation path.

## Five-library execution graph

When Optique, c12, defu, LogTape, and Zod are all present, the intended graph is:

| Owner | Responsibility |
| --- | --- |
| Optique | Token grammar, help, suggestions, completion, manuals, and sparse CLI values |
| c12 with a loader-aware merger | Config discovery, formats, inheritance, environment branches, and factories |
| Application resolver | Precedence, arrays, operations, atomic unions, and sparse patch validation |
| Zod runtime schema | Defaults and transformations after source resolution |
| Invocation hook resource | One resolved config snapshot and logger passed to the handler |
| Result writer | Redacted result bytes, awaited completion, and observable failures |
| Selected LogTape configuration | Diagnostic routes, bootstrap failures, redaction, and sink disposal |

Do not collapse c12's merger and the application merger. Do not let Optique
materialize defaults into sparse source patches. Do not let the handler reload
configuration or configure LogTape.

## Normal command execution

1. raw argv and process environment.
2. parse help/version/completion and logging controls.
3. configure bootstrap diagnostics.
4. first-pass parse selects command and config path.
5. c12 loads/evaluates file layers once with a loader-aware merger.
6. Optique source contexts bind environment, config, and derived values.
7. sparse CLI/environment/config patches resolve by explicit app precedence.
8. runtime schema applies defaults and semantic checks.
9. runProgram beforeEach creates `{ config, logger }` from that snapshot.
10. composition root creates capabilities and AbortController.
11. portable handler executes validated request.
12. result schema validates outcome.
13. renderer produces human/plain/JSON/JSONL representation.
14. awaited result adapter writes exact stdout bytes and reports failure.
15. diagnostics/resources flush and close.
16. exit 0.

Reject a design in which the handler reloads config, reads globals, configures
logging, chooses output encoding, or exits the process.

Prove this sequence with one command whose values conflict across CLI,
environment, and config. Assert the final request and provenance, not only the
human output.

## Bootstrap failure

Configuration and parser setup can fail before the main logger exists:

1. raw argv.
2. recover only --log-level/--log-format/--log-output/--silent.
3. configure minimal redacted LogTape graph.
4. attempt c12 loading.
5. validate retained config layer.
6. one public configuration failure.
7. flush selected diagnostic sink.
8. leave stdout empty.
9. exit configuration class.

The bootstrap parser must not duplicate domain options. If an early control is
malformed, use a safe stderr fallback owned by the executable layer.

Required cases:

- invalid TypeScript/JavaScript config;
- missing explicit config file;
- malformed scalar export;
- schema-invalid nested field;
- invalid `extends` layer;
- selected JSON diagnostic file;
- `--silent` behavior;
- help and version despite broken project config.

## Configuration explanation

`config explain` is a query over the resolver's recorded decision data:

1. same source load and merge used by execution.
2. retain ordered layers and per-field contributions.
3. retain append/prepend/replace operations.
4. apply secret redaction to structured records.
5. select one field or complete safe view.
6. render winner, shadowed values, defaults, and source details.
7. Publish the stable result through the selected writer.

Do not reconstruct provenance by reloading configuration or comparing only the
final object. Do not show a hardcoded precedence list as though it explains a
field.

Machine output should use a versioned schema:

```ts
/** Public-safe machine view of one recorded configuration decision. */
const ExplainResultSchema = z.object({
	/** Evidence format version, independent of the CLI release. */
	schemaVersion: z.literal("1"),
	/** Canonical config field selected by the explain command. */
	path: z.string(),
	/** Resolved value after this output route's disclosure policy runs. */
	value: z.unknown(),
	/** Contributor that supplied the final replacement at this field. */
	winner: z.object({
		/** Stable ID from the resolver's source inventory. */
		source: z.string(),
		/** Optional public-safe explanation, with secrets and private paths removed. */
		detail: z.string().optional(),
	}),
	/** Lower-priority contributors replaced at this path. */
	shadowed: z.array(z.object({
		/** Stable ID of the superseded contributor. */
		source: z.string(),
		/** Optional public-safe reason this value did not win. */
		detail: z.string().optional(),
	})),
	/** Ordered array contributions retained by the merge algorithm. */
	operations: z.array(z.object({
		/** Source whose operation was applied. */
		source: z.string(),
		/** Validated operation name from the application's merge policy. */
		operation: z.enum(["set", "append", "prepend", "replace", "default"]),
	})),
});
```

## Machine-readable streaming result

For a command that streams records:

1. handler emits typed result records.
2. validate/encode one record at a time.
3. structured redaction sees the record before serialization.
4. JSONL renderer emits exactly one value and newline.
5. awaited result writer publishes raw bytes to stdout.
6. operational progress goes only to stderr/file categories.
7. the producer waits for the writer before producing another chunk.

Do not accumulate an unbounded array for final `JSON.stringify()`. Do not log the
whole record as an opaque string before redaction. Do not let progress spinners
or warnings enter stdout.

If LogTape transports result records, its adapter must supply bounded buffering
and report sink failure to the executable. A synchronous logger call alone
does not await stream backpressure. See [result isolation](logtape.md#stable-result-isolation).

Define partial-failure policy:

- fail-fast before any result;
- emit per-record success/error envelopes;
- write an external artifact and return a summary;
- or mark the stream incomplete in a final versioned record.

The selected policy is part of the machine contract. Exit status alone cannot
undo records already consumed from stdout.

## Interactive configuration initialization

1. Parse explicit flags and `--no-input`, then identify missing values.
2. In non-interactive mode, report the exact required flags. In interactive mode, obtain missing values through the selected Optique prompt adapter and Clack or Inquirer renderer.
3. Build the authored patch and resolve its owned target path.
4. Prepare a format-aware change and show its exact diff and preservation limits.
5. Apply the authorization already provided, or request the remaining authorization required for that change.
6. Write atomically, then reload through the public c12 resolver.
7. Validate the authored, sparse, and runtime schemas.
8. Return the changed file and next command through the stable result contract.

Never prompt merely because a value is absent. Honor TTY, CI, output mode,
redirection, cancellation, and no-input policy. Never print secret answers.

## Long-running recoverable command

A local long-running command needs more than retries:

1. validated request.
2. canonical request/input fingerprint.
3. acquire run identity and checkpoint owner.
4. reconcile prior checkpoint and external artifacts.
5. process idempotent unit.
6. commit durable output.
7. atomically record committed checkpoint.
8. emit structured progress.
9. repeat until complete or cancelled.

On first SIGINT:

1. acknowledge immediately.
2. root AbortController aborts new/active work.
3. current unit resolves according to atomicity policy.
4. committed checkpoint is persisted.
5. subprocesses/workers/browser resources close within deadline.
6. LogTape flushes.
7. exit 130 where the host supports SIGINT status.

On second SIGINT, follow the declared force policy. Do not claim recovery if a
crash between output commit and checkpoint write can duplicate or lose effects
without reconciliation.

Compose with `build-workflows` when leases, durable timers, replay, cross-process
signals, or multi-worker recovery are material.

## Durable workflow client

Keep the CLI as a client over Temporal, `@effect/workflow`, or another durable
engine:

1. Optique parses start/status/signal/cancel/result command.
2. c12 resolves endpoint/namespace/task-queue policy.
3. credentials come from a safe SecretSource.
4. client adapter sends a request with workflow/run ID.
5. durable engine owns history, retries, timers, signals, and workers.
6. CLI optionally follows status or returns immediately.
7. stable result returns workflow/run identity and next commands.

Parser packages such as `@optique/temporal` parse Temporal values. They do not
make an in-process operation durable.

Define separate commands rather than a hidden conversational state:

```text
app run start ...
app run inspect <run-id>
app run follow <run-id>
app run signal <run-id> <signal>
app run cancel <run-id>
app run result <run-id>
```

Handle Ctrl-C while following as “detach” unless the public command explicitly
and safely maps it to workflow cancellation. Never cancel durable work merely
because the client terminal disconnected.

## Project mutation command

For dependency/config/code generation:

1. discover project and workspace ownership.
2. classify package manager/runtime/framework.
3. build typed operation plan and preconditions.
4. render dry run.
5. authorize apply.
6. stage writes in owned temporary paths.
7. apply files atomically where possible.
8. invoke package manager/build generator with root signal.
9. verify manifests, lockfiles, generated output, and clean consumer.
10. emit changed-file result and rollback/recovery guidance.

Use pkg-types/nypm/pathe or runtime-native equivalents behind adapters. Preserve
dirty user changes. Do not rewrite unrelated Markdown or configuration.

## Completion and manual generation

1. statically registered command model.
2. Optique program parser.
3. help document.
4. shell-specific completion generator.
5. @optique/man roff generator.
6. deterministic artifacts.
7. shell/roff syntax checks.
8. drift comparison in release gate.

Do not require project config, network, credentials, or a repository to generate
basic completion/manual output. Dynamic completion providers must be bounded,
cached, and optional.

Verify every claimed shell. Verify option aliases, choices, hidden terms,
deprecated terms, and subcommands. An artifact existing in `dist/` is not proof
it matches the active parser.

## Release sequence

1. typecheck/lint/test source.
2. generate static registry/completion/man/docs regions.
3. fail on drift.
4. build package or standalone executable.
5. inspect package contents and embedded assets.
6. install in clean environment.
7. run version/help/config/representative success/failure/cancel cases.
8. verify checksums/signing/provenance where claimed.
9. verify install, upgrade, and uninstall instructions.

Keep Deno compile, Node SEA, registry packages, and OS packages as different
artifact contracts. Test every target architecture claimed or narrow the claim.

## Cross-cutting verification

For each integration sequence, record:

| Dimension | Evidence |
|---|---|
| Reachability | Active entrypoint imports/registers the command |
| Source ownership | One resolver returns values and provenance |
| Validation | Sparse and complete schemas exercise real invalid cases |
| Output | Exact stdout/stderr/file records and redaction |
| Failure | One diagnostic and stable exit class |
| Cancellation | Concrete process signal reaches active dependency |
| Cleanup | Files, workers, subprocesses, clients, and sinks close |
| Recovery | Restart/reconcile behavior executes rather than being described |
| Packaging | Installed artifact runs without source-tree fallbacks |
| Documentation | Help, manual, completion, and examples agree |

Report each surface as intended, documented, implemented, or executable-verified.
Keep blocked checks distinct from failed checks.

## Sources and freshness

- Portable guidance: [architecture](architecture.md), [configuration](config.md),
  and the [CLI policy audit](../../../guides/cli-guidelines-audit-and-expansion.md).
- Historical source scope: CLI and configuration reviews from 2026-07-17,
  adapted into anonymized integration examples and counterexamples.
- Official project pointers: <https://optique.dev/>, <https://logtape.org/>, and <https://unjs.io/>.

Freshness status: sequences describe ownership and verification invariants, not
proof that an example or the active CLI implements every stage. Re-run the source trace and
installed-artifact checks for the current repository revision and dependency
versions before making a completion claim.
