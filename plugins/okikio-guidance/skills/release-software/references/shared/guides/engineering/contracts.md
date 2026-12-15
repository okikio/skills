# Names, schemas and public contracts

Contextual names, fields, validated data and deliberate public exports.

Read the [guide index](../engineering-standards.md) to select adjacent decisions. The
[shared quality contract](../software-quality.md) owns common engineering obligations.
Use the target project's current instructions and selected tools.

Read [review and authority](review.md) before an engineering change. Then load
only the owners affected by the task.

## Naming uses context before extra words

The surrounding package, module, namespace, parameter type, and return type already communicate meaning.

Prefer names in this order:

1. one precise word;
2. two words when one word is ambiguous;
3. three words when a real distinction still requires them;
4. more than three words is a reason to review the design.

Constants are exempt when a longer fixed name communicates an important invariant.

### Namespace-oriented operations

Prefer:

```ts
import * as storage from '@media/storage';
import * as codec from '@media/codec';
import * as parser from '@media/parser';

const root = await storage.getRoot();
const kind = codec.kind(value);
const events = parser.hls(source);
```

The namespace supplies the domain. The operation can stay short.

Do not turn the same API into:

```ts example=counterexample
getMediaStorageRootDirectory();
classifyMediaCodecKind();
parseHttpLiveStreamingManifest();
```

when the import context already contains those nouns.

### Prefer concrete verbs

Good project-owned verbs include:

```text
get
create
open
save
inspect
plan
convert
download
select
read
write
close
pause
resume
cancel
copy
move
remove
compile
resolve
```

Avoid vague verbs and nouns unless an external API requires them:

```text
generate
execute
handle
process
manager
helper
common
shared
misc
data
item
thing
```

`worker` names an actual runtime worker or queue worker. Do not use it for every object that performs work. Name the real process, browser page, thread, queue claim, lease, task, operation, or workflow activity when that is the actual concept.

Name the exact architecture concept instead of relying on a generic catch-all noun. Prefer an API entrypoint, validation seam, transaction commit, renderer context, ownership handoff, source conversion, version line, materialization point, or trust decision when that is the real concept.

`run()` can be correct when a namespace or domain type makes the operation exact. A top-level `run()` in a package full of unrelated behavior is usually not exact enough.

### `get` and `read` are different

Use `get` for addressable retrieval:

```ts
storage.getRoot();
config.get('output');
```

Use `read` when bytes, characters, records, or entries are actually consumed:

```ts
reader.read();
archive.read();
stream.read();
```

## Files and folders use their parents as context

Prefer one-word folders when the parent already supplies the missing noun.

```text
packages/media/hls/
packages/media/parser/
packages/rdf/xml/
utils/streams/
```

Use multiword kebab-case only when the concept genuinely needs more than one word.

Reserve underscore-prefixed entries for verified non-discoverable support entries inside auto-discovered trees. Do not use underscores as a general private-file convention.

Follow the [file ownership and size rules](../naming/modules.md) when splitting
or renaming source. Keep the normal 300–500-line range subordinate to a clear,
cohesive owner, and explain rare files over 500 lines. The same cutover includes
corresponding tests, benchmarks, discovery and maintained examples.

## Schemas, data types, and behavior types have different jobs

A runtime schema owns data that must be validated, decoded or shared as an
executable contract. Infer the accepted TypeScript type from that schema.
Use ordinary types for trusted in-process values that do not need runtime
validation. Do not add a schema merely to replace every interface or repeat
validation after another owner has already accepted the value.

A behavior interface owns operations, live capabilities or resource lifetime.

### Zod schema names

Every project-owned Zod schema constant ends in `Schema`:

```ts
SourceSchema
TrackSchema
ProjectConfigSchema
TaskStateSchema
```

### Project-owned data types

Project-owned data types normally end in `Type`:

```ts
SourceType
TrackType
ProjectConfigType
TaskStateType
```

Infer them from the schema when the schema owns the same shape:

```ts
/** Accept a URL source and reject fields outside the public input contract. */
export const SourceSchema = z.strictObject({
  /** Select the URL source variant during decoding. */
  kind: z.literal('url'),
  /** Absolute source URL; access policy is checked before a request is sent. */
  url: z.url(),
});

/** A URL source after validation; parsing does not fetch it. */
export type SourceType = z.output<typeof SourceSchema>;
```

Do not maintain a second hand-written interface that can drift from the schema.

### Behavior interfaces use the concrete noun

A behavior interface does not need `Type` merely because it is written in TypeScript:

```ts
/** A destination whose caller controls the final write and close sequence. */
interface Writer {
  /** Complete one positioned write before the caller reuses its bytes. */
  write(write: WriteType): Promise<void>;
  /** Finish pending output and release the owned destination. */
  close(): Promise<void>;
}
```

Other examples:

```text
Writer
Task<Result>
FileHandle
Adapter
Client
Driver
Bridge
```

The noun must still be precise in the project model.

### Put field documentation on the schema that owns the field

When a Zod object schema is the authoring source for project-owned data, document important fields directly on the schema properties. This lets the schema own both the executable data contract and the field meaning that editor tooling should expose.

```ts
/** Bound parallel reads from one source before requests are admitted. */
export const SourceSchema = z.strictObject({
  /**
   * Maximum simultaneous requests for this source.
   *
   * Higher values can improve range-read throughput but increase remote
   * request load and local buffering pressure.
   *
   * @default 4
   * @example 8
   */
  concurrency: z.int().min(1).max(64).default(4),
});

/** Source read policy with the default concurrency already applied. */
export type SourceType = z.output<typeof SourceSchema>;
```

Do not maintain a handwritten mirror interface only to hold field comments.

For repository-owned defaults and fixtures, `satisfies z.input<typeof Schema>` is a useful compile-time check when it improves contextual documentation and detects drift:

```ts
const defaults = {
  concurrency: 4,
} satisfies z.input<typeof SourceSchema>;
```

A public `defineConfig(...)`-style helper should provide schema-derived contextual typing itself. End users should not have to add `satisfies` to normal configuration authoring.

## Standard Schema is for validator interoperability

Zod is the default executable schema authoring example in this collection. Preserve a project's selected validator when it meets the contract.

A generic package should not require Zod-specific introspection merely to accept a validator. When the real requirement is:

> Accept any compatible TypeScript validation library.

use Standard Schema at that integration seam.

```text
first-party schema
  Zod v4

portable validation input
  Standard Schema

JSON Schema representation / conversion
  Standard JSON Schema
```

Standard Schema and Standard JSON Schema solve different problems. Do not use the names interchangeably.

## Project-owned fields normally use camelCase

Use `camelCase` for project-owned TypeScript and JSON fields.

Preserve another spelling when an external contract defines it:

```text
HTTP header
provider JSON
SQL column
legacy durable record
standardized file format
```

Map provider data explicitly into project data when the internal contract should differ.

Do not impose snake case on all records merely because they are serializable.

## Public exports should be intentional

Every exported runtime symbol becomes part of the support surface.

Prefer direct schema and type exports:

```ts
import { SourceSchema, type SourceType } from '@media/source';
```

Prefer namespace imports for coherent runtime operations:

```ts
import * as source from '@media/source';

const input = await source.open(ctx, request);
```

Do not use a namespace to make an incoherent module appear coherent.

Keep root entry points import-safe. Runtime-specific adapters belong behind explicit subpaths.

