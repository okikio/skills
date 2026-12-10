# Keep filesystem paths and URLs distinct

pathe filesystem operations and ufo URL/query behavior with their limits.

Read the [guide index](../unjs-runtime-config.md) to select adjacent decisions. The
[shared quality contract](../../../../guides/software-quality.md) owns common engineering obligations.
Use the target project's current instructions and selected tools.

Read the [dated version evidence](loading.md#verified-versions-and-evidence-limit)
first. Load [application merge policy](../c12-defu.md) for field semantics and
provenance, and [output ownership](../output.md) when a dependency writes diagnostics.

## pathe filesystem paths

### Exact imports and behavior

```ts
import {
	basename,
	delimiter,
	dirname,
	extname,
	isAbsolute,
	join,
	matchesGlob,
	normalize,
	parse,
	relative,
	resolve,
	sep,
} from "pathe";
```

pathe 2.0.3 mirrors the Node path API shape while normalizing operations to
forward slashes across platforms. `sep` is always `/`. `delimiter` remains
platform-specific (`;` on Windows and `:` elsewhere). Explicit `posix` and
`win32` variants are exported.

Additional alias helpers live under `pathe/utils`:

```ts
import {
	filename,
	normalizeAliases,
	resolveAlias,
	reverseResolveAlias,
} from "pathe/utils";
```

Do not use a filesystem path utility for URLs. A colon, query string, percent
encoding, UNC prefix, or drive letter has different meaning across namespaces.

### Containment is application policy

String resolution is only the first containment stage:

```ts
import { isAbsolute, relative, resolve } from "pathe";

/** Rejects lexical escape from root; callers must separately verify filesystem identity. */
export function resolveContainedPath(root: string, authored: string): string {
	const candidate = resolve(root, authored);
	const fromRoot = relative(root, candidate);

	if (
		fromRoot === ".." ||
		fromRoot.startsWith("../") ||
		isAbsolute(fromRoot)
	) {
		throw new TypeError(`Path escapes the configured root: ${authored}`);
	}

	return candidate;
}
```

This rejects obvious lexical traversal only. For security-sensitive paths,
also account for:

- symlinks and junctions using the host filesystem's canonical path;
- a not-yet-created file whose existing parent is a symlink;
- Windows drive and UNC semantics;
- case-insensitive filesystems;
- race conditions between validation and use;
- the difference between a display path and canonical identity.

`normalize()`, `resolveAlias()`, and `matchesGlob()` do not authorize a path.
Aliases can redirect imports and globs can match more than expected. Apply
allowed-root and file-kind checks after resolution.

## ufo URLs and query strings

### Current parsing and composition APIs

```ts
import {
	encodeParam,
	filterQuery,
	getQuery,
	hasProtocol,
	isScriptProtocol,
	joinRelativeURL,
	joinURL,
	normalizeURL,
	parseQuery,
	parseURL,
	resolveURL,
	stringifyParsedURL,
	stringifyQuery,
	withBase,
	withQuery,
} from "ufo";
```

Use helpers according to the component being manipulated:

- `encodeParam()` encodes a path parameter and also encodes `/`;
- `encodePath()` preserves path separator meaning;
- `encodeQueryKey()` additionally encodes `=`;
- `encodeQueryValue()` uses query-value rules, including space/plus behavior;
- `parseQuery()` returns string or string-array values and ignores
  `__proto__` and `constructor` keys;
- `stringifyQuery()` repeats keys for arrays and omits `undefined` values;
- `withQuery()` merges existing query values with the supplied object, with
  supplied keys replacing existing keys;
- `joinRelativeURL()` resolves `.` and `..` segments;
- `joinURL()` joins segments without relative traversal semantics;
- `resolveURL()` preserves a base URL's query and fragment while resolving
  further segments according to ufo's rules.

Example for a validated application query:

```ts
const parsedQuery = QueryInputSchema.parse(
	parseQuery(rawQuery),
);

const requestPath = withQuery(
	joinURL("/api", encodeParam(resourceId)),
	{
		cursor: parsedQuery.cursor,
		limit: parsedQuery.limit,
	},
);
```

The schema still owns cardinality and types. `parseQuery<{ limit: string }>()`
does not turn repeated `limit` keys into a single value at runtime.

### Security and identity

ufo is permissive. `parseURL("example.com/path")` returns a pathname unless a
default protocol is supplied. Use native `URL` plus application policy when an
absolute network destination is required:

```ts
const base = new URL(AllowedEndpointSchema.parse(config.endpoint));
const target = new URL(joinURL(base.href, encodeParam(resourceId)));

if (target.origin !== base.origin) {
	throw new TypeError("Resolved endpoint changed origin");
}
```

Then apply scheme, hostname, port, DNS/IP, redirect, credential, and private
network policy appropriate to the operation. An origin comparison alone is not
a complete SSRF defense.

The 1.6.4 README shows `isScriptProtocol("javascript:alert(1)")`, but the
published implementation matches an exact protocol token ending in `:`. A
runtime smoke test produced `false` for that full URL and `true` for
`"javascript:"`. Use the parsed protocol:

```ts
const parsed = parseURL(authoredURL);

if (isScriptProtocol(parsed.protocol)) {
	throw new TypeError(`Disallowed URL protocol: ${parsed.protocol}`);
}
```

Even this is a denylist for `blob:`, `data:`, `javascript:`, and `vbscript:`.
Use a positive scheme/origin allowlist for privileged requests or links.

Do not normalize identity-bearing URLs casually:

- `normalizeURL()` changes encoding and path presentation;
- `cleanDoubleSlashes()` can change embedded URL-like path data;
- `isSamePath()` ignores trailing-slash and encoding differences;
- `isEqual()` ignores leading slash, trailing slash, and encoding differences
  unless strict comparison options are enabled;
- `decode()` returns the original string when decoding fails.

These conveniences can be wrong for signatures, OAuth redirect matching,
cache keys, crawl deduplication, opaque user identifiers, or presigned URLs.
Preserve the original string and define canonicalization as a versioned product
contract before hashing, signing, or comparing.

`$URL` and `createURL()` are deprecated in 1.6.4. Use native `URL` or
`parseURL()` as the declarations direct.

