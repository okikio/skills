# Trace grammar into one config snapshot

Optique integration, root program, source contexts and patch organization.

Read the [guide index](../casebook.md) to select adjacent decisions. The
[shared quality contract](../../../../guides/software-quality.md) owns common engineering obligations.
Use the target project's current instructions and selected tools.

Read the [casebook scope](map.md#use-this-casebook) before adapting these
historical examples. Select [the library stack](../five-library-stack.md) for
shared handoffs and follow the current project's actual source and runtime.

## Optique integration details

Optique should make the public command language rich and hard to misuse. It
should not become the application config resolver.

### Parser construction

Use Optique terms to model the public grammar:

```ts
/** Combines shared grammar while keeping source-bearing values sparse. */
const parser = merge(
  cliRouteInputOptionsParser,
  cliOutputOptionsParser,
  cliRunOptionsParser,
  cliConfigOptionsParser,
  cliLogOptionsParser,
  object({
    /** Display-only fallback; final config resolution supplies the actual default. */
    mode: documentDefault(optional(option("--mode", choice(["detect", "collect"]))), "detect"),
    /** Explicit positive or negative cache policy, with omission preserved. */
    rangeCacheEnabled: optional(negatableFlag({
      positive: "--range-cache",
      negative: "--no-range-cache",
    })),
    /** Authored duration converted to the runtime unit by the source adapter. */
    timeout: optional(option("--timeout", duration())),
  }),
);
```

The parser owns:

- flag spelling and aliases;
- choices and typo suggestions;
- conflict shapes such as positive/negative Boolean pairs;
- help and man-page metadata;
- shell completion metadata;
- typed value parsers such as durations, instants, URLs, integers, and enums.

The parser does not own:

- final runtime defaults for source-bearing fields;
- cross-source precedence;
- operation-aware array merging;
- field provenance winner graphs;
- durable artifacts or stage files;
- source execution policy.

### Source contexts

The example composes three Optique source contexts:

```ts
/** Environment source selected by this executable's documented policy. */
export const envContext = createEnvContext({
  prefix: "PROJECT_",
  envFile: [".env", ".env.local"],
});

/** Validates the one loaded file snapshot without applying runtime defaults. */
export const configContext = createConfigContext({
  schema: PatchSchema,
});

/** Supplies a display label only; durable run identity comes from its own owner. */
export const derivedDefaults = createDerivedDefaults({
  label: (parsed) => firstRouteValue(parsed)?.toLowerCase().replace(/[^a-z0-9._-]+/gu, "-"),
});

/** Contexts reused by the same invocation's parser and resolver. */
export const sourceContexts = [
  envContext,
  configContext,
  derivedDefaults.context,
] as const;
```

Use source contexts for fields that are truly public command terms and can be
revalidated by the same parser. Do not assume this gives you complete
provenance. The command still needs explicit argv evidence to distinguish a
user-supplied CLI value from an env/config/derived fallback that Optique
re-emits.

### Help-visible defaults versus executable defaults

Use these patterns:

| Need | Optique shape | Runtime effect |
|---|---|---|
| Show default in help, keep patch sparse | `documentDefault(optional(option(...)), value)` | omitted parse remains `undefined` |
| Early parser control default | `withDefault(option("--json"), false)` | safe because `json` is output mode, not config precedence |
| Handler-time secret/interactive/expensive fallback | `deferredValue(parser, fallback)` | handler receives resolver function; fallback is not persisted into config |
| Ordinary runtime fallback | no parser default | final Zod runtime schema applies `.default()` or `.prefault()` after merge |

This counterexample turns an omitted option into an authored CLI value:

```ts example=counterexample
const parser = object({
  concurrency: withDefault(option("--concurrency", integer()), 4),
});
```

Keep help metadata separate from the sparse value:

```ts
/** Documents the runtime fallback without filling an absent CLI contribution. */
const parser = object({
  /** Explicit worker count; omission permits environment or file values to win. */
  concurrency: documentDefault(optional(option("--concurrency", integer())), 4),
});
```

### Command handler integration

Command modules should do only four things:

1. collect route/file/stdin request inputs;
2. create a sparse source patch;
3. resolve that patch against the hook-provided config snapshot;
4. run the source project and print the stable result.

This fragment is a CLI adapter over application-owned planning, execution, and
result rendering. The portable collector receives the same plan shown by dry
run, and the result writer reports completion before the command returns.

```ts example=fragment
/** Resolves source inputs, executes the reviewed plan, and awaits result publication. */
export async function collect(options: OptionsType, context: CommandContext): Promise<void> {
  const routes = await resolveRouteUrls(options, normalizeBrowserRouteUrl);
  const patch = createBrowserConfigPatch(options, routes);
  const resolved = await resolveCommandConfig({ patch }, context);
  const plan = planBrowser(resolved.config);

  if (options.dryRun) {
    await printResult(plan, options.json, humanPlan(plan));
    return;
  }

  const summary = await collectBrowser(plan, context);
  await printResult(summary, options.json, formatBrowserSummary(summary));
}
```

Handlers should not call `Deno.exit`, read `Deno.env`, configure LogTape, or
call `resolveConfig()` when hook context is present.

## Root program and one-snapshot config

The root program should be the only place that joins parser, source contexts,
config snapshot, and logger resource.

Illustrative program shape:

```ts
// This closure belongs to one invocation, never a process-global cache.
let baseConfig: ResolvedConfigType | undefined;

await runProgram<ProgramResource>({
  commands,
  args,
  metadata,
  help: "both",
  completion: "both",
  showDefault: true,
  showChoices: true,
  contexts: sourceContexts,
  contextOptions: {
    /** Loads authored sources once and shares their snapshot with parser contexts. */
    async load(parsed) {
      const bootstrap = BootstrapSchema.parse(parsed ?? {});
      const resolved = await resolveConfig({
        configFile: bootstrap.configFile,
        noConfig: bootstrap.noConfig,
      });
      baseConfig = resolved;
      return { config: resolved.config, meta: { configPath: resolved.configPath } };
    },
  },
  hooks: {
    /** Threads the loaded snapshot and application-owned logger to the handler. */
    async beforeEach(invocation) {
      if (!baseConfig) throw new Error("The command configuration context did not load.");
      const logger = await configureCliLogging(invocation.value, ...invocation.path);
      return { resource: { config: baseConfig, logger, args } };
    },
  },
});
```

Rules:

- `commands` must be statically imported so bundling and `deno compile` can see
  every command.
- Context loading may call c12 once. Handlers should use the hook resource or a
  direct-test fallback, not reload full config.
- `beforeEach` configures command logging after final parsed command values are
  available.
- Source-specific compatibility entrypoints delegate to the root program and use
  `runCliEntrypoint()` only to report pre-handler failures.

The executable must also await cleanup on setup failure, handler failure, and
cancellation. Use the lifecycle in
[one-snapshot execution](../five-library-stack/execution.md#one-snapshot-execution-recipe);
resource injection alone does not implement disposal.

Failure oracle:

Run one command against a fixture whose dynamic configuration factory
increments a marker. Assert that the marker increased exactly once.

If the count is 2, source context and handler both loaded config.

## Config patch organization

Organize patches by ownership. A source command can contribute both
project-level fields and source-specific fields, but the reason must be visible.

```text
PatchType
  runId?                 shared run identity override
  outDir?                shared default output root override
  log?                   process-level logging preference
  sources.browser?       browser-specific source policy
  sources.commoncrawl?   Common Crawl source policy
  sources.warc?          local WARC source policy
  sources.domains?       domain-verification source policy
```

Keep these buckets distinct:

| Bucket | Examples | Rule |
|---|---|---|
| Shared project fields | `runId`, `outDir`, `log.level`, `log.format` | set only if CLI/env/config source explicitly contributes or source input implies a run root |
| Source run identity | `sources.browser.runId`, `sources.commoncrawl.runId` | mirror when the source run needs a local override or manifest identity |
| Source input | browser routes, WARC files, Common Crawl route, domains input file | required by the source runner; do not hide in global config |
| Source network policy | Common Crawl delays/retries, domain DNS/HTTP timeout | sparse; final defaults live in runtime schema |
| Output artifacts | WARC path, WACZ path/dir/package, domain accepted/retry files | source-specific artifact writers consume them |
| Diagnostic preference | process `log` and optional source `logLevel` | process logging and source library logging may be related but are not the same field |

Browser patch shape:

```ts
const browserPatch: BrowserPatchType = {};
assignIfDefined(browserPatch, "routes", routeUrls.length > 0 ? [...routeUrls] : undefined);
assignIfDefined(browserPatch, "runId", options.runId);
assignIfDefined(browserPatch, "waitUntil", options.waitUntil ?? maxCaptureDefault(options, "networkidle"));
assignIfDefined(browserPatch, "warc", createWarcPatch(options));
assignIfDefined(browserPatch, "wacz", createWaczPatch(options));
assignIfDefined(browserPatch, "screenshots", createScreenshotPatch(options));

const basePatch: PatchType = {
  runId: options.runId,
  log: { level: logging.level, format: logging.format },
};
if (hasRouteInput || options.outDir || options.out) basePatch.outDir = outDir;
if (Object.keys(browserPatch).length > 0) basePatch.sources = { browser: browserPatch };
```

Common Crawl patch shape:

```ts
const commoncrawlPatch = {
  route: routeUrl,
  logLevel: toSourceLogLevel(logLevel),
  crawls: crawlSelector(options),
  rangeCache: buildRangeCachePatch(options),
  network: buildNetworkPatch(options),
  analyzedAt: resolveAnalyzedAt(options),
};
```

Do not normalize everything into a flat map before validation. Nested patch
shape mirrors the runtime owner graph and makes merge/provenance paths stable.

