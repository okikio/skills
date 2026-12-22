# Select capabilities and load modules

Activation, outcome, dated versions, ownership, integration order and jiti loading.

Read the [guide index](../unjs-runtime-config.md) to select adjacent decisions. The
[shared quality contract](../../../../guides/software-quality.md) owns common engineering obligations.
Use the target project's current instructions and selected tools.

Read the [dated version evidence](loading.md#verified-versions-and-evidence-limit)
first. Load [application merge policy](../c12-defu.md) for field semantics and
provenance, and [output ownership](../output.md) when a dependency writes diagnostics.

## UnJS runtime and configuration cluster manual

### Contents

- [When to load this reference](loading.md#when-to-load-this-reference)
- [Outcome](loading.md#outcome)
- [Verified versions and evidence limit](loading.md#verified-versions-and-evidence-limit)
- [Capability ownership](loading.md#capability-ownership)
- [Recommended integration order](loading.md#recommended-integration-order)
- [jiti runtime module loading](loading.md#jiti-runtime-module-loading)
- [c12 configuration loading](configuration.md#c12-configuration-loading)
- [defu merge behavior](configuration.md#defu-merge-behavior)
- [destr input parsing](formats.md#destr-input-parsing)
- [confbox structured formats](formats.md#confbox-structured-formats)
- [pkg-types repository metadata](formats.md#pkg-types-repository-metadata)
- [pathe filesystem paths](paths.md#pathe-filesystem-paths)
- [ufo URLs and query strings](paths.md#ufo-urls-and-query-strings)
- [Complete integration patterns](integration.md#complete-integration-patterns)
- [Failure signatures](integration.md#failure-signatures)
- [Testing and verification](integration.md#testing-and-verification)
- [Sources and freshness](integration.md#sources-and-freshness)

### When to load this reference

Load this reference when a CLI or developer tool uses, evaluates, discovers,
merges, reads, writes, or validates runtime configuration with any of these
packages:

- jiti;
- c12;
- defu;
- destr;
- confbox;
- pkg-types;
- pathe;
- ufo.

Also load it when a project says only “use the UnJS ecosystem” for config,
paths, package metadata, or URLs. That phrase is not an implementation plan.
Select packages by capability, assign one owner to each concern, and verify the
installed version before copying an API.

Read [c12-defu.md](../c12-defu.md) as well when the application needs a
field-specific merge algebra, provenance, declarative array operations, or
separate authoring, sparse-patch, and runtime schemas. Read
[output.md](../output.md) when a dependency can write directly to stdout or
stderr.

### Outcome

Following this reference should produce a configuration subsystem in which:

- repository and workspace ownership is discovered deliberately;
- file and URL operations use the correct namespace;
- every enabled config source and precedence edge is explicit;
- executable config is treated as trusted code, never as data parsing;
- syntax parsing is separated from runtime schema validation;
- merge semantics are product policy rather than an accidental defu default;
- config edits state their lossiness and use the product's write-safety policy;
- package versions, export paths, and optional peers are verified;
- library diagnostics do not silently violate the CLI's output contract;
- failure cases are exercised through the public application resolver.

### Verified versions and evidence limit

The APIs in this reference were rechecked on 2026-07-17 against the published
npm artifacts, including each package's export map, README, declarations, and
runtime bundle where behavior was ambiguous.

| Package | Version inspected | npm tag observed | Important status |
| --- | --- | --- | --- |
| jiti | 2.7.0 | `latest` | The synchronous CommonJS-style call is deprecated; use `await jiti.import()` |
| c12 | 4.0.0-beta.5 | `latest` | v4 is still a beta version; npm also exposes `3x` as 3.3.4 |
| defu | 6.1.7 | `latest` | Array concatenation and nullish skipping are default behavior |
| destr | 2.0.5 | `latest` | “Strict” is not identical to the JSON grammar |
| confbox | 0.2.4 | `latest` | JSONC parsing is fault tolerant unless errors are inspected |
| pkg-types | 2.3.1 | `latest` | Types and readers do not perform application schema validation |
| pathe | 2.0.3 | `latest` | Normalizes filesystem paths to `/`; it is not a containment check |
| ufo | 1.6.4 | `latest` | Parsing and normalization are permissive utilities, not URL authorization |

Historical CLI and database-tooling reviews provide the following anonymized
ownership examples. Paths are illustrative local owners, not upstream exports
or a required repository layout:

- the example root resolved c12 4.0.0-beta.5 and defu 6.1.7 while its Deno import map
  also contains c12 3.3.4;
- `packages/config/deno.json` selects jiti 2.7.0 and c12 4.0.0-beta.5;
- `packages/config/src/index.ts` uses c12 behind an application resolver,
  disables unwanted sources, validates authored layers, keeps patches sparse,
  and applies Zod defaults only after merging;
- `packages/config/src/merge.ts` uses `createDefu()` only as the recursive
  engine beneath explicit array and atomic-union policy;
- the ClickHouse tooling uses both `createJiti()` and c12, then validates the
  imported value before migrations, seeds, or connections can consume it.

These examples describe ownership, not maintained application APIs. Their local
helpers, schemas, array operation language, and package aliases are not exports
from UnJS packages.

Do not cross-apply c12 v4 examples to c12 3 without checking the resolved
declarations. In v4, `chokidar`, `giget`, `jiti`, `magicast`, and some dotenv
support moved behind optional peer paths. In c12 3.3.4, several of those are
ordinary dependencies. A lockfile containing both versions does not make their
runtime behavior interchangeable.

### Capability ownership

| Owner | Owns | Does not own |
| --- | --- | --- |
| application schema | Accepted authored values, sparse patches, complete runtime config, transformations, defaults | File discovery or module evaluation |
| application resolver | Enabled sources, trust, precedence, merge policy, provenance, path bases, reload policy | Format-specific parser implementation |
| jiti | TypeScript/ESM-compatible module resolution, transformation, and evaluation | Sandboxing, config trust, precedence, or runtime validation |
| c12 | Config discovery, supported format loading, source layers, `extends`, environment branches, optional dotenv, watch/update plumbing | Domain schema, safe remote-code policy, or product merge semantics |
| defu | Recursive leftmost-priority default merge and custom merger callback | A complete patch language, deletion semantics, or atomic union ownership |
| destr | Convenient JSON-like scalar/value parsing with prototype-pollution defenses | Exact JSON validation, runtime type validation, or shell tokenization |
| confbox | JSON, JSON5, JSONC, YAML, TOML, and INI parsing/serialization | Semantic validation or lossless comment-preserving edits |
| pkg-types | Package, tsconfig, git config, lockfile, and workspace discovery/read/write helpers | Repository ownership truth, package-manager policy, or atomic mutation |
| pathe | Cross-platform filesystem path string operations with `/` normalization | Filesystem authorization, symlink resolution, or URL operations |
| ufo | URL/path/query encoding, parsing, joining, and normalization helpers | Origin allowlisting, SSRF prevention, signature identity, or filesystem paths |

Keep these ownership rules even though c12 depends on defu, confbox, pathe, and
pkg-types. A transitive dependency relationship does not transfer product
policy to the package.

### Recommended integration order

Use this order for a full configuration resolver:

1. Start from the explicit invocation directory and inspect repository and workspace metadata.
2. Select the owning root and resolve configured filesystem paths.
3. Let c12 discover only authorized sources. Parse structured formats through the selected parser; evaluate trusted code through native import or jiti; resolve only allowed inheritance and environment layers.
4. Validate every retained authored layer and convert sources to sparse patches.
5. Apply product field semantics through the selected merger.
6. Remove loader-only keys and validate the resolved sparse patch.
7. Apply runtime defaults and transformations once.
8. Parse URL and query fields through their owning adapters.
9. Pass the complete configuration and recorded provenance to the command.

`destr` is not a mandatory stage. Use it only for a deliberately ergonomic
single value, such as an environment or CLI value that may be `true`, `42`,
`null`, an array, or an object. Do not run complete config documents through
destr when confbox, c12, or an exact JSON parser owns the format.

### jiti runtime module loading

#### Current imports and APIs

The verified ESM entry point is:

```ts
import { createJiti } from "jiti";

const jiti = createJiti(import.meta.url, {
	interopDefault: true,
	moduleCache: true,
	sourceMaps: false,
});

const value = await jiti.import<unknown>("./tool.config.ts", {
	default: true,
});
```

The second argument to `jiti.import()` accepts resolution conditions,
`parentURL`, `try`, and the `{ default: true }` shortcut. That shortcut returns
`module.default ?? module`; it does not validate the export.

Use the async API for new code:

```ts
const module = await jiti.import<unknown>(absoluteConfigPath);
const resolved = jiti.esmResolve("./schema.ts");
```

The callable `jiti(id)` and `jiti.resolve()` APIs emulate CommonJS `require()`
and are deprecated in the 2.7.0 declarations. Do not introduce them merely to
avoid making a loader async.

Other verified entry points are:

| Import | Purpose | Owner |
| --- | --- | --- |
| `jiti/register` | Global Node module hook | Requires Node newer than 20 according to the published docs; affects the process globally |
| `jiti/native` | The same high-level API backed by native `import()` and `import.meta.resolve()` | Use only when the runtime natively accepts the selected syntax |
| `jiti/static` | Static entry supplied by the package | Confirm the installed behavior before treating it as a dynamic transformer replacement |

#### Verified option surface

| Option | Verified 2.7.0 behavior | Decision rule |
| --- | --- | --- |
| `fsCache?: boolean \| string` | Enabled by default; `true` selects `node_modules/.cache/jiti` when available or a temp cache | Choose an explicit writable cache for constrained runtimes; treat cached transformed code as execution state |
| `rebuildFsCache?: boolean` | Rebuilds the filesystem transform cache | Use for controlled invalidation, not on every production invocation |
| `moduleCache?: boolean` | Enabled by default and integrates with the native CommonJS cache | Disable deliberately for reload tests; understand repeated module side effects first |
| `debug?: boolean` | Emits verbose jiti diagnostics | It writes through jiti's own console path, so it can violate a LogTape-only output contract |
| `sourceMaps?: boolean` | Adds inline source maps to transformed output | Enable when stack fidelity outweighs transformed-source size |
| `interopDefault?: boolean` | Defaults to true and proxies module/default exports for mixed ESM/CJS compatibility | Prefer explicit export contracts for config; test namespace and default behavior during upgrades |
| `extensions?: string[]` | Controls resolvable/transformed extensions | Narrowing is safer than accepting syntax the product never documents |
| `transform` and `transformOptions` | Replace/configure transformation | This is compiler ownership; use only with executable tests for the selected syntax |
| `alias?: Record<string, string>` | Rewrites module IDs during resolution | Validate aliases and allowed roots; aliases are not a security trust transition |
| `tsconfigPaths?: boolean \| string` | Disabled by default; `true` discovers a tsconfig, string selects one | Prefer an explicit path in monorepos to avoid adopting a neighboring package's aliases |
| `nativeModules?: string[]` | Adds modules to the native-load set | Do not use it to bypass validation of a loaded config export |
| `transformModules?: string[]` | Forces named modules through transformation | Pin and test; transforming dependencies can change runtime and cache behavior |
| `tryNative?: boolean` | Tries native loading before transformation; enabled by default when Bun is detected | Exercise native and transformed paths if the product supports several runtimes |
| `importMeta?: ImportMeta` | Supplies parent import metadata for `jiti/native` | Use the actual owning module, not a synthetic unrelated base |
| `esmEvalTempFile?: boolean` | Forces the ESM fallback through a temporary file | Account for temp-directory write permissions and cleanup |
| `jsx?: boolean \| JSXOptions` | Opt-in JSX transform | Config files should not gain JSX unless it is an explicit product feature |
| `virtualModules?: Record<string, unknown>` | Returns preloaded values for matching module IDs | Useful for bundled binaries; validate the map as part of the build contract |

`cache` and `requireCache` remain deprecated aliases for `fsCache` and
`moduleCache`. Do not teach new code the old names.

The published README and declarations do not fully agree about the documented
default list for `nativeModules`. The 2.7.0 runtime builds an internal native
set containing at least `typescript` and `jiti`, then adds user entries. Treat
the runtime bundle as version-specific evidence and do not encode the internal
list into application policy.

#### Trust and isolation

jiti executes code with the process's authority. A TypeScript config can read
files, inspect environment variables, open sockets, spawn processes, mutate
globals, and import any dependency available to it. Transformation is not
sandboxing.

Apply these rules:

- evaluate only files within the documented trust model;
- resolve the file and allowed root before importing it;
- do not accept a remote URL or arbitrary package name as a config path;
- validate the returned value immediately as `unknown`;
- keep secrets out of loader diagnostics and thrown source excerpts;
- decide cache behavior for watch mode and tests;
- run genuinely untrusted plugins in an isolated process or stronger sandbox
  with a narrow protocol rather than in jiti.

For default exports, prefer the explicit shortcut and schema validation stage:

```ts
const imported = await jiti.import<unknown>(absolutePath, { default: true });
const authored = AuthoringConfigSchema.parse(imported);
```

Do not write `jiti.import<MyConfig>()` and treat the generic as validation. It
only changes the TypeScript view of the result.

