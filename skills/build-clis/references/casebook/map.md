# Map the CLI source and ownership

Scope, repository trace, end-to-end values, portable policy and library ownership.

Read the [guide index](../casebook.md) to select adjacent decisions. The
[shared quality contract](../../../../guides/software-quality.md) owns common engineering obligations.
Use the target project's current instructions and selected tools.

Read the [casebook scope](map.md#use-this-casebook) before adapting these
historical examples. Select [the library stack](../five-library-stack.md) for
shared handoffs and follow the current project's actual source and runtime.

## CLI architecture casebook

These are anonymized illustrative examples adapted from historical project
reviews. Local paths, identifiers, and commands describe example ownership;
they do not establish maintained APIs or executed evidence for this project.
Trace the active consumer, verify public package sources for the installed
version, and run the relevant checks before adoption.


### Contents

- [Use this casebook](map.md#use-this-casebook)
- [Repository trace index](map.md#repository-trace-index)
- [End-to-end value trace template](map.md#end-to-end-value-trace-template)
- [Portable CLI policy overlay](map.md#portable-cli-policy-overlay)
- [Library ownership map](map.md#library-ownership-map)
- [Optique integration details](grammar.md#optique-integration-details)
- [Root program and one-snapshot config](grammar.md#root-program-and-one-snapshot-config)
- [Config patch organization](grammar.md#config-patch-organization)
- [Sparse adapter rules](configuration.md#sparse-adapter-rules)
- [c12 loading details](configuration.md#c12-loading-details)
- [Config merge and provenance mechanics](configuration.md#config-merge-and-provenance-mechanics)
- [Field-extension checklist](extension.md#field-extension-checklist)
- [LogTape integration details](extension.md#logtape-integration-details)
- [Trace: browser detect](flows.md#trace-browser-detect)
- [Trace: Common Crawl detect](flows.md#trace-common-crawl-detect)
- [Trace: local WARC detect](flows.md#trace-local-warc-detect)
- [Trace: domains verify](flows.md#trace-domains-verify)
- [Stage, artifact, result, and diagnostic routes](flows.md#stage-artifact-result-and-diagnostic-routes)
- [Lifecycle, concurrency, cancellation, and cleanup](flows.md#lifecycle-concurrency-cancellation-and-cleanup)
- [Verification matrix](flows.md#verification-matrix)
- [Failure signatures](flows.md#failure-signatures)

### Use this casebook

Load this casebook when a CLI has multiple input sources, generated command
surfaces, durable artifacts, long-running source work, or the Optique + c12 +
defu + LogTape + Zod stack. Its anonymized examples show how to trace a CLI's
actual behavior through entrypoints, consumers, and checks. The `collector`
executable, local helper names, and paths are illustrative; resolve the
corresponding owners in the active repository.

Keep three states separate while reviewing or editing:

| State | Meaning | Required evidence |
|---|---|---|
| Intended architecture | The design the code appears to aim for | architecture docs plus code ownership |
| Observed implementation | What the current source actually does | traced entrypoints, adapters, schemas, tests |
| Executed behavior | What a subprocess or focused test proved | command/test output with exit status |

### Repository trace index

Use this example map to find corresponding owners before changing a public CLI surface:

| Concern | Primary files | What to inspect |
|---|---|---|
| Root command graph | `clis/main/src/shared/program.ts`, `clis/main/src/commands/index.ts` | Static command imports, `runProgram()` metadata, help/completion policy, source contexts, hooks |
| Compatibility entrypoints | `clis/main/src/browser.ts`, `commoncrawl.ts`, `warc.ts`, `domains.ts`, `shared/entrypoint.ts` | Delegation to root program, bootstrap error logging, raw logging flag recovery |
| Source contexts | `clis/main/src/shared/source.ts` | `PROJECT_` env source, c12 config source, route-derived default source, fallback order |
| Shared parser fragments | `shared/output.ts`, `shared/routes.ts`, `shared/run-config.ts`, `shared/logging.ts`, `shared/time.ts` | aliases, env/config binding, derived defaults, early controls, Temporal values |
| Help-only defaults | `shared/defaults.ts`, `shared/defaults.test.ts` | `documentDefault()` preserves sparse parse output while feeding Optique docs |
| Config overlay | `shared/config.ts` | `resolveCommandConfig()`, `applyConfigPatch()`, explicit argv provenance aliases |
| Source adapters | `browser/adapter.ts`, `commoncrawl/adapter.ts`, `warc/adapter.ts`, `domains/adapter.ts` | sparse patch creation, profile expansion, alias normalization, source validation |
| Config package | `packages/config/src/index.ts`, `merge.ts`, `schemas.ts` | c12 loader policy, two mergers, operation syntax, final Zod defaults, provenance |
| Results/logs | `shared/logging.ts`, `packages/diagnostics/src/logging.ts`, `index.ts` | raw result sink, diagnostic routing, redaction, file buffering, reset/flush |
| Stage writer | `packages/stages/src/index.ts`, `schemas.ts`, `stage-payloads.ts` | envelope schema, per-stage queues, known payload schemas, binary rejection |
| Browser source | `clis/main/src/browser/run.ts`, `source.ts`, `route.ts`, `packages/browser/src/*`, `packages/discovery/src/*` | discovery, collection policy, archive/WARC/WACZ, resume, screenshot/storage/CDP/DNS/TLS knobs |
| WARC and Common Crawl runs | `shared/run.ts`, `packages/warc/src/*`, `packages/commoncrawl/src/*`, `packages/cdx/src/*` | planner, CDX decisions, range fetches, retry/rate limiting, worker pool, run summaries |
| Domain verification | `domains/run.ts`, `packages/domains/src/*` | input/output files, accepted/retry classification, audit stages, DNS/HTTP policy |
| Concurrency primitives | `packages/engine/src/queue.ts`, `shared/run.ts` | bounded queues, ordered async map, detector worker pool, closure paths |

### End-to-end value trace template

Trace every source-bearing public value through all arrows. Do not skip directly
from parser to handler.

1. public token/env/config field.
2. Optique parser term and source-context wrappers.
3. raw parsed value or absence.
4. source adapter's sparse configuration patch.
5. c12 loaded file patch, env patch, CLI patch.
6. application merge semantics.
7. complete Zod runtime validation, defaults, and transformations.
8. provenance leaf or conservative source detail.
9. command run input.
10. source adapter/planner/collector consumer.
11. result, diagnostic, stage, artifact, or summary.
12. focused test or subprocess oracle.

Classify each public term first:

| Term kind | Examples | Ownership |
|---|---|---|
| Early control | `--help`, `--version`, raw `--log-format` for bootstrap failure | executable/parser entrypoint before project config |
| Source-bearing config | `--out-dir`, `--run-id`, `--range-cache`, source network knobs | Optique parses, adapter emits sparse patch, resolver merges, Zod completes |
| Domain request input | route values, WARC file path, domains input file | parser/adapter validates shape; source run owns domain semantics |
| Result selector | `--json`, generated man/completion output | selected result writer owns bytes and completion |

### Portable CLI policy overlay

The worked example separates a CLI's execution architecture from its
human-interface policy. Optique,
LogTape, c12, defu, and Zod can implement pieces of that policy; none of them
decides the product contract.

| CLI contract | What it covers |
| --- | --- |
| Commands | Parser grammar, aliases, completion, help, and suggestions |
| Sources | CLI, environment, config, defaults, precedence, and provenance |
| Results | Stable machine formats and human renderers |
| Diagnostics | Stderr, files, support bundles, and telemetry routes |
| Risk controls | Dry-run plans, force, typed confirmations, and checkpoints |
| State | Status, resume, explain, file inventory, and installation locations |

When auditing or extending a CLI, inspect these policy layers explicitly:

| Policy layer | Preferred owner | Review questions | Tests that prove it |
|---|---|---|---|
| Command names and flags | Optique parser plus app naming policy | Are long names stable? Are aliases deliberate? Are hidden aliases documented for compatibility? Are heterogeneous inputs flags rather than magic positionals? | help/man/completion snapshots; invalid sibling command suggestions; alias parse tests |
| No-argument and help behavior | root command policy | Does no-arg output orient a human without pretending to run? Does full help contain examples, config/env names, output modes, and issue/docs links? | subprocess `app`, `app --help`, `app command --help`; generated man smoke |
| Human versus machine output | result schemas, renderers, and selected writer | Is stdout exactly the requested result mode? Is stderr free to be human? Are JSON and JSONL stable schemas? Does a failed writer prevent success? | separate stdout/stderr/exit assertions for human, `--plain`, `--json`, `--jsonl`, and write failure |
| Interaction | prompt adapter gated by app policy | Does every prompt have a flag/file/stdin equivalent? Does `--no-input` fail fast with missing fields? Does CI/non-TTY avoid hanging? | TTY and non-TTY subprocess tests; `--no-input`; CI env simulation |
| Dangerous operations | risk and operation-plan schemas | Is danger classified as none/mild/moderate/severe? Does dry-run emit the exact plan the executor consumes? Does severe risk require a typed target token? | dry-run plan schema test; `--force`; `--confirm=<target>`; mismatch rejection |
| Standard streams | endpoint parser and IO adapter | Does `-` mean stdin/stdout only where file-like values are expected? Are empty strings rejected rather than overloaded? Does a command fail if required stdin is a TTY? | parser tests for `-`, `none`, path; subprocess with piped and TTY stdin |
| Secrets | `SecretSource` capability plus redaction | Are secrets read from file/stdin/prompt/provider/socket instead of argv or broad env? Are argv, config views, URLs, errors, and support bundles redacted? | redaction fixtures; process-argv snapshot excludes secret values; prompt gated on TTY |
| Pager | host `Pager` capability | Does paging activate only for long human output on TTY? Is `--no-pager` honored? Is JSON never paged? Is `PAGER` spawned as argv, not shell text? | redirected stdout, JSON, CI, no-pager, custom pager tests |
| Config locations and edits | c12/rc9/magicast/confbox behind adapters | Are project/user/system layers explicit? Do edits show target and diff, obtain consent, write atomically, and validate authored schema? | dry-run edit plan; temp XDG paths; format-preserving edit fixture; malformed edit rollback |
| Recovery and checkpoints | checkpoint schema and store capability | Can an interrupted run reconcile committed work and resume idempotent units? Is the request fingerprint checked? | kill/restart subprocess; incompatible resume rejection; checkpoint cleanup |
| Telemetry | consent schema and LogTape remote sinks | Is remote reporting disabled by default unless enterprise policy says otherwise? Are diagnostics separate from analytics? Is consent revocable? | default no-network test; consent config; sink redaction; telemetry failure does not fail command |
| Distribution and removal | packaging/release scripts | Does the installed or compiled shape include commands/assets/workers? Are uninstall and owned paths discoverable? | clean install/tarball/binary smoke; `doctor paths`; offline startup |

Concrete schema anchors for portable policy:

```ts
/** Parsed interaction choices; authorization still evaluates the actual operation plan. */
export const InteractionPolicySchema = z.object({
  /** Auto consults the host policy; non-interactive never waits for a prompt. */
  mode: z.enum(["auto", "interactive", "non-interactive"]),
  /** Explicit override for the product's permitted confirmation class. */
  force: z.boolean().default(false),
  /** Requests the executor's plan without applying its changes. */
  dryRun: z.boolean().default(false),
  /** User-supplied target token compared with the reviewed plan before mutation. */
  confirm: z.string().optional(),
});

/** Product-defined impact classes used to choose the required authorization. */
export const RiskLevelSchema = z.enum(["none", "mild", "moderate", "severe"]);

/** Reviewable changes consumed by both dry-run rendering and the executor. */
export const OperationPlanSchema = z.object({
  /** Stable action name used in review and result evidence. */
  operation: z.string(),
  /** Assessed impact; the executor rechecks preconditions before applying. */
  risk: RiskLevelSchema,
  /** Concrete targets and effects, in the intended application order. */
  changes: z.array(z.object({
    /** Application-defined change category, such as create or remove. */
    kind: z.string(),
    /** Exact resource identity whose preconditions the executor checks. */
    target: z.string(),
    /** Plain-English effect shown to the person reviewing the plan. */
    description: z.string(),
  })),
  /** Expected target token when the assessed risk requires typed confirmation. */
  confirmationToken: z.string().optional(),
});

/** Explicit stream or path selection; a literal dash is normalized before this parse. */
export const FileEndpointSchema = z.discriminatedUnion("kind", [
  z.strictObject({
    /** Selects a filesystem destination or source. */
    kind: z.literal("path"),
    /** Nonempty path, resolved against its owning source directory. */
    path: z.string().min(1),
  }),
  z.strictObject({
    /** Borrows the process input stream; the handler must not close it. */
    kind: z.literal("stdin"),
  }),
  z.strictObject({
    /** Borrows the process output stream for the stable result. */
    kind: z.literal("stdout"),
  }),
  z.strictObject({
    /** Explicitly disables this optional file-like capability. */
    kind: z.literal("disabled"),
  }),
]);

/** Prevents a remote route from being configured without its consent evidence. */
export const TelemetryPolicySchema = z.discriminatedUnion("mode", [
  z.strictObject({
    /** No product telemetry is collected or sent. */
    mode: z.literal("disabled"),
  }),
  z.strictObject({
    /** Keeps permitted telemetry only in application-owned local storage. */
    mode: z.literal("local"),
    /** Maximum retention in days, enforced by the storage owner. */
    retentionDays: z.int().positive(),
  }),
  z.strictObject({
    /** Enables the approved remote route while consent remains valid. */
    mode: z.literal("consented-remote"),
    /** UTC timestamp of consent; the application also supports revocation. */
    consentedAt: z.iso.datetime(),
    /** Maximum retention in days for the selected telemetry contract. */
    retentionDays: z.int().positive(),
    /** Approved destination, checked against the application's endpoint policy. */
    endpoint: z.url(),
  }),
]);
```

Use these schemas as contracts, not decorations. A `--dry-run` command should
emit an `OperationPlanSchema` object and the executor should consume the same
plan or a fingerprinted/persisted equivalent. A prompt should fill a normal
request schema, not bypass validation. A pager should consume already-rendered
human text; it should not be another logging sink. Telemetry routes should be
LogTape sinks selected by consent policy, not ad hoc network calls inside
domain handlers.

Diagram/documentation policy for future casebooks:

| Relationship | Preferred doc shape | Why |
|---|---|---|
| source precedence and simple sequences | ordered prose or a compact table | states the winner order without a decorative diagram |
| ownership handoffs and test matrices | tables | dense relationships stay readable |
| branching, topology, or event order | focused Mermaid diagram | shows a relationship that prose alone makes hard to follow |
| nested architecture or page-constrained docs | prose plus tables or a designed visual | Mermaid auto-layout tends to obscure detail |

Every diagram needs a text equivalent. Render documentation in the target
surface before claiming it is readable.

### Library ownership map

When all five libraries are present, assign each decision to its selected owner.

| Owner | Optique | c12 | defu | Zod | LogTape |
|---|---|---|---|---|---|
| Public command grammar | Owns command tree, flags, aliases, choices, suggestions, completion, man/help metadata | none | none | value parser adapter only when useful | none |
| Environment/config/default source binding | May bind one parser term to env/config/derived contexts | Supplies loaded config object for config context | none | validates individual values if used through `@optique/zod` | none |
| Config file discovery | none | Owns file lookup, explicit config path, env branches, `extends`, TS/JS factory execution | Used as c12 merger helper | validates retained layer shapes after load | diagnostics only |
| App-level precedence | none, except parsed CLI value contribution | none after loaded file patch exists | Implements field-specific merge callback behind app resolver | validates sparse patch and final config | can report decisions |
| Defaults | Shows documented defaults; may provide handler-time `deferredValue()` | none | none | Owns executable runtime defaults after all sources merge | none |
| Provenance | Provides argv and parser/source-context evidence; does not provide full winner graph | file path and loader metadata evidence | merge operation source evidence | default-origin evidence | transports redacted explanation |
| Results and diagnostics | command metadata can influence output shape | none | none | validates result schemas | owns diagnostics when selected; results require an explicit writer contract |
| Durable artifacts | none | none | none | validates artifact/stage metadata | may mirror event; does not own artifact storage |

Reject these cross-library anti-patterns:

| Anti-pattern | Why it fails |
|---|---|
| `withDefault(option("--x", ...), value)` for a source-bearing field | The parser emits a CLI-shaped value even when the user omitted the flag, so config/env/default precedence is polluted. |
| `loadConfig({ merger: mergeConfigInputs })` | The strict app merger can reject c12 control keys before c12 resolves `extends` and env branches. |
| `defu(cli, env, file)` as the public merge policy | Default defu array concatenation and object recursion are not the CLI's product semantics. |
| One Zod schema for config authoring, sparse patches, and runtime config | Defaults materialize too early and authoring controls can leak into handlers. |
| Unowned `console.log` calls in domain handlers | Stable stdout bypasses the executable's result schema, disclosure policy, writer, and tests. |
| Durable JSONL stages written as ordinary log messages | Logs are observation transport; stage files are replay/test artifacts with schemas and counters. |

