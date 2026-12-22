# Trace sparse configuration and provenance

Sparse adapters, c12 loading, field-specific merging and provenance ownership.

Read the [guide index](../casebook.md) to select adjacent decisions. The
[shared quality contract](../../../../guides/software-quality.md) owns common engineering obligations.
Use the target project's current instructions and selected tools.

Read the [casebook scope](map.md#use-this-casebook) before adapting these
historical examples. Select [the library stack](../five-library-stack.md) for
shared handoffs and follow the current project's actual source and runtime.

## Sparse adapter rules

Adapters turn command values into sparse patches. They are not runtime default
owners.

This fragment uses application-owned input and patch schemas. Their inferred
types preserve the same vocabulary; the adapter adds only supplied values.

```ts example=fragment
/** Converts one invocation into a sparse patch without discarding false or zero. */
export function sourcePatch(input: OptionsType): PatchType {
  const options = OptionsSchema.parse(input);
  const source: SourcePatchType = {};

  assignIfDefined(source, "route", options.route);
  assignIfDefined(source, "timeoutMs", options.timeout?.total("milliseconds"));
  assignIfDefined(source, "enabled", options.enabled);

  const patch: PatchType = {};
  assignIfDefined(patch, "runId", options.runId);
  assignIfDefined(patch, "log", resolveCliLogging(options));
  if (Object.keys(source).length > 0) patch.sources = { source };
  return PatchSchema.parse(patch);
}

/** Copies explicit values, including false, zero, and an allowed empty string. */
function assignIfDefined<T extends object, K extends keyof T>(
  target: T,
  key: K,
  value: T[K] | undefined,
): void {
  if (value !== undefined) target[key] = value;
}
```

Rules and examples:

| Rule | Example | Failure if broken |
|---|---|---|
| Omitted means absent | no `--concurrency` -> no `source.concurrency` patch | config-owned concurrency is overwritten by parser default |
| Falsy can be explicit | `--no-range-cache` -> `{ enabled: false }`; `--retries 0` -> `{ retries: 0 }` | `if (value)` drops user intent |
| Empty arrays can be explicit | config operation can clear inherited routes | inherited values cannot be cleared |
| Aliases normalize once | `--out` wins over `--out-dir`; `--route`, `--route-url`, `--target` feed one route list | provenance and docs disagree about winner |
| Profile expansion is source policy | browser `captureProfile=max` synthesizes WARC/WACZ/discovery/screenshots settings | hidden defaults look like Zod or CLI defaults |
| Adapter output is revalidated | `PatchSchema.parse(patch)` | invalid patch travels to merge/runtime code |

Do not use parser defaults for source-bearing terms merely to show help text.
Use help-only metadata such as `documentDefault()` or parser documentation
support, then let the complete runtime schema apply executable defaults.

## c12 loading details

c12 owns project config discovery and authoring composition, not the final
runtime contract.

Illustrative loader policy:

```ts
await loadConfig<PatchType>({
  name: "project",
  cwd,
  configFile,
  configFileRequired,
  rcFile: false,
  globalRc: false,
  packageJson: false,
  dotenv: false,
  envName,
  omit$Keys: true,
  merger: mergeLayers,
  context,
});
```

Why each option matters:

| Option | Reason |
|---|---|
| `configFile` / `configFileRequired` | explicit `--config` has clear missing-file behavior |
| `rcFile: false`, `globalRc: false`, `packageJson: false` | avoids hidden user/package config sources unless product policy chooses them |
| `dotenv: false` | dotenv participates through Optique env context in this design, not c12 mutation |
| `envName` | selected c12 env branch is explicit and testable |
| `omit$Keys: true` | c12 control metadata does not leak after loading |
| `merger: mergeLayers` | loader-aware merge keeps `extends` and env branches usable |

Validate loaded exports with an authoring schema that accepts:

- root object layers with c12 controls;
- root arrays as shorthand for several app patches;
- functions/factories when c12 supports them;
- array operation envelopes on known array-bearing fields.

Reject:

- scalar exports;
- array-shorthand elements that contain c12 control keys;
- complete runtime defaults during layer validation;
- source adapters receiving `$append`, `$prepend`, `$replace`, `extends`, or
  `$development` objects.

The loader merger must sometimes return `false` to let c12 continue its own
merge handling. The app merger may be stricter because c12 has already resolved
loader controls.

## Config merge and provenance mechanics

The example separates schema shapes and merge stages:

| Shape | Purpose | Defaults allowed? |
|---|---|---|
| authoring layer | config-file syntax, c12 root controls, array operations | no complete runtime defaults |
| sparse patch | CLI/env/file contribution after authoring normalization | no complete runtime defaults |
| complete runtime config | handler and source run contract | yes, Zod owns executable defaults |

Observed two-merger algorithm:

First load the file contribution:

1. Call c12 with `mergeLayers` as its loader-aware merger.
2. Let c12 resolve files, `extends`, environment branches, and factories.
3. Preserve loader controls and defer array operations that still need inherited layers.
4. Normalize `loaded.config` into the sparse file patch.

Then resolve the invocation:

1. Build sparse environment and CLI patches.
2. Call `mergeConfigInputs(cliPatch, envPatch, filePatch)` in priority order.
3. Evaluate low to high and lower operations after each layer.
4. Remove loader-only controls and undefined values, then validate the sparse patch.
5. Apply final defaults through `ConfigSchema`.
6. Return the provenance recorded during these decisions.

Array and union merge rules:

| Input shape | Merge rule |
|---|---|
| scalar | higher defined value wins; null/undefined layers are skipped according to patch policy |
| ordinary object | recursive property merge |
| plain array | higher array replaces inherited array; no default defu concat |
| `$replace` | operation value replaces inherited array |
| `$append` | inherited array then appended values |
| `$prepend` | prepended values then inherited array |
| standalone operation | lowered after each application-layer merge, before the next layer |
| schema-known atomic union | higher union object replaces inherited union object as a whole |

Standalone operation lowering is required because a lowest-layer operation has no
inherited array for defu's pair callback to inspect:

```ts
/** Lowers standalone operations and copies arrays so output does not alias input. */
function resolveOperations(value: unknown): unknown {
  if (isReplace(value)) return value.$replace.map(resolveOperations);
  if (isAppend(value)) return value.$append.map(resolveOperations);
  if (isPrepend(value)) return value.$prepend.map(resolveOperations);
  if (Array.isArray(value)) return value.map(resolveOperations);
  if (!isRecord(value)) return value;
  return Object.fromEntries(
    Object.entries(value).map(([key, child]) => [key, resolveOperations(child)]),
  );
}
```

Provenance rules:

- Build provenance from source-layer decisions, not final values alone.
- When `applyConfigPatch(base, patch, "optique", overrides)` overlays a command
  patch, preserve base provenance for unchanged fallback values unless explicit
  argv aliases map to that path.
- Attribute explicit CLI leaves through reviewed aliases such as `--route`,
  `--route-url`, `--target`, `--range-cache`, `--no-range-cache`, `--out`,
  `--out-dir`, `-v`, `--verbose`, and `--silent`.
- Arrays and atomic unions usually receive provenance at the owning field path,
  not stale numeric indexes or inherited subfields.
- Redact provenance before `config show`, `config explain`, manifests, support
  bundles, or LogTape routes.

### Merge algorithm detail

The public app merge receives inputs highest-to-lowest:

```ts
mergeConfigInputs(cliPatch, envPatch, filePatch);
```

It evaluates them low-to-high so lower layers establish inherited values before
higher layers apply operations:

`createDefu` receives the callback once; `defu` itself accepts source and
default values, not a callback argument.

```ts
/** Pair merger with the application's array and atomic-union policy. */
const mergePair = createDefu(defuMerger);
let resolved: unknown = {};
for (const layer of inputs.toReversed()) {
  if (layer == null) continue;
  resolved = resolveOperations(mergePair(layer, resolved));
}
return PatchSchema.parse(resolved);
```

For a concrete route example:

```ts
const file = { sources: { browser: { routes: ["file"] } } };
const env = { sources: { browser: { routes: { $prepend: ["env"] } } } };
const cli = { sources: { browser: { routes: { $append: ["cli"] } } } };

mergeConfigInputs(cli, env, file);
// -> { sources: { browser: { routes: ["env", "file", "cli"] } } }
```

Do not reverse the public caller API to make the internal loop easier. The
public API should read like precedence: CLI, environment, file, defaults. The
implementation can reverse internally.

### defu callback classification

The merger needs field classification, not one universal deep-merge:

| Classification | Callback behavior |
|---|---|
| plain array | assign the higher array; return true |
| `$replace` operation | assign replacement array; return true |
| `$append` operation with inherited array | assign `[...inherited, ...append]`; return true |
| `$prepend` operation with inherited array | assign `[...prepend, ...inherited]`; return true |
| `$append`/`$prepend` without inherited array during c12 load | return false to defer |
| `$append`/`$prepend` without inherited array during each app-layer merge | lower before applying the next layer |
| atomic union path | assign higher object as a whole; return true |
| ordinary object | return false so defu recurses |

Required invariants:

- never mutate incoming layer objects;
- always copy resolved arrays;
- preserve duplicate array entries unless the product explicitly defines a set;
- empty arrays clear inherited arrays;
- only schema-known atomic union paths are atomic.

### Provenance overlay detail

Field provenance follows merge semantics. The implementation should know whether
a field was:

1. explicitly supplied by CLI argv;
2. emitted by Optique from environment, config, or derived source context;
3. inherited from the loaded base snapshot;
4. supplied by the final Zod default.

The example's `inferExplicitCliProvenance()` collects supplied flags from argv and
maps aliases back to config paths:

```ts
/** Canonical config paths and their registered option spellings for presence evidence. */
const PATH_FLAG_ALIASES = {
  "analyzedAt": ["analyzed-at", "at"],
  "log.level": ["log-level", "verbose", "v", "silent"],
  "rangeCache.enabled": ["range-cache", "no-range-cache"],
  "route": ["route", "route-url", "target"],
  "routes": ["route", "route-url", "target", "route-urls", "routes-file", "stdin"],
};
```

Do not mark every Optique-returned value as `cli`. A config fallback selected by
Optique can be equal to the resolved base value and should retain base
provenance unless argv proves explicit user intent.

