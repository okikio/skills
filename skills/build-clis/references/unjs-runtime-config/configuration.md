# Load and merge layered configuration

c12 sources and evaluation plus defu merge behavior and application policy.

Read the [guide index](../unjs-runtime-config.md) to select adjacent decisions. The
[shared quality contract](../../../../guides/software-quality.md) owns common engineering obligations.
Use the target project's current instructions and selected tools.

Read the [dated version evidence](loading.md#verified-versions-and-evidence-limit)
first. Load [application merge policy](../c12-defu.md) for field semantics and
provenance, and [output ownership](../output.md) when a dependency writes diagnostics.

## c12 configuration loading

### v4 default behavior that must be made explicit

For c12 4.0.0-beta.5, the published runtime establishes these defaults:

- `cwd` resolves from `process.cwd()`;
- `name` defaults to `config`;
- `configFile` defaults to `config`, or `<name>.config` for another name;
- `rcFile` defaults to `.<name>rc`, so local RC loading is enabled unless set
  to `false`;
- `globalRc` is opt-in, but can add workspace and user sources when enabled;
- `packageJson` and `dotenv` are disabled unless selected;
- `envName` defaults to `process.env.NODE_ENV`, enabling matching `$test`,
  `$development`, `$production`, or `$env[name]` branches when it is set;
- `extends` processing is enabled unless `extend: false` is passed;
- `omit$Keys` defaults to false;
- defu is the default merger.

This means `loadConfig({ name: "tool" })` is not a neutral “load one file”
call. It can load `.toolrc`, select an environment branch, and resolve
`extends`. State each source policy.

### Narrow application-owned loader

Use a deliberately narrow call when only an explicit project config is part of
the contract:

```ts
import { loadConfig, type ConfigLayer } from "c12";
import { createJiti } from "jiti";

const jiti = createJiti(import.meta.url, {
	interopDefault: true,
	moduleCache: false,
	fsCache: true,
});

const loaded = await loadConfig<Record<string, unknown>>({
	cwd: projectRoot,
	name: "tool",
	configFile: explicitConfigPath,
	configFileRequired: true,
	rcFile: false,
	globalRc: false,
	packageJson: false,
	dotenv: false,
	envName: false,
	extend: false,
	omit$Keys: true,
	context: {
		cwd: projectRoot,
		configPath: explicitConfigPath,
	},
	import: (id) => jiti.import(id),
	resolveModule: (module) => module?.default ?? module,
	merger: mergeLayers,
});

for (const layer of loaded.layers ?? []) {
	validateAuthoredLayer(layer as ConfigLayer);
}

const filePatch = SparseConfigSchema.parse(loaded.config);
```

The application functions in this example are not c12 exports:

- `mergeLayers` preserves c12's loader fields while composing file layers;
- `validateAuthoredLayer` reports source-local schema failures;
- `SparseConfigSchema` prevents defaults from entering precedence early.

If no custom `import` is passed, c12 4 first tries native `import()`, then falls
back to jiti if native loading fails and jiti is installed. `jitiOptions` only
controls that fallback. It has no effect when `import` is supplied.

The default module resolver is effectively `module.default || module`. Use a
custom nullish-aware resolver if falsy default exports are meaningful, then
validate the result.

### Source priority and defaults

c12 documents and implements high-to-low priority in this order:

```text
overrides
  > main config file
  > local/global RC sources
  > selected package.json field
  > defaultConfig
  > extended layers
  > defaults
```

Environment-specific data is applied within each loaded layer. `defaults` is
merged after extension and remains lowest priority. `defaultConfig` participates
before extension. `overrides` is highest priority.

Do not infer that this order matches the product's desired CLI precedence. A
typical application still needs to merge explicit CLI and environment patches
outside c12:

```text
CLI patch
  > supported environment patch
  > c12 file patch
  > runtime defaults
```

Keep every input sparse until the final merge. Applying a defaulted runtime
schema to each layer causes a high-priority layer's defaults to mask authored
values from lower-priority layers.

### Extends and remote sources

The verified `extend` option is either `false` or an object with
`extendKey?: string | string[]`. c12 recognizes local files/directories,
resolvable packages, and remote prefixes supported through giget.

Remote extension is an execution and supply-chain trust transition:

- c12 can download a git/HTTP source through the optional giget peer;
- a source option can request dependency installation;
- private-source auth can be supplied;
- downloaded configuration may then be evaluated as code;
- cached clone location, ref mutability, redirects, integrity, credentials,
  offline behavior, and transitive install scripts become product concerns.

Use `extend: false` when inheritance is not a product feature. When only local
or installed presets are allowed, set `giget: false`, validate the authored
`extends` grammar before resolution where possible, pin installed preset
versions, and test traversal/alias cases. A custom c12 `resolve` callback that
returns `null` does not by itself deny a source; the default resolver continues
after an unresolved custom result.

Do not expose remote `extends` to untrusted structured config and hope the final
schema will reject it. Fetching and loading happen before the application sees
the final value.

### Structured formats and dynamic modules

The verified v4 supported extension set is:

```text
.js .ts .mjs .cjs .mts .cts .json .jsonc .json5 .yaml .yml .toml
```

JavaScript and TypeScript config are executable. JSONC, JSON5, YAML, and TOML
are parsed through confbox. c12 does not make either category schema-valid.

Dynamic config functions receive the supplied `context`:

```ts
/** Computes one authored layer from the loader's explicit, immutable context. */
export default async function config(context: ConfigContext) {
	return {
		root: context.cwd,
		mode: context.mode,
	};
}
```

Factories should be deterministic for a given context, side-effect-light, and
validated immediately after evaluation. c12 does not impose a timeout or
cancellation contract on a config factory.

`createDefineConfig<T>()` is a type-oriented identity helper for object input.
It is not runtime validation and its published type does not cover an
application-specific async factory union. Define an application helper only
when its type exactly matches the authored export contract.

### Dotenv

c12 v4 exposes `loadDotenv()` and `setupDotenv()` and accepts
`dotenv: true | DotenvOptions` in `loadConfig()`.

Verified options include:

- `cwd`;
- `fileName: string | string[]`;
- `interpolate`;
- target `env` object;
- `expandFileReferences` for `_FILE` variables.

When several files are listed, later dotenv files can override values loaded
by earlier dotenv files while pre-existing target environment values are
preserved. `setupDotenv()` writes selected values into the target environment;
`loadDotenv()` returns an object.

Treat dotenv as an explicit mutation and secret-loading policy. `_FILE`
expansion reads and trims file contents. Do not log those values, include them
in provenance output, or enable the feature merely because the runtime is in a
container.

On runtimes without `node:util.parseEnv`, c12 v4 may require the optional
`dotenv` peer. The v4 migration notes specifically call out legacy/Deno
support. Test the exact target runtime rather than assuming Node behavior.

### Watching and updating

`watchConfig()` returns a promise. The correct shape is:

```ts
import { watchConfig } from "c12";

const watcher = await watchConfig({
	cwd: projectRoot,
	name: "tool",
	rcFile: false,
	globalRc: false,
	packageJson: false,
	dotenv: false,
	extend: false,
	/** Observes source changes without replacing the last validated config. */
	onWatch(event) {
		recordConfigEvent(event.type, event.path);
	},
	/** Accepts an unchanged effective config without restarting its consumer. */
	acceptHMR({ getDiff }) {
		return getDiff().length === 0;
	},
	/** Validates the candidate before the application swaps its active snapshot. */
	onUpdate({ oldConfig, newConfig, getDiff }) {
		applyValidatedReload(oldConfig, newConfig, getDiff());
	},
});

try {
	await watchUntilCancelled(watcher.config, signal);
} finally {
	await watcher.unwatch();
}
```

The current published README omits `await` in one watcher snippet, but the
4.0.0-beta.5 declaration and runtime are asynchronous. Follow the installed
type.

`watchUntilCancelled` is the application's long-lived consumer, not a c12 API.
It settles on completion, failure, or cancellation; only then does the owner
unregister filesystem watchers. The reload adapter must retain the last valid
snapshot if the candidate fails validation.

v4 requires the optional `chokidar` peer for watching. `debounce` accepts a
number or `false`; the runtime default is 100 milliseconds. Decide how invalid
reloads affect the last good config and command lifecycle.

The v4 watcher and some extension paths currently issue internal
`console.warn()` calls for reload/extension failures. This matters for CLIs that
promise one structured diagnostic transport. Either avoid those paths, isolate
and adapt the library output, or explicitly document the exception after an
executable test. Do not claim complete output routing merely because
application callbacks use LogTape.

`updateConfig()` is imported from `c12/update`, requires the optional magicast
peer, and is marked experimental:

```ts
import { updateConfig } from "c12/update";

const result = await updateConfig({
	cwd: projectRoot,
	configFile: "tool.config",
	createExtension: ".ts",
	/** Creates a file only when this path belongs to the approved mutation plan. */
	onCreate({ configFile }) {
		return userApprovedCreation(configFile)
			? "export default {}\n"
			: false;
	},
	/** Applies the reviewed application change; validation follows before publication. */
	onUpdate(config) {
		config.enabled = true;
	},
});
```

Wrap mutation in the product's consent, dry-run, diff, validation, backup, and
atomic-write contract. The c12 API being able to update a file does not prove
that a particular failure is crash-safe or that every source format is
lossless.

## defu merge behavior

### Exact default semantics

The verified import is:

```ts
import { createDefu, defu, defuArrayFn, defuFn } from "defu";
```

`defu(source, ...defaults)` gives the leftmost values higher priority:

```ts
const result = defu(
	{ server: { host: "127.0.0.1" } },
	{ server: { host: "0.0.0.0", port: 8080 } },
);

// { server: { host: "127.0.0.1", port: 8080 } }
```

Verified behavior that changes config semantics:

- plain objects merge recursively;
- arrays concatenate as `[...higherPriority, ...lowerPriority]`;
- `null` and `undefined` in the higher-priority input are skipped;
- `__proto__` and `constructor` assignments are skipped;
- inputs are not mutated;
- functions, promises, regular expressions, and non-plain objects are treated
  as values rather than recursively merged records.

This is default assignment, not JSON Merge Patch. `null` cannot delete an
inherited value. A plain array does not replace an inherited array. If those
semantics are required, implement them explicitly and test every field class.

### Custom merger callback

`createDefu()` accepts a callback with the current destination object, key,
higher-priority value, and parent namespace. Return `true` only after handling
the field:

```ts
import { createDefu } from "defu";

/** Exact application paths whose arrays replace inherited values. */
const replaceArrayFields = new Set([
	"plugins",
	"output.targets",
]);

/** Applies replacement only at documented array paths; other values use defu semantics. */
export const mergeConfigInputs = createDefu(
	(object, key, incoming, namespace) => {
		const path = [namespace, String(key)]
			.filter(Boolean)
			.join(".");

		if (replaceArrayFields.has(path) && Array.isArray(incoming)) {
			object[key] = [...incoming];
			return true;
		}

		return false;
	},
);
```

The namespace is the parent path, not the complete key path. Construct the
complete path with `String(key)`. defu types the key generically and it may be a
symbol; interpolate only after conversion.

Use exact-path checks for discriminated unions and special arrays. A check for
only the final property name can accidentally replace unrelated fields with
the same name.

`defuFn` invokes higher-priority function values with an inherited default.
`defuArrayFn` does so only when the inherited value is an array. These helpers
are executable merge behavior. Do not use them on untrusted authored data or
as an implicit patch language.

### Product-level merge rules

At minimum, decide and test:

| Field shape | Common policy | Why default defu may be wrong |
| --- | --- | --- |
| scalar | highest authored value wins | nullish skipping may hide an intended clear operation |
| nested options | recursive merge | safe only when partial nested values are meaningful |
| ordered array | replace, append, prepend, or declared operation | default concatenation chooses append without user intent |
| set-like array | union with stable order | default concatenation preserves duplicates |
| discriminated union | atomic replacement | recursive merge can produce an impossible mixed variant |
| secret/reference | atomic replacement or explicit clear | partial merge can retain stale credential fields |
| path-bearing object | merge with per-layer base metadata | merging values alone loses the owning directory |

Validate authoring operations before merging, resolve them into ordinary
values, strip operation objects, validate the sparse result, then apply runtime
defaults once.

