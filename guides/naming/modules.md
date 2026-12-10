# Modules, imports and file names

Operation namespaces, constants, exact external names, vague words and file ownership.

Read the [guide index](../naming-and-folder-structure-guide.md) to select adjacent decisions. The
[shared quality contract](../software-quality.md) owns common engineering obligations.
Use the target project's current instructions and selected tools.

Read the [current naming contract](names.md) before applying these examples.
Use [engineering contracts](../engineering/contracts.md) for schema and field ownership.

## Namespace imports

Namespace imports are appropriate when they create a small, coherent API that reads naturally at the call site. They also allow exported operations to use shorter names without losing domain context.

```ts
import * as env from '#/env/index.ts';
import * as facts from '#/facts/index.ts';
import * as lease from '#/lease/index.ts';
import * as workflow from '#/workflow/index.ts';
```

```ts
const config = env.parse(input);
const routeLease = await lease.acquire({ routeId, ownerId, expiresAt });
const extractedFacts = facts.extract({ observations, definitions });
const workflowResult = await workflow.start({ definition, input, signal });
```

Prefer short, concrete namespace names. Avoid namespace names that merely repeat a package name, add `Api`, or introduce unexplained terminology.

Use a namespace when:

- the module exposes a related family of operations
- the namespace supplies meaningful context to intentionally short operation names
- multiple imported modules expose common verbs such as `create`, `define`, `get`, `parse`, or `start`
- the resulting call site reads more clearly than a long list of renamed imports

Do not use a namespace to hide an incoherent module or an oversized public API.

### Re-export namespaces deliberately

A namespace import is a runtime module object. Re-exporting it makes the entire selected module surface part of the parent module's public runtime API, so it requires a deliberate API review.

Prefer explicit re-exports when the parent package should expose only selected symbols:

```ts
export { create, define, get } from './pool/index.ts';
export type { Options, Pool, Resource } from './pool/index.ts';
```

When a public namespace is intentional, use the direct ESM namespace re-export and give it a precise name:

```ts
export * as processPool from './pool/index.ts';
```

Avoid importing a namespace and then casually re-exporting the runtime object:

```ts example=counterexample
import * as processPool from './pool/index.ts';

export { processPool };
```

Before re-exporting a namespace, verify:

- every exported runtime symbol is intended to become public
- private implementation details are not exposed through an entry point
- type-only exports are handled intentionally
- the namespace name remains clear to downstream consumers
- no conflicting or duplicated namespace is already exported
- initialization side effects and module cycles have been reviewed
- the resulting package exports remain tree-shakeable in supported builds
- tests cover the public import path, not only the internal module path

Use `import type * as name` when the namespace is needed only for types. Do not turn a type-only relationship into a runtime dependency.

## Constants

Use `UPPER_SNAKE_CASE` only for values that are conceptually fixed constants, protocol constants, environment variable keys, or immutable default limits.

```ts
const DEFAULT_BROWSER_PROCESS_COUNT = 4;
const ARCHIVE_DIRECTORY = '.archive';
const ROUTE_LEASE_HEADER = 'x-example-route-lease';
```

Use `camelCase` for ordinary module values even when declared with `const`.

```ts
const defaultCaptureOptions = CaptureOptionsSchema.parse({});
const supportedProtocols = ['http:', 'https:'] as const;
```

Do not uppercase a value solely because JavaScript uses `const`.

## External and serialized names

Use `camelCase` for internal TypeScript domain models.

Preserve the established naming of external protocols, database records, and serialized formats at the adapter or codec layer.

This ClickHouse adapter preserves database column names when decoding a row.
Its internal value uses the project's names and parsed runtime values.

```ts
/** Decode the database fields needed to reconstruct a capture record. */
const RowSchema = z.object({
  /** Timestamp text from the provider; the adapter parses the represented instant. */
  captured_at: z.string(),
  /** Absolute page URL as stored by the database. */
  source_url: z.string().url(),
});

/** Database row after structural validation, before domain conversion. */
type RowType = z.output<typeof RowSchema>;

/** Parsed capture values used inside the adapter; no second validation is needed. */
type RecordType = {
  /** Instant when the page was captured, independent of display time zone. */
  readonly capturedAt: Temporal.Instant;
  /** Parsed page address; the record does not own a network connection. */
  readonly sourceUrl: URL;
};
```

Convert explicitly between external and internal forms.

```ts
/** Convert accepted provider fields; invalid timestamp text rejects the row. */
function parse(row: RowType): RecordType {
  return { capturedAt: Temporal.Instant.from(row.captured_at), sourceUrl: new URL(row.source_url) };
}
```

Do not allow external naming conventions to spread through the internal domain model.

## Avoid vague and overloaded words

Avoid these names unless their meaning is made precise by an established namespace or domain convention:

- `run`
- `execute`
- `handle`
- `process`
- `manager`
- `helper`
- `util`
- `common`
- `shared`
- `misc`
- `data`
- `item`
- `thing`
- `payload`
- `worker`
- `attempt`
- `outcome`

Prefer the actual concept:

```ts
routeCaptureInput
archiveRecord
browserProcessPool
analysisThread
captureRetry
captureResult
```

`payload` remains appropriate when referring to the protocol-defined body of a message, token, event, or queue record.

## File naming

Use kebab-case for project-owned TypeScript and documentation filenames.

```text
browser-process-pool.ts
route-capture-result.ts
technology-evidence-schema.ts
naming-and-folder-structure-guide.md
```

Avoid:

```text
browser_process_pool.ts
RouteCaptureResult.ts
routeCaptureResult.ts
```

Follow established ecosystem filenames where tools require or strongly conventionally expect them.

```text
deno.jsonc
package.json
tsconfig.json
README.md
AGENTS.md
index.ts
mod.ts
```

Do not rename conventional files merely to enforce kebab-case.

A dash is a reason to inspect ownership. Check whether a meaningful parent can
carry part of the name: a declaration tool with related operations may be
clearer as `declarations/closure.ts` than `declaration-closure.ts`. Make that
move only when the new parent expresses a real responsibility. Preserve an
established compound, framework filename, package identity or public path when
its consumers require it. Do not replace every dash with a directory separator.

### Name files after their primary concept

A file should have one clear responsibility reflected in its name.

```text
capture-page.ts
capture-page.test.ts
capture-page.schema.ts
capture-page.types.ts
```

Use suffixes only when they help distinguish roles. Avoid repeating the entire parent folder name in every file.

```text
browser/pool/
  create.ts
  pool.ts
  process.ts
  types.ts
```

can be clearer than:

```text
browser/pool/
  create-browser-process-pool.ts
  browser-process-pool.ts
  browser-process.ts
  browser-process-pool-types.ts
```

The surrounding folder already supplies `browser/pool` context.

### Narrow generic filenames are acceptable

Files such as `types.ts`, `schemas.ts`, `constants.ts`, and `errors.ts` are acceptable inside a narrow domain folder.

```text
packages/browser/pool/src/
  index.ts
  pool.ts
  process.ts
  schemas.ts
  types.ts
```

Avoid broad root-level catch-all files such as:

```text
src/helpers.ts
src/utils.ts
src/common.ts
src/misc.ts
src/types.ts
```

Split broad files by domain concept or capability.

For a large file, map its responsibilities, state and callers before extracting
code. Separate independent operations, fixture owners or runtime adapters when
the split makes each contract easier to trace. Keep a cohesive algorithm or
state transition together when extraction would scatter its invariants or
duplicate setup. Keep files cohesive and normally within 300–500 lines. This
range is an upper working range, not a minimum: a smaller clear owner is useful.
More than 500 lines needs a rare, specific readability reason, such as keeping
one inseparable algorithm or worked example understandable. Record that reason
where the project's checker or review can inspect it. Do not pad short files,
delete useful explanations, or extract trivial fragments to satisfy a number.
Do not create a one-file folder merely to shorten a filename.

Move useful internal comments and public documentation with the symbols they
explain. Rename corresponding tests and benchmarks when their source concept or
file changes. Update imports, exports, test and benchmark discovery, fixtures,
generated registrations, task inputs, cache identities and maintained examples
as one cutover. A tree view should
show the resulting owners; it cannot prove that their consumers were migrated.

### Entry-point files

Use `index.ts` or the repository's established entry-point convention to expose the public API.

Entry points should primarily re-export intentional public symbols. They should not contain large implementations, hidden initialization, or unrelated side effects.

```ts
export { create } from './create.ts';
export type { Pool, OptionsType } from './types.ts';
```

Avoid broad wildcard exports when they expose private implementation details or create accidental public APIs.

