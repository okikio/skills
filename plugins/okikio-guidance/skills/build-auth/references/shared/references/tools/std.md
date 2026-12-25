# @std: what the Deno standard library has

Read this before you write a small helper, or add a package for one. The packages are at
[denoland/std](https://github.com/denoland/std) and on JSR as `jsr:@std/<name>`.

Look in this order, and stop at the first that fits:

1. The language and the platform: `Object.groupBy`, `Array.fromAsync`, `URLPattern`,
   `Temporal`, `structuredClone`, `Uint8Array.fromBase64`, `Set.prototype.union`.
2. The project's own utilities. In a personal project that is
   [@okikio/utils](okikio-utils.md).
3. `@std`.
4. A focused npm package.

## Add one

`pnpm --filter @demo/app add jsr:@std/csv` in a workspace, or `deno add jsr:@std/csv` in a Deno-only
project. Import one entry and not the whole package, so a bundle stays small:

```ts
import { parse } from "@std/csv/parse";
```

## Which one

| You need | Package and entry |
| --- | --- |
| A deadline, a retry, a wait | `@std/async`: `deadline`, `retry`, `delay`, `abortable`, `debounce`, `pool` |
| Bytes together, or a search in bytes | `@std/bytes`: `concat`, `equals`, `index-of-needle` |
| A cache with a limit | `@std/cache`: `lru-cache`, `ttl-cache`, `memoize` |
| Arguments of a small script | `@std/cli/parse-args`. A real CLI uses its own parser |
| Work on lists and objects | `@std/collections`: `chunk`, `distinct-by`, `partition`, `sort-by`, `deep-merge`, `max-by` |
| CSV | `@std/csv`: `parse`, `parse-stream`, `stringify` |
| A comparison that leaks no time | `@std/crypto/timing-safe-equal` |
| A heap, a deque, a sorted tree | `@std/data-structures` |
| `.env` as text | `@std/dotenv/parse`, `stringify` |
| Hex, base64, base32, varint | `@std/encoding` |
| `1.5 kB`, `2m 3s`, terminal colors | `@std/fmt`: `bytes`, `duration`, `colors`, `printf` |
| Front matter of Markdown | `@std/front-matter` |
| Files: walk, copy, ensure, empty | `@std/fs`. **Deno only** |
| HTML escape | `@std/html/entities` |
| Cookies, ETag, status codes, content negotiation, server-sent events | `@std/http` |
| JSON lines, JSONC | `@std/json/parse-stream`, `@std/jsonc` |
| A content type from a name | `@std/media-types` |
| Paths, globs | `@std/path`. `posix/` for a path in a URL or a manifest |
| Random numbers with a seed | `@std/random`: `seeded`, `integer-between`, `shuffle`, `sample` |
| Text as a safe pattern | `RegExp.escape`, or `@std/regexp/escape` |
| Versions | `@std/semver`: `parse`, `satisfies`, `increment`, `compare` |
| Lines, limits and merges of streams | `@std/streams`: `text-line-stream`, `limited-bytes-transform-stream`, `to-text` |
| tar | `@std/tar` |
| `camelCase`, edit distance, cut a text | `@std/text`: `to-kebab-case`, `closest-string`, `truncate` |
| TOML, YAML, INI, XML | `@std/toml`, `@std/yaml`, `@std/ini`, `@std/xml` |
| Sorted ids | `@std/uuid/v7`, `@std/ulid` |
| Assertions | [`@std/expect`](std-expect.md) |
| Fake time in a Deno test, types in a test | `@std/testing/time`, `@std/testing/types` |

## Where it runs

Most packages are plain JavaScript and run in Deno, Node, Bun and a browser. These need
the `Deno` global, and fail in Node and Bun with "Deno is not defined":

- `@std/fs`, all of it that was tried: `exists`, `walk`, `ensure-dir`;
- `@std/dotenv/load`. `parse` runs everywhere;
- `@std/http/file-server`;
- `@std/net/get-available-port`.

In code for all runtimes, use `node:fs/promises`: `mkdir(path, { recursive: true })`, `glob`, `cp`,
`rm(path, { recursive: true, force: true })`.

## Stable and unstable

- An entry with `unstable-` can change in a patch release. Do not use it in a library.
- A package below 1.0 can break in a minor version: `cache`, `cbor`, `datetime`, `dotenv`, `io`,
  `math`, `random`, `tar`, `webgpu` and `xml`. Keep an exact version for those.
- `@std/datetime` works on the old `Date`. Use `Temporal`.
- `@std/log` is not in the repository any more. Use LogTape.
- `@std/testing/bdd` has the same names as [`node:test`](node-test.md). Use `node:test`, so every runtime can run
  the test.
- `@std/assert` is for a check inside a program, such as `unreachable`. Tests use `@std/expect`.

## Before you wrap one

Do not write a helper that only calls `@std` with another name. If a default is wrong for the
project, make one function with a name from the domain, such as `parseLedger`.

Copy an algorithm only when the package has the wrong shape, and keep its license.

## Sources and limits

The packages and their entries come from the
[repository](https://github.com/denoland/std) of 2026-12-15. One function of 37 entries ran in Deno
2.9.10, Node 26.15.1 and Bun 1.4.5 on 2026-12-25. Other functions of the same package can differ.
