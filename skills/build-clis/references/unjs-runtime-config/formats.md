# Parse syntax and inspect package metadata

destr parsing, confbox formats and pkg-types repository metadata.

Read the [guide index](../unjs-runtime-config.md) to select adjacent decisions. The
[shared quality contract](../../../../guides/software-quality.md) owns common engineering obligations.
Use the target project's current instructions and selected tools.

Read the [dated version evidence](loading.md#verified-versions-and-evidence-limit)
first. Load [application merge policy](../c12-defu.md) for field semantics and
provenance, and [output ownership](../output.md) when a dependency writes diagnostics.

## destr input parsing

### Exact APIs

```ts
import { destr, safeDestr } from "destr";

const loose = destr(rawValue);
const strictish = safeDestr(rawValue);
```

`destr<T>()` and `safeDestr<T>()` default to `unknown`. A generic type argument
is a compile-time assertion, not validation.

The verified 2.0.5 behavior includes:

- non-string input passes through unchanged;
- case-insensitive `true`, `false`, `undefined`, `null`, `NaN`, `Infinity`,
  and `-Infinity` receive built-in values;
- a quoted string without escapes is unwrapped quickly;
- loose `destr()` returns an unparseable plain string unchanged;
- `safeDestr()` throws for input it attempts to parse and cannot parse;
- prototype-polluting `__proto__` and dangerous `constructor.prototype` keys
  are rejected or removed depending on strictness.

“Safe” does not mean exact JSON. `safeDestr("TRUE")` returns `true`, and
`safeDestr("undefined")` returns `undefined`. Non-string values still pass
through. Use `JSON.parse()` or confbox `parseJSON()` when exact JSON syntax is
the contract.

Use destr for an explicitly ergonomic input parser, followed by a schema:

```ts
import { safeDestr } from "destr";
import * as z from "zod";

/** Accepted values for the CLI's ergonomic --define syntax, before domain validation. */
const DefineValueSchema = z.union([
	z.string(),
	z.number().finite(),
	z.boolean(),
	z.null(),
	z.array(z.unknown()),
	z.record(z.string(), z.unknown()),
]);

/** Parses one authored value and rejects unsupported scalar forms such as Infinity. */
export function parseDefineValue(input: string): z.output<typeof DefineValueSchema> {
	return DefineValueSchema.parse(safeDestr(input));
}
```

Do not use destructuring terminology to confuse destr with a config loader. It
does not discover files, track sources, apply precedence, or provide a schema.

In non-strict mode, destr 2.0.5 can emit an internal `console.warn()` when it
drops suspicious keys. That can violate a structured-output contract. For
untrusted values, use a strict path plus application error mapping, or isolate
the parser behavior and verify the actual output channels.

## confbox structured formats

### Current imports

All verified parsers and serializers are exported from `confbox`:

```ts
import {
	parseINI,
	parseJSON,
	parseJSON5,
	parseJSONC,
	parseTOML,
	parseYAML,
	stringifyINI,
	stringifyJSON,
	stringifyJSON5,
	stringifyJSONC,
	stringifyTOML,
	stringifyYAML,
} from "confbox";
```

Format-specific subpaths are also public:

```ts
import { parseJSONC } from "confbox/jsonc";
import { parseYAML } from "confbox/yaml";
```

c12 v4 uses those subpaths internally for structured config formats.

### Parse, validate, then resolve

Every confbox generic is type-only. Parse as `unknown`, inspect syntax errors
where the parser supports them, then run the application schema.

JSONC is deliberately fault tolerant. Reject collected errors explicitly:

```ts
import {
	parseJSONC,
	type JSONCParseError,
} from "confbox/jsonc";

/** Rejects all reported syntax errors before a partial JSONC value reaches defaults. */
export function parseConfigJSONC(text: string): unknown {
	const errors: JSONCParseError[] = [];
	const value = parseJSONC<unknown>(text, {
		allowTrailingComma: true,
		disallowComments: false,
		allowEmptyContent: false,
		errors,
	});

	if (errors.length > 0) {
		throw new SyntaxError(
			`Invalid JSONC at offsets ${errors.map((error) => error.offset).join(", ")}`,
		);
	}

	return value;
}
```

If `errors` is omitted, malformed JSONC can return a partial value. A later
runtime schema with defaults may then accept the partial value and hide the
syntax error. c12 4's built-in JSONC loader calls confbox without exposing the
error array. If strict JSONC syntax is a product requirement, preflight the
selected file, restrict the format, or provide a loader path that preserves
parse diagnostics.

### Format capabilities and lossiness

| Format | Parser options verified | Round-trip warning |
| --- | --- | --- |
| JSON | `reviver` plus indentation/whitespace metadata options | Indentation and surrounding whitespace can be preserved on the parsed object; comments are not JSON |
| JSONC | comment/trailing-comma/empty-content flags and error collection | Comments and trailing commas are not preserved after parse/stringify |
| JSON5 | reviver; serializer replacer, space, and quote | Do not assume source comments or exact lexical choices survive |
| YAML | filename, warning hook, schema, JSON compatibility, listener; many serializer layout options | Multi-document input is rejected; comments are not preserved |
| TOML | parse and stringify | Comments and indentation are not preserved |
| INI | bracketed-array parse option; whitespace, alignment, section, sort, newline, platform, and bracketed-array output options | Style and indentation are not preserved currently |

Common format metadata options include `indent`,
`preserveIndentation`, `preserveWhitespace`, and `sampleSize`. They preserve
limited formatting metadata, not a complete syntax tree. Cloning or replacing
the parsed object can also sever metadata used by a later serializer.

Do not advertise confbox as a lossless editor. For human-authored config:

1. obtain explicit authorization to edit;
2. parse and validate the original;
3. disclose format lossiness;
4. produce a reviewable diff or dry run;
5. validate the new text;
6. write through an application-owned atomic strategy;
7. reload through the public resolver.

## pkg-types repository metadata

### Verified package and workspace APIs

```ts
import {
	findPackage,
	findWorkspaceDir,
	readPackage,
	resolveLockfile,
	type PackageJson,
} from "pkg-types";

const workspaceCandidate = await findWorkspaceDir(invocationCwd, {
	tests: ["workspaceFile", "gitConfig", "lockFile", "packageJson"],
	workspaceFile: "furthest",
	gitConfig: "closest",
	lockFile: "furthest",
	packageJson: "furthest",
});

const packageFile = await findPackage(invocationCwd);
const unvalidatedPackage: PackageJson = await readPackage(invocationCwd);
const lockfile = await resolveLockfile(invocationCwd);
```

`findWorkspaceDir()` checks these marker classes by default:

1. farthest workspace file, including pnpm, Lerna, Turbo, Rush, Deno JSON/JSONC;
2. closest `.git/config`;
3. farthest supported lockfile;
4. farthest package file.

The first successful heuristic wins. That is useful evidence, not repository
ownership truth. A nested independent project, a checked-in lockfile, or a
monorepo tool file above the intended package can change the result. Compare
the candidate with repository instructions, workspace membership, manifests,
and the operation's intended scope.

`findPackage()` and `readPackage()` support `package.json`, `package.json5`, and
`package.yaml`. The JSON-only variants are `resolvePackageJSON()`,
`readPackageJSON()`, and `writePackageJSON()`.

Other verified helpers include:

- `readTSConfig()`, `writeTSConfig()`, and `resolveTSConfig()`;
- `findFile()`, `findNearestFile()`, and `findFarthestFile()`;
- `readGitConfig()`, `writeGitConfig()`, `parseGitConfig()`, and
  `stringifyGitConfig()`;
- `sortPackage()` and `normalizePackage()`;
- `updatePackage()`;
- identity type helpers `definePackageJSON()`, `defineTSConfig()`, and
  `defineGitConfig()`.

### Validation, cache, and writes

The `PackageJson` and `TSConfig` interfaces are broad static types. The readers
return values with those types but do not prove application invariants. Parse
the fields the command depends on:

```ts
const requestCache = new Map<string, Record<string, unknown>>();

const manifest = OwnedManifestSchema.parse(
	await readPackage(packageRoot, { cache: requestCache }),
);
```

`cache` accepts a boolean or a map. With `true`, pkg-types uses its module-level
cache. A long-lived watch process or a command that writes then rereads a file
can observe stale data unless it owns and invalidates a request-scoped map.

`updatePackage()` reads the package, gives the callback a proxy, and writes the
result in the same format. Accessing common map properties such as
`dependencies` or `scripts` can auto-create an empty object. This is convenient
but still a mutation:

```ts
import { updatePackage } from "pkg-types";

await updatePackage(packageRoot, (pkg) => {
	pkg.scripts.verify = "deno task verify";
	return pkg;
});
```

The verified 2.3.1 implementation writes directly with `writeFile`; it does not
claim an atomic temp-file/rename protocol. Its parsers and serializers also
inherit confbox's lossiness. For crash-safe or comment-sensitive edits, build a
product-owned mutation transaction instead of claiming `updatePackage()` alone
is safe.

Do not let pkg-types choose the package manager, authorize dependency changes,
or decide which workspace is publishable. It reports metadata and path
evidence.

