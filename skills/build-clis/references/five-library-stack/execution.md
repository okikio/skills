# Validate and execute one resolved snapshot

LogTape, Zod, execution recipe, value traces, audits, verification and failures.

Read the [guide index](../five-library-stack.md) to select adjacent decisions. The
[shared quality contract](../../../../guides/software-quality.md) owns common engineering obligations.
Use the target project's current instructions and selected tools.

Read the [scope and ownership model](model.md#use-this-reference) first. These
are illustrative historical examples. Load [default and provenance rules](../defaults-provenance.md)
when defaults or source evidence change, and [benchmarking](../benchmarking.md)
only for a concrete performance question.

## LogTape patterns

Categories are contracts:

| Category | Sink | Parent sinks? | Payload |
|---|---|---|---|
| `app.result` | stdout raw sink | Override | exact stable result text or bytes |
| `app.diagnostic` | stderr human/json/file | Inherit diagnostic graph | structured operational events |
| `app.config` | diagnostic graph | Inherit | loader, validation, provenance events |
| `app.bootstrap` | minimal early diagnostic graph | Inherit only bootstrap sinks | failures before final config |
| `app.deprecation` | diagnostic graph | Inherit | public interface compatibility warnings |

Rules:

- Redact structured properties before formatting.
- Do not serialize secrets into result text before the result route's policy runs.
- Use a raw result formatter for JSON, JSONL, completion scripts, and man pages.
- Flush LogTape before returning exit status.
- Libraries call `getLogger()` or receive a logger; they do not configure sinks.

This counterexample mixes raw results with an unstructured config dump:

```ts example=counterexample
console.error("Loading config", config);
console.log(JSON.stringify(result));
```

Keep diagnostics structured and apply the result route's disclosure policy
before rendering. `emitResult` is the application's awaited result writer.

```ts
getLogger(["app", "config"]).debug("Config layer loaded", {
	path,
	source,
});

await emitResult(renderResult(redactStructured(result)));
```

## Zod patterns

Use three schemas for configuration:

```ts
/** Accepts file syntax without filling values omitted by the author. */
const AuthoringPatchSchema = z.object({
	/** ISO 8601 duration lowered to seconds by the authoring adapter. */
	timeout: z.string().optional(),
	/** Explicit array operation evaluated against lower-priority routes. */
	routes: RouteOperationSchema.optional(),
});

/** Contains normalized contributions before final defaults are applied. */
const ConfigPatchSchema = z.object({
	/** Request deadline in seconds when this source supplied it. */
	timeoutSeconds: z.number().int().positive().optional(),
	/** Complete route array after authoring operations have been lowered. */
	routes: z.array(z.url()).optional(),
});

/** Establishes executable defaults after source precedence is resolved. */
const AppConfigSchema = z.object({
	/** Request deadline in seconds, converted by the selected HTTP adapter. */
	timeoutSeconds: z.number().int().positive().default(30),
	/** Routes selected by the resolver; no routes is a valid empty workload. */
	routes: z.array(z.url()).default([]),
});
```

Use result schemas too:

```ts
/** Versioned output consumed by scripts after the command finishes. */
const CommandResultSchema = z.object({
	/** Wire format version, independent of the CLI package version. */
	schemaVersion: z.literal("1"),
	/** Overall command outcome; failure details use the documented error route. */
	status: z.enum(["ok", "failed"]),
	/** Committed artifacts only; partial writes must not appear here. */
	artifacts: z.array(z.object({
		/** Published location that the caller may open after success. */
		path: z.string(),
		/** Consumer-facing format or purpose of this artifact. */
		kind: z.string(),
	})).default([]),
});
```

Do not trust TypeScript interfaces at external inputs where JSON, files, subprocess
output, logs, or persisted artifacts are involved.

## One-snapshot execution recipe

Implement this when a command needs config-backed parser sources and a handler
needs final config:

1. Parse only early controls from raw argv: help/version/completion, config
   path, logging format/output/silent, and no-config.
2. Configure a minimal LogTape bootstrap graph if a fallible operation comes
   next.
3. Load c12 once with a c12-aware merger and explicit source policy.
4. Validate retained authored layers.
5. Build Optique source contexts from that loaded snapshot and injected env.
6. Parse the full Optique program into sparse patches.
7. In `runProgram().hooks.beforeEach`, apply the parsed patch over the loaded
   snapshot using the strict app merger.
8. Parse the complete Zod runtime schema once.
9. Configure diagnostics and the selected result writer with their own redaction policies.
10. Return `{ config, logger }` as the hook resource.
11. Handler receives parsed command value plus the resource; it does not reload
    config, read env, configure logging, or call `Deno.exit`.
12. The executable awaits disposal after handlers and error observation finish.

This fragment shows the execution phase. `loaded`, schemas, command modules,
and the application-owned `configureLogging` are supplied by earlier phases.
The executable owns the process logging configuration; borrowed library
loggers must never call global disposal. Help and parse failures must either
occur before resources open or use the installed runner's exit interception
so cleanup can finish before the executable exits.

```ts example=fragment
import { dispose, getLogger, type Logger } from "@logtape/logtape";

/** Resolved state borrowed by one command handler. */
interface CommandResource {
	/** Complete snapshot; the handler does not reload files or environment. */
	readonly config: ConfigType;
	/** Diagnostic category; the executable owns its sinks and lifetime. */
	readonly logger: Logger;
}

// Retain both causes when command execution and logging cleanup fail.
const failures: unknown[] = [];
try {
	await runProgram<CommandResource>({
		commands,
		metadata,
		hooks: {
			/** Creates one final config and logging policy for the selected command. */
			async beforeEach(invocation) {
				const cliPatch = CliPatchSchema.parse(invocation.value);
				const config = applyConfigPatch(loaded.config, cliPatch);
				await configureLogging(config.logging);
				return { resource: { config, logger: getLogger(["app", "cli"]) } };
			},
			/** Observes the failure; Optique rethrows it after this hook completes. */
			onError(context, error) {
				context.resource?.logger.error("Command failed", { error });
			},
		},
	});
} catch (error) {
	failures.push(error);
}
try {
	await dispose();
} catch (error) {
	failures.push(error);
}
if (failures.length === 1) throw failures[0];
if (failures.length > 1) throw new AggregateError(failures, "Command and logging cleanup failed");
```

[Optique's hooks](https://optique.dev/concepts/discover#program-level-lifecycle-hooks)
observe handler and hook failures. [LogTape disposal](https://jsr.io/@logtape/logtape/doc/~/dispose)
belongs to its configuration owner, not to a `Logger` instance. The error array
keeps the command failure first and the cleanup failure second. The executable's
error policy must redact both before presenting them.

## End-to-end trace example

Trace `--timeout`:

| Stage | Value | Owner |
|---|---|---|
| CLI absent | no patch field | Optique |
| `APP_TIMEOUT=10` | env patch `timeoutSeconds: 10` | env adapter |
| config `timeout: "PT20S"` | file patch `timeoutSeconds: 20` | c12 + authoring schema |
| derived default | not used because env/config exist | derived source |
| runtime default `30` | not used because sparse patch has value | Zod complete schema |
| final config | `10` if env outranks config | app merger |
| HTTP timeout | adapter converts 10 seconds to ofetch's 10,000 milliseconds | HTTP adapter |
| provenance | env winner, config shadowed, default unused | resolver |
| help | shows `--timeout SECONDS`, maybe `default: 30` | Optique docs |
| tests | subprocess proves stdout/stderr/exit and final request | release gate |

If the CLI parser default returns `30`, env and config never get a fair chance.

## Audit questions

Ask these before editing:

1. Which fields are source-bearing and must stay sparse?
2. Which fields are parser-local and may use `withDefault()`?
3. Which defaults must pass through Zod transforms and therefore need
   `.prefault()`?
4. Which c12 sources are enabled, and is that product policy documented?
5. Does c12 receive a loader-aware merger rather than the strict app merger?
6. Which arrays replace, which compose, and which deduplicate?
7. Which object paths are atomic unions?
8. Does any dynamic config factory run more than once?
9. Can help/version/completion run when project config is broken?
10. Are result writes awaited and kept separate from diagnostic routes?
11. Does each output route have an explicit secret-exposure policy that hides
    verified secrets without removing required diagnostic evidence?
12. Does the handler receive all capabilities by injection?
13. Are generated completion and man surfaces produced from the parser?
14. Has the installed or compiled artifact been executed?

## Required test matrix

| Area | Cases |
|---|---|
| Parser absence | option omitted, config present; parser output stays sparse |
| Help defaults | help/man show documented default; parse omitted remains absent |
| Choices | valid choice, typo suggestion, completion list |
| Negatable flag | absent, true, false, conflict |
| Deferred value | specified branch, fallback branch, memoization, fallback error |
| c12 discovery | explicit path, missing explicit path, no-config, malformed config |
| c12 extends | base file, child override, child operation over base array |
| Environment branch | branch selected, branch disabled, branch precedence |
| Merge algebra | falsy values, plain arrays, operations, atomic unions, immutability |
| Defaults | config over default, env over config, CLI over env, final Zod default |
| Single snapshot | dynamic factory counter equals one |
| Result writer | JSON stdout has no diagnostics; failed writes cannot report success |
| Redaction/exposure | verified secret hidden on applicable routes; diagnostic IDs/paths preserved; stable result follows its own schema/policy |
| Bootstrap failure | invalid config honors raw logging options and leaves stdout empty |
| Generated surfaces | help, completion shells, man pages, hidden aliases |
| Package artifact | installed/compiled binary reaches each command |

## Example verification map

Use this map to select checks for the contracts the active repository adopts.
The entries describe required observations, not executed results for that repository.

| Invariant | Example observation |
|---|---|
| Leftmost input is highest precedence | `mergeConfigInputs({ outDir: "cli" }, { outDir: "env" }, { outDir: "file" })` returns `{ outDir: "cli" }` |
| Missing higher layers inherit lower values | empty CLI/env patches preserve file patch |
| Null/undefined layers are skipped | `undefined`, `null`, and real layers produce only real contributions |
| `false` and `0` are explicit values | `emitStages: false`, `retries: 0`, `cdxMinDelayMs: 0` survive |
| Invalid sparse output still fails | empty strings or invalid worker concurrency throw after merging |
| Ordinary objects merge by property | `log.level` from CLI plus `log.format` from file both survive |
| Plain arrays replace | higher `mime: ["text/plain"]` does not concatenate inherited MIME filters |
| Empty arrays clear inherited values | higher `affiliatedHosts: []` resolves to `[]` |
| `$replace` discards inherited array | replacement routes remove file routes |
| `$append` composes after inherited array | inherited route then appended route |
| `$prepend` composes before inherited array | prepended route then inherited route |
| Standalone operations lower to arrays | single-layer `append(["x"])` returns `["x"]`, not `{ $append: ... }` |
| Duplicates are preserved | append duplicate route keeps both entries |
| Higher plain array beats lower operation | CLI array replaces env append plus file array |
| Higher replace beats lower operation | CLI replace discards env append plus file array |
| Common Crawl selector is atomic | named selector replaces range selector and drops `from`, `to`, `limit` |
| Only schema-known union path is atomic | unrelated property named `crawls` still recursively merges |
| Inputs are not mutated | snapshots before/after merge remain equal |
| Resolved arrays are copied | output array is not the same reference as incoming or inherited array |
| c12 `extends` resolves before defaults | base `outDir` and route plus child log level and `$append` all survive |
| c12 environment branch applies when selected | `$development` can override log settings when `envName` is explicit |
| c12 control keys are forbidden in array shorthand | root array element with `extends` is rejected |
| malformed exports fail early | string export throws schema-valid object/array/function error |
| JSONC parser preserves `//` inside strings | route with `/a//b` survives JSONC loading |
| defaults happen after sparse resolution | `ConfigSchema.parse()` supplies defaults only after merge |
| `applyConfigPatch()` preserves snapshot provenance | re-emitted Optique fallback does not steal env provenance |
| dynamic config factory runs once | temp config increments a marker file and command sees count `1` |
| help-only defaults do not parse | `documentDefault()` docs include default while `parse([])` returns `undefined` |
| Zod enum choices power suggestions | typos such as `standart`, `domian`, `reachabl` suggest nearest valid choice |
| negatable flag is tri-state | absent, `--range-cache`, `--no-range-cache`, and conflict are tested |
| LogTape category routing is structured | recorder sink sees category `["project","test"]` and structured properties |
| diagnostic redaction wraps sinks | password field becomes `[REDACTED]` in diagnostic file |
| result route is raw stdout | `project.result` has `parentSinks: "override"` and writes `result` string to stdout |

When reporting verification, separate:

- focused unit tests for parser and merger rules;
- c12 fixture tests for real loading behavior;
- runtime CLI tests with `--no-check` when the checked graph is resource-heavy;
- generated surface tests for help, completion, and man output;
- broad type-check or workspace gates that were skipped, blocked, or OOM-limited.

## Failure signatures

| Symptom | Likely ownership bug |
|---|---|
| Config value ignored when CLI flag omitted | Optique default became a sparse CLI value |
| `extends` is an unknown key | c12 received strict app validation too early |
| `$append` appends to an operation object | Operation evaluated before inherited c12 layers resolved |
| Zod default appears in provenance as user-authored | Complete schema parsed a sparse layer |
| Help lists choices but completion does not | Choices are handwritten in docs rather than parser terms |
| Handler sees both `cache` and `no_cache` | Boolean pair was not modelled with `negatableFlag()` |
| Prompt appears during `--help` or CI | Prompt adapter owns policy instead of executable layer |
| Dynamic config increments twice | Source context and handler both call resolver |
| JSON output has warning text before it | Result and diagnostic LogTape routes are not isolated |
| Redaction misses `config show --json` | Secrets were stringified before structured redaction |
| Command exists in source but not binary | Dynamic discovery was invisible to bundler/compiler |

## Sources and freshness

- Portable contract guidance: [CLI architecture](../architecture.md).
- Historical source scope: a CLI review from 2026-07-22, adapted into anonymized
  Optique 1.2.0, c12 two-merger, LogTape resource, and Zod default examples.
- Official Optique 1.2 API docs: <https://jsr.io/@optique/core@1.2.0> and <https://jsr.io/@optique/discover@1.2.0>.
- Official Zod v4 docs: <https://zod.dev/>.
- Official c12 source: <https://github.com/unjs/c12>.
- Official defu source: <https://github.com/unjs/defu>.
- Official LogTape docs: <https://logtape.org/>.

The recorded review of the example and Optique 1.2 API docs dates to
2026-07-22. Verify exact package exports, installed lockfile versions, and current
consumers before adapting the code.
