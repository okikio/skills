# Defaults and provenance across Optique, c12, defu, and Zod

Load this reference when defaults feel duplicated, an omitted CLI option masks
configuration, help cannot describe runtime behavior, or `config explain` must
show why a value won.

## Contents

1. [The three representations](#the-three-representations)
2. [Default kinds and owners](#default-kinds-and-owners)
3. [`@optique/zod` is an adapter](#optiquezod-is-an-adapter)
4. [Zod v4 default semantics](#zod-v4-default-semantics)
5. [The complete resolution pipeline](#the-complete-resolution-pipeline)
6. [A field descriptor pattern](#a-field-descriptor-pattern)
7. [A provenance envelope](#a-provenance-envelope)
8. [Merge and provenance algorithm](#merge-and-provenance-algorithm)
9. [Arrays, objects, and union branches](#arrays-objects-and-union-branches)
10. [Evidence limits](#evidence-limits)
11. [Implementation sequence](#implementation-sequence)
12. [Required tests](#required-tests)

## The three representations

Do not use one schema as all three of these objects:

| Representation | Meaning | May contain defaults? |
|---|---|---|
| Authored input | File syntax, shorthands, array operations, aliases | No executable defaults |
| Sparse patch | Facts contributed by one source | No |
| Complete runtime config | Final executable values after precedence | Yes |

The key invariant is:

```text
absence in a source patch means “this source made no decision”
```

Turning absence into a value before precedence resolution manufactures a
decision and can make a lower source unreachable.

## Default kinds and owners

The word “default” describes different behavior. Name the kind in code review.

| Kind | Owner | Materializes during parse? | Participates in provenance? |
|---|---|---:|---:|
| Help/documentation default | Optique term metadata | No | No |
| Parser-local fallback | Optique `withDefault()` or equivalent | Yes | Only when parser is sole owner |
| Deferred handler fallback | Optique `deferredValue()` | When invoked | Yes, as a distinct deferred source |
| Derived source | Source adapter | Yes, as a low-priority patch | Yes |
| Runtime default | Complete Zod schema | After source merge | Yes, as `runtime-default` |
| Recovery value | Zod `.catch()` | After validation error | Yes, as recovery, never ordinary default |

Use this decision table:

| Question | Mechanism |
|---|---|
| Should help/man describe the value while omission stays absent? | Help-only metadata |
| Is Optique the only possible owner of the setting? | Parser-local default may be valid |
| Does evaluation require a prompt, secret store, or handler resource? | `deferredValue()` |
| Is it computed deterministically from already resolved context? | Derived source |
| Is it the final fallback for executable configuration? | Zod `.default()` or `.prefault()` |
| Should invalid user input silently become a fallback? | Usually reject; do not use `.catch()` casually |

## `@optique/zod` is an adapter

`@optique/zod` lets an Optique value parser use a Zod schema for one parsed
value. It can improve diagnostics, transformations, and metadata. It does not
make the Zod schema the owner of multi-source precedence.

```ts
import { option } from "@optique/core/primitives";
import { optional } from "@optique/core/modifiers";
import { zod } from "@optique/zod";
import * as z from "zod";

/** Accepts an absolute URL without inventing a value for an absent source. */
const EndpointSchema = z.url();

/** Leaves the endpoint absent when this invocation supplies no option. */
const endpointTerm = optional(option(
	"--endpoint",
	zod(EndpointSchema, { placeholder: "https://example.com" }),
));
```

The placeholder documents or supports parsing machinery. It is not an entered
value, a config fallback, or provenance. Parsing no `--endpoint` must still
produce absence.

This counterexample hides a runtime policy inside a scalar adapter. It does
not implement precedence between sources; an omitted optional term can still
skip the value parser entirely.

```ts example=counterexample
zod(z.url().default("https://api.example.test"));
```

Instead, share a non-defaulted leaf schema and apply the default only in the
complete object:

```ts
/** Validates a contributed endpoint before source precedence is resolved. */
const EndpointSchema = z.url();

/** Contains only values explicitly contributed by this CLI invocation. */
const CliPatchSchema = z.object({
	/** Service address; omission leaves lower-priority sources eligible. */
	endpoint: EndpointSchema.optional(),
});

/** Supplies the endpoint only after all authored sources have been merged. */
const RuntimeConfigSchema = z.object({
	/** Service address used by the HTTP adapter. */
	endpoint: EndpointSchema.default("https://api.example.test"),
});
```

For a finite vocabulary, prefer an Optique `choice()` built from the schema’s
options when the installed version supports it. That lets Optique generate
choices and suggestions directly. Use the Zod adapter for scalar validation or
transformations that Optique should perform at token parse time.

## Zod v4 default semantics

Zod v4 `.default(value)` returns the default when input is `undefined`; the
default must already satisfy the schema’s output type. It can short-circuit
transforms. `.prefault(value)` supplies an input value and then runs the normal
parse pipeline.

```ts
/** Removes surrounding whitespace and one trailing directory separator. */
const DirectorySchema = z.string()
	.trim()
	.transform((value) => value.replace(/\/$/, ""));

/** Uses an already normalized output value without rerunning transforms. */
const DirectSchema = DirectorySchema.default("./dist");
/** Sends fallback input through the same normalization as authored input. */
const ParsedSchema = DirectorySchema.prefault(" ./dist/ ");

DirectSchema.parse(undefined); // "./dist"; default is already output-shaped
ParsedSchema.parse(undefined); // "./dist"; fallback passes through trim + transform
```

Choose by shape, not preference:

| Fallback is shaped like | Use |
|---|---|
| Final output after transforms | `.default()` |
| Raw input that must be normalized/refined | `.prefault()` |
| Invalid-input recovery policy | `.catch()`, with explicit provenance and tests |

Nested defaults require deliberate object construction. If the outer object is
optional and absent, an inner default may never run unless the outer schema
receives an input object:

```ts
/** Defines the executable diagnostic policy once source resolution is complete. */
const LoggingSchema = z.object({
	/** Lowest emitted severity; ordinary runs begin at info. */
	level: z.enum(["debug", "info", "warn", "error"]).default("info"),
	/** Human text by default; JSON is an explicit automation choice. */
	format: z.enum(["pretty", "json"]).default("pretty"),
});

/** Constructs the logging object so its field defaults can run. */
const RuntimeConfigSchema = z.object({
	/** Empty input activates the inner defaults when logging is absent. */
	logging: LoggingSchema.prefault({}),
});
```

Test the exact composed schema. Zod object composition can change where
refinements and transformations live; do not infer behavior from a leaf schema.

## The complete resolution pipeline

Optique produces the sparse CLI patch. The environment adapter, c12 loader,
and derived-value source produce their own sparse contributions. The resolver
merges them in the declared order while recording provenance. The complete Zod
schema then validates the resolved configuration and applies remaining defaults.
Record those defaults in the same evidence model so the runtime value and its
explanation come from one resolution process.

Recommended precedence:

```text
explicit CLI > environment > resolved project config > derived > runtime default
```

The public merge API may list inputs highest-to-lowest for readability. A
pairwise merger that evaluates append/prepend operations must usually walk
lowest-to-highest internally:

The application owns `mergePair`, `resolveOperations`, and `isPlainRecord`; their implementations
must enforce the array and union rules below. This fragment returns a sparse
patch. Only the final schema can establish that required fields exist.

```ts example=fragment
/** Resolves sparse source layers without manufacturing required fields. */
export function mergeConfigInputs(
	...highestToLowest: readonly (Record<string, unknown> | null | undefined)[]
): Record<string, unknown> {
	let resolved: Record<string, unknown> = {};
	for (const layer of highestToLowest.toReversed()) {
		if (layer == null) continue;
		const next = resolveOperations(mergePair(layer, resolved));
		if (!isPlainRecord(next)) throw new TypeError("Config patch must remain an object");
		resolved = next;
	}
	return resolved;
}
```

The c12 `merger` and the application merger are separate. The c12 merger must
preserve loader control fields long enough for `extends`, environment branches,
and config factories to resolve. Strict patch validation belongs after c12 has
finished producing application data.

Normalize each application layer before applying the next. Otherwise, a
lowest-priority `{ $append: ["file"] }` can remain an operation object instead
of becoming the array inherited by a later append. The concrete resolver
validates the resulting sparse patch before the complete runtime schema.

## A field descriptor pattern

Repeated literals drift. For important source-bearing fields, store shared
facts without pretending all libraries consume the same object:

```ts
/** Shares timeout facts while leaving each adapter's behavior explicit. */
const timeoutField = {
	/** Public option spelling registered with Optique. */
	cli: "--timeout",
	/** Environment key read only by the executable's source adapter. */
	env: "APP_TIMEOUT",
	/** Canonical path in both the sparse patch and complete config. */
	configPath: ["timeoutSeconds"] as const,
	/** Help text states the effect and the unit. */
	description: "Abort an HTTP request after this many seconds.",
	/** Final runtime fallback, displayed in help without filling sparse patches. */
	documentedDefault: 30,
	/** Shared validation for contributed and defaulted values. */
	valueSchema: z.number().int().positive(),
} as const;

/** Preserves absence until all source layers have been considered. */
const CliPatchSchema = z.object({
	/** Request timeout in seconds when this invocation supplies it. */
	timeoutSeconds: timeoutField.valueSchema.optional(),
});

/** Produces the complete timeout policy consumed by the HTTP adapter. */
const RuntimeConfigSchema = z.object({
	/** Positive request deadline in seconds; the HTTP adapter converts units. */
	timeoutSeconds: timeoutField.valueSchema.default(
		timeoutField.documentedDefault,
	),
});
```

Adapters may derive their parser term, env key, authoring field, help text, and
runtime default from this descriptor. Keep adapter construction explicit so a
library upgrade cannot silently change all interfaces.

## A provenance envelope

Return the usable config and its explanation together:

```ts
/** Identifies which resolution stage contributed a value. */
type SourceKind =
	| "cli"
	| "environment"
	| "config"
	| "derived"
	| "runtime-default"
	| "recovery";

/** Public-safe evidence recorded when a source contributes a field. */
interface Contribution {
	/** Stage that supplied the value, including explicit recovery policies. */
	readonly source: SourceKind;
	/** Stable ID joining this contribution to its source descriptor. */
	readonly sourceId: string;
	/** Canonical config path, independent of an alias used in argv or a file. */
	readonly path: readonly (string | number)[];
	/** Action applied to the inherited value at this path. */
	readonly operation: "set" | "append" | "prepend" | "replace" | "default";
	/** True only when the source explicitly contained this field. */
	readonly explicit: boolean;
	/** Value after the route's secret policy has removed sensitive content. */
	readonly redactedValue: unknown;
}

/** Records the surviving contributions and the values replaced at one field path. */
interface FieldDecision {
	/** One scalar/branch winner, or all surviving array contributors in application order. */
	readonly contributors: readonly Contribution[];
	/** Lower-priority contributions replaced at this path, in resolution order. */
	readonly shadowed: readonly Contribution[];
}

/** In-memory result; raw config may contain secrets and is never printed directly. */
interface ConfigResult<T> {
	/** Version of the evidence format consumed by explain renderers. */
	readonly schemaVersion: 1;
	/** Executable config, retained only in the owning command's memory. */
	readonly value: T;
	/** Canonical field paths mapped to public-safe resolution evidence. */
	readonly decisions: Readonly<Record<string, FieldDecision>>;
	/** Source inventory used to explain contributors without loading them again. */
	readonly sources: readonly {
		/** ID used by each contribution from this source. */
		readonly sourceId: string;
		/** Source stage; this does not by itself imply precedence. */
		readonly kind: SourceKind;
		/** Public-safe location, omitted when location disclosure is not allowed. */
		readonly location?: string;
	}[];
}
```

The serialized explain envelope uses the versioned evidence fields and a
separately redacted config view. It must not serialize `ConfigResult.value`
directly. Human `config explain` output renders the same evidence rather than
running a second resolver. Redact structured values and source locations before
formatting or passing them to LogTape.

## Merge and provenance algorithm

Do not reconstruct provenance by comparing the final value with source values.
Equal values can have different authorship. Record decisions while resolving.

For each normalized source layer:

1. Preserve whether every field was absent or explicitly present.
2. Convert source-native names to canonical application paths.
3. Validate the sparse patch without defaults.
4. Attach `{ source, sourceId, explicit: true }` to present fields.
5. Merge lowest-to-highest so operation order is meaningful.
6. At each affected path, record the contribution and operation.
7. When a higher scalar or atomic branch replaces a value, mark the earlier
   contribution as shadowed.
8. For append/prepend, retain every contributing source in execution order.
9. After authored sources resolve, apply derived values only to absent paths.
10. Parse with the complete Zod schema.
11. Compare pre-default and post-default structure by presence, not value. Add a
    `runtime-default` decision for paths materialized by Zod.
12. Redact values and source locations before exposing the envelope.

Conceptual implementation:

```ts
for (const layer of lowestToHighest) {
	for (const contribution of flattenPresentFields(layer.patch, layer.meta)) {
		applyContribution(valueDraft, contribution, decisionDraft, mergePolicy);
	}
}

applyDerived(valueDraft, decisionDraft, derivedPatch);

const beforeDefaults = structuredClone(valueDraft);
const value = RuntimeConfigSchema.parse(beforeDefaults);
recordMaterializedDefaults(beforeDefaults, value, decisionDraft);
```

`recordMaterializedDefaults()` needs schema-owned default metadata for perfect
accuracy when transforms create or remove keys. Do not label every post-parse
difference a default: transforms are a separate operation. A robust
implementation either records defaults through field descriptors or separates
normalization from default materialization into observable passes.

## Arrays, objects, and union branches

| Shape | Default merge rule | Provenance rule |
|---|---|---|
| Scalar | Higher explicit value replaces lower | One winner, lower values shadowed |
| Ordinary object | Merge known properties recursively | Decision per leaf path |
| Plain array | Higher array replaces lower | Array-level winner unless element identity is specified |
| Empty array | Explicitly clears inherited values | Must remain an explicit winner |
| Append/prepend | Evaluate against inherited array | Record all ordered contributors |
| Discriminated union | Replace branch atomically at schema-known path | Branch-level winner; old branch fields shadowed |
| Secret | Same merge behavior | Value always redacted in public envelope |

Do not invent per-element array provenance unless elements have stable identity.
If routes have IDs, define merge and explanation by ID. If they do not, explain
the array as one value plus ordered operations.

## Evidence limits

Optique normally yields the selected value, not necessarily a complete token
trace proving whether the same value came from an explicit token or a source
fallback. Provenance must be based on evidence the installed integration
actually exposes.

Use this hierarchy:

1. Parser/integration metadata that explicitly identifies the winning source.
2. A separately parsed minimal presence term for explicitly supplied aliases.
3. Raw-token inspection for exact registered aliases and `--name=value` forms.
4. Value comparison only as a last resort, and label it inferred.

Never infer that CLI was absent because its value equals config. The user may
have explicitly supplied the same value. Test canonical names, short aliases,
hidden compatibility aliases, repeated options, and negated flags.

## Implementation sequence

1. Inventory every default and classify it with the owner table.
2. Define authored, sparse, and complete schemas separately.
3. Remove defaults from source-bearing Optique terms and patch schemas.
4. Keep scalar Zod adapters non-defaulted.
5. Add help-only default metadata and prove omission remains absent.
6. Select `.default()` versus `.prefault()` from input/output shape.
7. Load c12 once and preserve its loader metadata until loading completes.
8. Normalize each layer to one sparse patch vocabulary.
9. Implement and unit-test the pair merger before adding provenance.
10. Record provenance during merge, not after it.
11. Apply complete Zod validation and record runtime defaults.
12. Configure LogTape after bootstrap controls are known; redact the envelope.
13. Inject `{ config, provenance, logger }` into handlers.
14. Verify help, config explain, runtime behavior, and the installed artifact.

## Required tests

| Scenario | Assertion |
|---|---|
| CLI omitted, env present | Env wins; CLI has no contribution |
| CLI omitted, config present | Config wins; runtime default is not applied |
| All authored sources absent | Zod materializes one runtime default decision |
| Explicit CLI equals config | CLI still wins; config is shadowed |
| Help-only default | Help/man contains it; parsed patch omits the field |
| Zod adapter placeholder | Never appears in patch, config, or provenance |
| `.default()` after transform | Test documents short-circuit behavior |
| `.prefault()` after transform | Fallback passes through transform/refinement |
| Nested object absent | Intended nested defaults do or do not materialize explicitly |
| `false`, `0`, empty string | Preserved or rejected by schema policy, never treated as absence |
| Empty array | Explicitly clears inherited array |
| Append/prepend | Value and ordered contributors are both correct |
| Atomic union branch change | No fields leak from the lower branch |
| Dynamic config factory | Side-effect counter proves one evaluation |
| Secret contribution | Redacted in human output, JSON, logs, and errors |
| Recovery fallback | Marked `recovery`, never `runtime-default` |

See [testing.md](../../../references/testing.md) for executable test layers and
[benchmarking.md](benchmarking.md) for measuring the cost of resolution and
provenance without weakening these invariants.
