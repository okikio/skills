# Compose c12 and defu under application policy

Loader control fields, sparse patches, merge algebra and configuration ownership.

Read the [guide index](../five-library-stack.md) to select adjacent decisions. The
[shared quality contract](../../../../guides/software-quality.md) owns common engineering obligations.
Use the target project's current instructions and selected tools.

Read the [scope and ownership model](model.md#use-this-reference) first. These
are illustrative historical examples. Load [default and provenance rules](../defaults-provenance.md)
when defaults or source evidence change, and [benchmarking](../benchmarking.md)
only for a concrete performance question.

## c12 and defu patterns

### Two mergers

This counterexample gives c12 a merger that rejects its own loader controls:

```ts example=counterexample
await loadConfig({
	name: "app",
	merger: mergeConfigInputs,
});
```

Why it fails:

- c12 control keys such as `extends` may be rejected by strict app validation.
- `$append` can be evaluated before the inherited array from an extended file is
  available.
- loader metadata and application semantics become one untestable function.

Use a loader-aware merger before applying application source precedence:

```ts
const loaded = await loadConfig({
	name: "app",
	merger: mergeLayers,
});

const patch = mergeConfigInputs(cliPatch, envPatch, loaded.config);
const config = AppConfigSchema.parse(patch);
```

Mental model:

| Stage | Responsibility |
| --- | --- |
| Base and extended files | The c12 loader merger preserves controls until inheritance resolves. |
| Loaded file contribution | c12 returns an authored sparse object. |
| CLI and environment patches | The application merger applies product precedence. |
| Complete schema | Zod validates runtime values and applies final defaults. |

### Illustrative implementation anatomy

The anonymized implementation example has several small pieces. Map each
responsibility to the active repository before adapting the pattern.

| Piece | File-local role | Why it exists |
|---|---|---|
| `replaceSchema()` | validates `{ $replace: [...] }` envelopes | author can state replacement explicitly |
| `appendSchema()` | validates `{ $append: [...] }` envelopes | author can compose above inherited arrays |
| `prependSchema()` | validates `{ $prepend: [...] }` envelopes | author can place higher-layer values first |
| `arraySchema(item)` | accepts plain array or one operation envelope | one authoring language for arrays |
| `AuthoringSchema` | sparse file shape with operation-capable fields | config files are not runtime configs |
| `LayerSchema` | authoring patch plus c12 root control keys | `extends`, `$env`, `$development`, `$production`, `$test`, `$meta` are loader-stage only |
| `ExportSchema` | object layer or array shorthand | root arrays mean several application patches, not c12 control layers |
| `replace()`, `append()`, `prepend()` | TypeScript helpers returning plain operation data | TS config ergonomics without runtime callbacks |
| `isArray*Operation()` guards | runtime envelope detection | defu callback sees unknown values |
| `resolveOperations()` | recursively lowers operations with no inherited array | lowest-layer operations cannot be resolved by defu pair callbacks |
| `defuMerger` | application pair merge rule | arrays, operations, atomic unions, and copies |
| `c12DefuMerger` | loader-stage pair merge rule | preserves c12 control behavior and defers some operations |
| `mergeLayers()` | c12 `loadConfig({ merger })` adapter | compose c12 layers without strict app parsing |
| `mergeConfigInputs()` | public application merge | high-to-low API, low-to-high evaluation, final sparse validation |
| `normalizeLoadedConfig()` | c12 result to app sparse patch | validates root export and array shorthand |
| `sanitizeConfigInput()` | removes c12-only and undefined fields | public sparse patch must not contain loader leftovers |
| `ConfigSchema.parse()` | complete runtime parse | final defaults and semantic refinements happen once |
| `applyConfigPatch()` | patch over an existing resolved snapshot | Optique hook path avoids reloading dynamic config |

The flow keeps authoring syntax out of executable config:

1. authoring schemas accept ergonomic source syntax.
2. c12 loader merger composes loader layers without final validation.
3. normalize loaded result into a sparse app patch.
4. app merger evaluates source patches by product precedence.
5. standalone operations are lowered.
6. sparse patch schema rejects unresolved authoring syntax.
7. complete Zod schema applies runtime defaults.

### Export and layer validation

The example accepts two root export shapes:

```ts
export default {
	extends: "./base.config.ts",
	$development: { log: { level: "debug" } },
	sources: {
		browser: {
			routes: { $append: ["https://main.example/"] },
		},
	},
};
```

or:

```ts
export default [
	{ outDir: "one" },
	{ log: { level: "debug" } },
];
```

The root object may contain c12 control keys. Array elements are only application
patch shorthand and intentionally cannot contain `extends`, `$env`, or named
environment branches. That prevents a root array from becoming an ambiguous
mini-loader language.

Validation occurs in two places:

1. retained c12 file layers are checked with the export schema so malformed file
   exports fail before source adapters receive them;
2. the normalized merged result is checked with the sparse patch schema so
   operation objects and loader metadata cannot reach runtime consumers.

### Pair-merger mechanics

The example's app merger is a defu callback with this orientation:

```text
target[key] = inherited lower-precedence value
value       = incoming higher-precedence value
namespace   = dotted parent path
```

Returning `true` means “I completed the merge for this property.” The callback
must assign the intended value before returning:

```ts
if (Array.isArray(target[key]) && Array.isArray(value)) {
	target[key] = [...value];
	return true;
}
```

Returning `true` without assigning leaves the lower value in place. Returning
`false` delegates to defu's ordinary scalar/object behavior.

App merger rules:

| Condition | Assignment | Reason |
|---|---|---|
| incoming `$replace` | copy `$replace` array | explicit replacement |
| incoming `$append` and inherited is array | inherited then appended | compose upward |
| incoming `$append` without inherited array | appended array only | standalone operation |
| incoming `$prepend` and inherited is array | prepended then inherited | priority values first |
| incoming `$prepend` without inherited array | prepended array only | standalone operation |
| incoming plain array over inherited array | copy incoming array | arrays replace, no concatenation |
| `namespace === "sources.commoncrawl"` and `key === "crawls"` | copy incoming object | discriminated union is atomic |
| otherwise | return `false` | let defu handle scalar/object merge |

c12 merger difference:

```ts
if ((isAppend(value) || isPrepend(value)) && !Array.isArray(inherited)) {
	return false;
}
return defuMerger(target, key, value, namespace);
```

That `return false` is deliberate. During c12 `extends`, an append in the child
may not yet see the base array. The loader-stage merger must not collapse it too
early. After c12 produces the loaded file patch, the app merger lowers standalone
operations after each layer so the next layer inherits resolved arrays.

### Public merge evaluation

The public API is highest-to-lowest:

```ts
mergeConfigInputs(cliPatch, envPatch, filePatch);
```

The loop evaluates low-to-high:

```text
resolved = {}
merge file over {}; resolve operations
merge env over resolved file; resolve operations
merge CLI over resolved env+file; resolve operations
parse resolved with ConfigPatchSchema
```

The reversal is necessary because operations need inherited values. A caller
should not pass layers low-to-high; the function owns that reversal.

Example:

```ts
mergeConfigInputs(
	{ sources: { browser: { routes: append(["cli"]) } } },
	{ sources: { browser: { routes: prepend(["env"]) } } },
	{ sources: { browser: { routes: ["file"] } } },
);
```

Resolution:

| Source | Operation | Result |
| --- | --- | --- |
| File | Supply `["file"]` | `["file"]` |
| Environment | `prepend(["env"])` | `["env", "file"]` |
| CLI | `append(["cli"])` | `["env", "file", "cli"]` |

### Loaded config normalization

After c12 returns, the example normalizes as follows:

| Loaded value | Normalization |
|---|---|
| `null` or `undefined` | `{}` |
| root array | parse every element as an authoring patch, then `mergeConfigInputs(...items)` |
| root object | parse as one authoring patch, then `mergeConfigInputs(object)` |

Then `resolveConfig()` builds:

```text
filePatch = normalizeLoadedConfig(loaded.config)
envPatch  = readEnvPatch(PROJECT_*)
cliPatch  = PatchSchema.parse(options.patch ?? {})
merged    = mergeConfigInputs(cliPatch, envPatch, filePatch)
sanitized = stripLoaderKeys(stripUndefinedValues(merged))
config    = ConfigSchema.parse(sanitized)
```

Only the final `ConfigSchema.parse()` applies runtime defaults.

### Provenance overlay

The historical example inferred leaf-level provenance after defaults:

If an explicit source contains the leaf path, record the winning source under
the declared precedence. Otherwise, record a schema default only when the final
schema actually inserts that value.

That shortcut loses array contributors and cannot distinguish transforms from
defaults. Use the contribution-time algorithm in
[defaults and provenance](../defaults-provenance.md#merge-and-provenance-algorithm)
for new work. `applyConfigPatch(base, patch, "optique", overrides)` overlays provenance on an
existing resolved snapshot. It preserves earlier provenance when an Optique
source re-emits the same fallback value. It marks leaves as `cli` only when
their option aliases appeared in `argv`; otherwise the origin remains
`optique`, meaning the value came through Optique source resolution rather than
an explicit token.

This distinction matters for `config explain`: “Optique-resolved” is not always
“typed by the user on the command line.”

### Array operations

Given:

```ts
const file = { routes: ["file"] };

const environment = { routes: { $prepend: ["env"] } };

const cli = { routes: { $append: ["cli"] } };
```

Public precedence is `CLI > env > file`, but operation evaluation is low to
high:

Starting from `["file"]`, the environment prepend produces `["env", "file"]`.
The CLI append then produces `["env", "file", "cli"]`. Both sources remain
contributors to the resolved array.

Required tests:

- operation with inherited array;
- operation with no inherited array;
- operation after `extends`;
- operation on operation across three layers;
- empty array replacement;
- no input aliasing;
- provenance records operation source.

### Atomic unions

Wrong merge:

```text
lower:  { kind: "range", from: "2024-01", to: "2024-02" }
higher: { kind: "named", crawls: ["CC-MAIN-2024-10"] }
result: { kind: "named", crawls: [...], from: "...", to: "..." }
```

Right rule: replace the whole value at schema-known union paths.

Do not make every object atomic. Ordinary config objects still merge by field.
Only union-like fields and explicitly atomic fields replace as a unit.

