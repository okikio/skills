# Load sources without losing control fields

Version evidence, ownership, configuration shapes, stages, loader capabilities and two mergers.

Read the [guide index](../c12-defu.md) to select adjacent decisions. The
[shared quality contract](../../../../guides/software-quality.md) owns common engineering obligations.
Use the target project's current instructions and selected tools.

Read [version and ownership evidence](loading.md#evidence-and-version-lines)
first. Load [the runtime/config cluster](../unjs-runtime-config.md) when module
loading, syntax formats, package metadata, filesystem paths or URLs also change.

## c12, defu, and jiti configuration manual

### Contents

- [Evidence and version lines](loading.md#evidence-and-version-lines)
- [Responsibility map](loading.md#responsibility-map)
- [Configuration shapes](loading.md#configuration-shapes)
- [Resolution stages](loading.md#resolution-stages)
- [c12 loading capabilities](loading.md#c12-loading-capabilities)
- [Two mergers](loading.md#two-mergers)
- [Dynamic factories and jiti](merging.md#dynamic-factories-and-jiti)
- [Precedence and evaluation order](merging.md#precedence-and-evaluation-order)
- [Merge algebra](merging.md#merge-algebra)
- [Declarative array operations](merging.md#declarative-array-operations)
- [Atomic unions and special fields](merging.md#atomic-unions-and-special-fields)
- [Provenance and inspection](merging.md#provenance-and-inspection)
- [Configuration mutation](verification.md#configuration-mutation)
- [Validation stages](verification.md#validation-stages)
- [Testing strategy](verification.md#testing-strategy)
- [Failure signatures](verification.md#failure-signatures)
- [Extension checklist](verification.md#extension-checklist)
- [Sources and freshness](verification.md#sources-and-freshness)

### Evidence and version lines

Use the active repository's configuration contract to define merge policy.
The `packages/config` owner below is an anonymized illustrative resolver,
adapted from a historical project review. Its local schemas and helpers are
example application code, not maintained exports from c12 or defu.

The historical example resolved c12 3.3.4 and c12 4.0.0-beta.5, with jiti 2.7.0
and defu 6.1.7. Its CLI selected c12 4 beta while other consumers could resolve
c12 3. These versions describe that example. Verify the active graph before
using its layer fields, loader options, defaults, or TypeScript-loading behavior.

Before changing config code:

1. identify which manifest owns the active resolver;
2. trace the exact c12 instance imported by that resolver;
3. inspect its public types and the lockfile-resolved jiti/defu versions;
4. inspect actual `loadConfig()` options, not c12 defaults from memory;
5. create a temporary project and execute discovery, `extends`, environment,
   factory, and malformed-export cases through the public resolver.

### Responsibility map

| Owner | Responsibilities | Exclusions |
|---|---|---|
| c12 | File discovery, supported formats, RC/package/global sources when enabled, `extends`, environment layers, config factories, watch/update features, layer metadata | Application merge semantics, domain defaults, final runtime validation |
| jiti | Runtime loading/evaluation of TypeScript and JavaScript config modules where c12 uses it | Configuration precedence or trust policy |
| defu | Default-style recursive pair merge and custom merger hook | Complete multi-layer operation language or final schema validation |
| application resolver | Enabled sources, trust policy, precedence, low-to-high evaluation, operations, atomic fields, sanitation, provenance | Parser token grammar |
| Zod/Valibot | Authored shape, sparse patch, resolved runtime config, transformations, defaults | Discovery or code evaluation |
| Optique | CLI/environment/config bindings and early config selection | Project inheritance and merge policy |

Do not hide ownership inside a generic `loadConfig()` call. c12 defaults are
still product behavior if the application leaves them enabled.

### Configuration shapes

Keep at least three schemas:

| Shape | Contains | Must not contain |
|---|---|---|
| Authoring patch | Partial fields, ergonomic strings, shorthands, array operations, dynamic factory result | Runtime-only derived state |
| Resolved sparse patch | Normalized ordinary data, plain arrays, no defaults unless explicitly authored | `$append`, `$prepend`, `$replace`, c12 metadata |
| Runtime configuration | Complete values, defaults, normalized aliases, semantic values | Missing required values, authoring operations |

Example:

```ts
/** Accepts sparse file syntax while preserving explicit array operations. */
const AuthoringSchema = z.object({
	/** Route contribution, evaluated after c12 has loaded inherited layers. */
	routes: z.union([
		z.array(z.string()),
		z.strictObject({
			/** Adds these routes after the inherited array, preserving duplicates. */
			$append: z.array(z.string()),
		}),
		z.strictObject({
			/** Adds these routes before the inherited array, preserving duplicates. */
			$prepend: z.array(z.string()),
		}),
		z.strictObject({
			/** Discards all inherited routes, including when this array is empty. */
			$replace: z.array(z.string()),
		}),
	]).optional(),
});

/** Accepts normalized contributions with no loader or operation syntax. */
const PatchSchema = z.object({
	/** Complete route contribution; omission leaves lower-priority values eligible. */
	routes: z.array(z.string()).optional(),
});

/** Validates executable URLs and applies the final empty-workload default. */
const RuntimeSchema = z.object({
	/** Resolved absolute URLs, in the order selected by the merger. */
	routes: z.array(z.url()).default([]),
});
```

Infer types from schemas. Do not maintain handwritten parallel interfaces that
can drift from accepted input or output.

### Resolution stages

Use one explicit pipeline:

1. select cwd, explicit path, environment, and source policy.
2. c12 discovers and evaluates authored file layers.
3. validate every retained authored layer.
4. normalize c12 exports and metadata.
5. build sparse environment patch.
6. build sparse CLI/programmatic patch.
7. merge highest-priority inputs using low-to-high evaluation.
8. remove authoring operations and loader-only metadata.
9. validate resolved sparse patch.
10. apply defaults and semantic transformations once.
11. return runtime config plus provenance.

The illustrative resolver calls c12 with an intentionally narrow source policy:

```ts
await loadConfig({
	cwd,
	name: "project",
	configFile: resolvedConfigFile,
	configFileRequired: Boolean(resolvedConfigFile),
	rcFile: false,
	globalRc: false,
	packageJson: false,
	dotenv: false,
	envName: false,
	omit$Keys: true,
	merger: mergeLayers,
	context,
});
```

These options disable RC, global RC, package metadata, dotenv, and named
environment layers in the illustrated version. Select enabled sources from
the product contract and verify them against the installed c12 version. The
loader-aware merger preserves c12 controls until loading is complete.

### c12 loading capabilities

Decide each capability explicitly:

- conventional named config discovery;
- explicit config path and missing-explicit-file failure;
- JavaScript/TypeScript module loading;
- JSON, JSONC, YAML, or TOML according to installed support and product policy;
- `extends` chains and preset packages;
- environment-specific config branches;
- RC, user/global RC, and package metadata sources;
- dotenv loading and mutation policy;
- dynamic whole-config factories with a typed context;
- layer metadata and config-file provenance;
- watching/reloading;
- configuration creation/update hooks.

Do not enable remote `extends` casually. Remote presets expand the trust and
reproducibility requirement. Prefer installed, version-pinned presets. If remote
fetching is allowed, document protocol, cache, integrity, offline behavior,
credentials, redirects, and failure policy.

Resolve relative paths against their owning layer when the field semantics
require it. Do not resolve all paths against the process cwd after layers from
several directories have merged.

Define environment layer position. c12 discovery order is not automatically the
same as the product's public precedence. Prove it with conflicting values.

### Two mergers

c12 and the application resolver need different merge functions.

The c12 merger runs while c12 is still discovering and composing file layers. It
must preserve loader metadata and control fields long enough for c12 to consume
them: `extends`, environment branches, config-file layer metadata, and dynamic
factory results. It may normalize enough structure for layer composition, but it
must not run the complete runtime schema or reject loader-only keys too early.

The public application merger runs after c12 has loaded authored layers. It owns
product semantics: CLI/environment/config precedence, low-to-high operation
evaluation, plain-array replacement, operation-capable arrays, atomic
discriminated unions, strict unknown-key rejection, and final sparse patch
validation.

Do not pass the strict application merger directly as c12's `merger`. That can
reject `extends` before c12 processes it, and it can evaluate `$append` or
`$prepend` before inherited arrays from extended layers are available.

Use this shape:

```text
c12DefuMerger
  preserves loader metadata and c12 control fields
  composes config-file layers
  defers standalone array operations until inherited layers exist

mergeConfigInputs
  accepts only application-authored sparse patches
  applies explicit field semantics
  strips authoring operations
  validates one resolved sparse patch
```

Add an integration fixture where a top-level config file both `extends` a base
file and appends to an array from that base. The expected result proves c12
processed `extends` before the application merger validated the sparse output.

