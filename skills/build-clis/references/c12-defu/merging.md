# Evaluate and merge configuration deliberately

Implementation algorithm, dynamic factories, evaluation order, algebra, arrays, unions and provenance.

Read the [guide index](../c12-defu.md) to select adjacent decisions. The
[shared quality contract](../../../../guides/software-quality.md) owns common engineering obligations.
Use the target project's current instructions and selected tools.

Read [version and ownership evidence](loading.md#evidence-and-version-lines)
first. Load [the runtime/config cluster](../unjs-runtime-config.md) when module
loading, syntax formats, package metadata, filesystem paths or URLs also change.

## Implementation algorithm

The illustrative resolver uses this algorithm. Check each step against the
active repository's merge contract before adapting local fields or helpers.

1. authoring operation schemas.
2. authoring patch schema.
3. c12 layer schema with loader control keys.
4. c12 loader merger.
5. loaded config normalization.
6. CLI/env/file sparse patch merge with operation lowering after each layer.
7. sparse patch validation.
8. c12 metadata and undefined stripping.
9. complete runtime schema parse.
10. provenance build or overlay.

Definitions:

| Function or schema | Job |
|---|---|
| `arraySchema(item)` | allow plain arrays, `$replace`, `$append`, and `$prepend` in authored files |
| `AuthoringSchema` | validate sparse config files before operations are lowered |
| `LayerSchema` | allow root c12 controls such as `extends`, `$env`, and named env branches |
| `ExportSchema` | accept object export or array shorthand |
| `resolveOperations()` | convert unresolved operation envelopes to arrays when no inherited value exists |
| `defuMerger` | apply application merge exceptions inside defu pair merging |
| `c12DefuMerger` | defer append/prepend without inherited arrays during c12 loading |
| `mergeLayers()` | c12-only custom merger |
| `mergeConfigInputs()` | public app merger, called highest-to-lowest but evaluated low-to-high |
| `normalizeLoadedConfig()` | convert c12 output into an app sparse patch |
| `sanitizeConfigInput()` | remove `extends`, `$meta`, and `undefined` before final sparse validation |
| `applyConfigPatch()` | merge one parsed Optique patch over an existing resolved config snapshot |

The app merger callback handles only exceptions:

| Incoming value | Merge action |
| --- | --- |
| `$replace` | Copy the replacement array. |
| `$append` with an inherited array | Keep inherited entries, then append. |
| `$append` alone | Use the appended entries. |
| `$prepend` with an inherited array | Put new entries before inherited entries. |
| `$prepend` alone | Use the prepended entries. |
| Plain array over an array | Copy the incoming array. |
| `sources.commoncrawl.crawls` object | Replace the value atomically. |
| Other fields | Return `false` and let defu handle the field. |

The c12 merger changes one rule:

When an append or prepend has no inherited array during c12 loading, return
`false` and defer lowering until inherited layers are available.

c12 may still be about to merge an extended base layer. Lowering too early loses
the chance to compose with that inherited array.

The public app merge reverses caller order:

```text
caller order:    CLI, env, file
evaluation order: file, env, CLI
```

Lower standalone operations after each application-layer merge, then validate
the final sparse patch. That parse rejects remaining operation envelopes and
loader-only fields before they reach the runtime schema.

## Dynamic factories and jiti

Use a whole-config factory when configuration depends on typed load
context:

```ts
export default defineConfig(({ cwd, environment }) => ({
	root: cwd,
	output: environment === "production" ? "./dist" : "./tmp",
}));
```

Keep factories:

- deterministic for a supplied context;
- side-effect-light;
- bounded and cancellable if asynchronous behavior is allowed;
- free of command execution;
- validated immediately after evaluation;
- evaluated once per CLI invocation.

jiti is a code loader, not a sandbox. A TypeScript config module can execute
arbitrary code with the process's permissions. Treat config trust like code
trust. Do not load untrusted project configuration during `--help`, completion,
or other early surfaces unless the product explicitly requires it.

Avoid arbitrary field-level callback functions. They cannot be represented in
JSON/JSONC, complicate provenance, and introduce hidden evaluation order. Use
serializable operations for merge behavior and reserve a whole-config factory
for actual computation.

Two-pass parsing can accidentally evaluate a factory twice. Count executions in
an integration test:

```ts
let loads = 0;
export default defineConfig(() => {
	loads += 1;
	return { output: `./run-${loads}` };
});
```

The public command should observe one load and a stable value. A test-only
counter can live in a fixture module or write to a temporary marker.

## Precedence and evaluation order

Document caller precedence from highest to lowest:

```text
CLI/programmatic patch
  > environment patch
  > explicit/project config
  > user/global/preset layers if enabled
  > derived default
  > runtime-schema default
```

Evaluate compositional operations from the foundation upward:

Call `mergeConfigInputs(cli, env, file)` in priority order. Internally, resolve
the file first, then the environment, then the CLI.

This difference is essential. An environment prepend needs a resolved file
array, and a CLI append needs the result of both.

Ignore missing layers, not meaningful falsy leaves. Preserve `false`, `0`, an
explicit empty string where schema-valid, and an empty array. Define `null`
semantics per field or reject it; do not let a generic merge library decide.

Apply derived and schema defaults after authored precedence. A higher sparse
layer must not receive defaults that mask lower authored values.

## Merge algebra

Classify every field:

| Category | Default rule |
|---|---|
| Scalar leaf | Higher defined value wins |
| Ordinary object | Recursively merge properties |
| Plain array | Higher array replaces complete lower array |
| Operation-capable array | Apply declared operation to resolved inherited array |
| Discriminated union | Higher branch replaces atomically |
| Default | Apply once after sparse merge |

Do not inherit defu's array concatenation as accidental product behavior. A
route list, sink list, schema list, seed module list, or status filter may need
replacement, ordered composition, or deduplication. Decide path by path.

Use a custom defu merger for pairwise exceptions. The guards below are
application-owned checks against strict operation schemas; `setMergedValue`
owns the generic property assignment. The complete resolver validates each
authored patch before calling this fragment:

```ts example=fragment
/** Installed defu callback contract; verify its value orientation before adoption. */
type Merger = Parameters<typeof createDefu>[0];

/** Applies array and schema-known union rules before ordinary defu merging. */
const merger: Merger = (target, key, incoming, namespace) => {
	const inherited = target[key];

	if (isReplace(incoming)) {
		setMergedValue(target, key, structuredClone(incoming.$replace));
		return true;
	}

	if (isAppend(incoming)) {
		setMergedValue(
			target,
			key,
			Array.isArray(inherited)
				? structuredClone([...inherited, ...incoming.$append])
				: structuredClone(incoming.$append),
		);
		return true;
	}

	if (isPrepend(incoming)) {
		setMergedValue(
			target,
			key,
			Array.isArray(inherited)
				? structuredClone([...incoming.$prepend, ...inherited])
				: structuredClone(incoming.$prepend),
		);
		return true;
	}

	if (Array.isArray(incoming)) {
		setMergedValue(target, key, structuredClone(incoming));
		return true;
	}

	if (namespace === "sources.commoncrawl" && key === "crawls") {
		setMergedValue(target, key, structuredClone(incoming));
		return true;
	}

	return false;
};
```

Inspect the installed defu callback orientation. In the
[defu contract](https://github.com/unjs/defu),
`target[key]` is the inherited lower value and `incoming` is the higher layer.
A callback that returns `true` without assigning the intended value can keep the
wrong side.

Isolate the required generic indexed-assignment assertion in one documented
helper. Do not scatter unsafe casts through the merger.

Copy arrays and mutable nested operation values. This policy accepts serializable
configuration data after factory evaluation; it does not promise to clone
functions or resource handles. The resolved config must not alias caller inputs.

## Declarative array operations

Use serializable data:

```ts
/** Records complete replacement and copies the caller's array container. */
export function replace<const T>(values: readonly T[]) {
	return { $replace: [...values] } as const;
}

/** Records values to place after inherited entries; duplicates remain meaningful. */
export function append<const T>(values: readonly T[]) {
	return { $append: [...values] } as const;
}

/** Records values to place before inherited entries without mutating the source. */
export function prepend<const T>(values: readonly T[]) {
	return { $prepend: [...values] } as const;
}
```

Define exact semantics:

| Authored value | Inherited `[A, B]` | No inherited value |
|---|---|---|
| `[C]` | `[C]` | `[C]` |
| `{ $replace: [C] }` | `[C]` | `[C]` |
| `{ $append: [C] }` | `[A, B, C]` | `[C]` |
| `{ $prepend: [C] }` | `[C, A, B]` | `[C]` |

Raw pairwise defu reduction may never call the custom merger for a standalone
operation. Normalize operations that have no inherited value after each layer:

```ts
/** Lowers remaining operation envelopes after inherited layers have resolved. */
function resolveStandalone(value: unknown): unknown {
	if (isReplace(value)) return value.$replace.map(resolveStandalone);
	if (isAppend(value)) return value.$append.map(resolveStandalone);
	if (isPrepend(value)) return value.$prepend.map(resolveStandalone);
	if (Array.isArray(value)) return value.map(resolveStandalone);
	if (!isPlainRecord(value)) return value;
	return Object.fromEntries(
		Object.entries(value).map(([key, child]) => [key, resolveStandalone(child)]),
	);
}
```

Resolve one layer at a time from low to high so an operation never receives an
unresolved operation object as its inherited value.

Do not silently deduplicate. Duplicates may be meaningful. If a field needs
set-like behavior, specify equality, normalization, ordering, and provenance as
field semantics outside the generic merger.

## Atomic unions and special fields

Recursively merging discriminated union branches creates impossible hybrids:

```text
lower:  { kind: "range", from: "A", to: "B", limit: 3 }
higher: { kind: "named", crawls: ["C"] }
wrong:  { kind: "named", crawls: ["C"], from: "A", to: "B", limit: 3 }
```

Replace the entire value when the higher layer selects a new branch. Key the
exception by a schema-known path, not a broad “objects with a `kind` key” guess.

Other fields may need atomic replacement: credential providers, output
destinations, retry strategies, database connection modes, authentication
methods, and deployment targets. Inventory unions when schemas change.

## Provenance and inspection

Return normalized c12 layers alongside the runtime config. Preserve at least:

- source kind;
- resolved path or package/preset identifier;
- environment/extends relationship;
- authored sparse contribution;
- evaluation order;
- load timestamp or revision where reproducibility matters.

Maintain per-field contributors if `config explain` is promised:

```ts
/** Public-safe contribution recorded while resolving one configuration source. */
const EvidenceSchema = z.strictObject({
	/** Stable identifier joining this contribution to the source inventory. */
	source: z.string().min(1),
	/** Action applied at this field, including default insertion. */
	operation: z.enum(["set", "replace", "append", "prepend", "default"]),
	/** Explanation already filtered by the route's disclosure policy. */
	detail: z.string().optional(),
});

/** Public-safe evidence for one resolved field; raw secret values stay private. */
const ValueProvenanceSchema = z.strictObject({
	/** Canonical config path, independent of source aliases. */
	path: z.string(),
	/** One scalar winner or all surviving array contributors in application order. */
	contributors: z.array(EvidenceSchema).min(1),
	/** Earlier contributors superseded by the winning replacement. */
	shadowed: z.array(EvidenceSchema).default([]),
});
```

`config files` must report every contributing layer, not only the final
`_configFile`. `config explain` must report actual winners and shadowed values,
not print a static precedence list.

Redact secrets before rendering resolved config or provenance. Avoid serializing
executable source or arbitrary error objects into support output.

