# Concrete names and operations

The current naming contract, contextual brevity, domain nouns, methods and runtime identifiers.

Read the [guide index](../naming-and-folder-structure-guide.md) to select adjacent decisions. The
[shared quality contract](../software-quality.md) owns common engineering obligations.
Use the target project's current instructions and selected tools.


> **Current cross-project rule:** read the applicable [engineering-standards](../engineering-standards.md) sections first; inspect headings to select them rather than reading unrelated chapters. This guide remains the detailed naming and placement reference. The current standard owns cross-project `Schema`/`Type`, `get`/`read`, `ctx`, `utils/`, `packages/`, `registry/`, and executable-composition rules.


## Applying the examples

Judge a convention by the reader contract it protects. Namespace-oriented
runtime operations do not require namespace imports for test runners, assertions,
schemas, or types. Keep protocol-required spellings exact. Preserve local
formatting and visible test scenarios; do not create public API documentation or
schemas for trivial private fixtures just to reproduce an example's shape.

Package paths under `@example/` and the illustrated folder layout are fictional.
Use the repository's existing exports, formatter and ownership conventions.

## Purpose

This guide defines how software symbols, files, folders, packages, and executable entry points should be named and organized.

The objective is to make the codebase readable without prior context. Names should reveal what a value represents, what an operation does, which runtime resource owns it, and where an implementation belongs.

This guide separates generic mechanisms, concrete capabilities, declarative
definitions, and executable composition. `utils/`, `packages/`, `registry/`, and
`clis/` are an illustrative application layout. The public `okikio/utils`
workspace instead keeps generic source packages under `packages/*`. Follow the
consumer's actual ownership and dependency graph. Verify source or release
resolution before adopting a package; directory names do not prescribe a taxonomy.

## Core principle

> Use the most concrete plain-English name that accurately describes the domain concept, runtime resource, operation, or result. Organize generic primitives separately from concrete capabilities and executable composition.

A reader should not need to open an implementation to learn whether a so-called worker is a process, thread, browser tab, queue consumer, or orchestration task.


## Current naming contract

Apply this contract to declarations, call sites and documentation examples.
An example must demonstrate the current rule instead of relying on a later
instruction to correct it.

### Prefer one word, then add only necessary context

Prefer one concrete word when the package, folder, module, type, or namespace
already supplies the rest of the meaning. Use two words when one word is
ambiguous. Use three words only when a real distinction still requires them.
Treat more than three project-owned words as a design warning. Constants are
exempt because protocol and domain keys sometimes need to encode a complete
fixed name.

Avoid vague project-owned words such as `generate`, `execute`, `handle`,
`process`, `manager`, `helper`, `common`, `shared`, `misc`, `data`, `item`,
`thing`, and `worker` when a more exact concept exists. These words are valid
when they are the actual external or platform concept.

Do not use a generic architecture noun when a concrete concept is available. Name the thing that a reader can point at: the API, the process, the transaction, the request or the file. Words such as edge, boundary, zone and seam name a drawing in the author's mind.

`ctx` is acceptable for one well-typed execution context when the surrounding
operation makes its meaning obvious. Do not turn `ctx` into a universal bag of
unrelated services, state, configuration, logging, storage, and resources.

### Schemas own validated data shapes

Use a runtime schema when input must be checked, a persisted record must be
decoded, or a shared executable contract needs one source of truth. Infer the
TypeScript data type from that schema. A trusted in-process value does not need
a schema merely to give it a type; do not repeatedly validate a value that has
already been accepted by its owner.

Every Zod schema constant ends in `Schema`.

Project-owned data types inferred from executable schemas normally end in
`Type`:

```ts
/** Accepted source variants; each variant owns its validation and field meaning. */
export const SourceSchema = z.discriminatedUnion('kind', [
  UrlSourceSchema,
  BlobSourceSchema,
  StreamSourceSchema,
]);

/** A source after its selected variant has passed validation. */
export type SourceType = z.output<typeof SourceSchema>;
```

Do not duplicate a schema-owned record with a hand-written TypeScript interface.
Use an interface or class for behavior, a live resource, or a provider contract.
Behavior contracts use the concrete domain noun without `Type`:

```ts
/** A byte destination whose owner must await disposal after the last write. */
export interface Writer extends AsyncDisposable {
  /** Accept bytes in call order; the caller retains ownership of the buffer. */
  write(chunk: Uint8Array): Promise<void>;
}
```

Direct imports are the default for schemas, schema-derived data types, and
individually meaningful constants. Namespace imports are for coherent operation
families whose short call sites become clearer with the namespace.

### Important fields are contracts too

A field deserves documentation when its name and primitive type do not fully
communicate its meaning. Document units, defaults, missing/null meaning,
ownership, provenance, lifecycle state, limits, and terminal conditions where
those details affect behavior. Apply the same rule to important internal fields
such as sequence numbers, cache generations, lease state, parser cursors, and
retirement markers.

## Naming foundations

Names should communicate:

- the domain concept being represented
- the operation being performed
- the runtime resource involved
- ownership and lifecycle when relevant
- whether a value is input, state, success, failure, or a recoverable problem
- whether a module is generic, concrete, declarative, or executable

Prefer complete words by default. Shorter words are appropriate when the surrounding module, namespace, type, and call site all preserve the missing meaning. The shorter form must remain clear both where it is defined and everywhere it is used.

Do not abbreviate merely to save characters. A short name is successful only when a reader can recover its exact meaning without opening the implementation. Use TSDoc or a focused comment to establish domain-specific terminology that is not already obvious.

Prefer:

```ts
const browserProcessCount = 4;
const routeCaptureResult = await captureRoute({ route, browserContext, archiveWriter, signal });
```

Avoid:

```ts example=counterexample
const workerCount = 4;
const res = await run({ route, ctx, writer, signal });
```

## Context-supported short names

A name may be shorter when its surrounding context carries the omitted meaning at both the definition and every usage.

```ts
import * as processPool from '@example/browser/pool';

const pool = processPool.create(options);
await pool.dispose();
```

Here, `processPool.create` makes `create` precise, and the `pool` value remains clear inside a module that operates on one kind of pool.

Short forms are appropriate for:

- a namespace operation whose namespace supplies the domain, such as `lease.acquire` or `facts.extract`
- a local value whose type and containing function make the concept unambiguous, such as `route`, `options`, `result`, or `ctx`
- a filename whose parent folders supply the omitted context, such as `process.ts` inside `browser/pool/`
- an established ecosystem abbreviation whose meaning is stable, such as `URL`, `HTTP`, `CLI`, or `ctx` for a typed execution context

Do not shorten a public symbol when consumers are likely to import it directly and lose the namespace or folder context.

Prefer:

```ts
import * as capture from '@example/browser/capture';

const result = await capture.page({ route, browserContext, archiveWriter, signal });
```

Avoid an ambiguous direct import:

```ts example=counterexample
import { page } from '@example/browser/capture';

const result = await page({ route, browserContext, archiveWriter, signal });
```

A short name must not depend on context available only to its author.

Test a short name where people read it, not where you wrote it. `look(database, now)` in a worker makes the reader guess what is looked at. The name must still say **what it works on and what happens to it**: `patterns.createMissingEvents` creates the Events that are missing. Names such as `own`, `current`, `keep`, `together` and `place` have the same problem, because each of them fits a hundred functions.

One word means one thing within a folder. When `round` is both a pass of the worker and the moment that a group settles up, rename one of them. A name must also not promise another effect: a function that marks messages as read is `markRead`, because `readMessages` says that it returns them.

## Read the call as a reviewer

A review page shows the call without types and without help on hover. Read `namespace.function(arguments)` there, and
ask what a person expects who has never opened the file. When the expectation is wrong or empty, change the name.

| At the call | What a reviewer expects | Better |
| --- | --- | --- |
| `conversations.listConversations(…)` | A list of conversations. The word is there two times | `conversations.list(…)` |
| `payments.answer(…)` | A question about a payment. Which one? | `payments.respond(…)`, when a person confirms or rejects one |
| `accounts.requireForEntry(…)` | Unclear: required by whom, and which entry? | `accounts.assertOpen(…)`, when it stops for a closed account |
| `drain({ pick, work })` | Something is emptied | `forEachDue(…)`, or a loop in the caller |
| `signIn.isFor(request)` | Nothing that a person can say | `signIn.matches(request)` |
| `Answers.confirm.then` | A promise | `PaymentTransitions.confirm.to` |
| `schedules.createDue(…)` | Create a due… what? | `patterns.createMissingEvents(…)` |

Four rules follow from it:

1. **The namespace is the thing and the function is the act.** Neither repeats the other.
2. **Use the verb that a person uses for this act.** `create` is right for a new record. A person *responds* to a request,
   *closes* an account and *invites* a guest. A pattern such as "always `create`" makes a short name and hides the act.
3. **Keep the word that prevents a question.** `createMissingEvents` is longer than `createDue`, and nobody has to open
   the file.
4. **A table of allowed changes has the word for that**: states and transitions. Its keys then read as "from" and "to".

Look at the code before you choose. `assertOpen` is a good name only if the function stops for a closed account. A clear
name for something else is worse than a vague one.

## Concrete domain names

Use names that identify the actual concept rather than a generic role.

Prefer:

```ts
await browserPool.create();
await lease.acquire();
await archive.capture();
facts.extract();
await analysisPool.dispose();
```

These namespaces identify browser processes, route leases, page archives,
technology facts and analysis threads. Use the actual package namespace at the
call site so those meanings remain visible.

Avoid vague names:

```ts example=counterexample
run();
execute();
handle();
process();
manage();
doWork();
```

Generic verbs are acceptable only when the surrounding namespace makes the operation unambiguous.

```ts
await lease.acquire({ routeId, ownerId, expiresAt });
await workflow.start({ definition, input, signal });
```

In these examples, the namespace supplies the missing domain meaning.

## Functions and methods

Function names should use a concrete verb. Add the object only when the
namespace or receiver does not already identify it.

```ts
browserPool.create();
routes.getManifest();
manifest.read();
options.parse();
archive.validate();
evidence.normalize();
archive.write();
```

Use verbs consistently:

| Verb | Intended meaning |
| --- | --- |
| `create` | Construct a new value or owned resource |
| `define` | Declare a reusable schema, resource, service, workflow, or policy |
| `get` | Retrieve an already available value, registration, configuration, or resource by identity or location |
| `read` | Consume bytes, text, records, or entries from a file, stream, reader, cursor, or similarly sequential source |
| `parse` | Convert and validate external input into an accepted representation |
| `normalize` | Convert equivalent forms into one canonical representation |
| `resolve` | Select or derive a concrete value from available candidates or dependencies |
| `acquire` | Obtain temporary ownership of a resource or lease |
| `release` | Return explicitly acquired ownership without destroying the underlying system |
| `dispose` | Permanently end ownership and release all associated resources |
| `capture` | Observe and persist browser, network, archive, or page evidence |
| `extract` | Derive structured facts from observed input |
| `detect` | Determine whether defined evidence satisfies a technology or capability definition |
| `enqueue` | Add work to a queue |
| `dequeue` | Remove or lease work from a queue |

Do not use different verbs for the same operation without a semantic reason.

### Prefer `get` over `read` for retrieval

Use `get` when the operation retrieves a value that is already addressable through an identifier, key, registry, map, configuration object, or resolved service.

```ts
routes.get(routeId);
config.get('capture');
browserPool.get(processId);
technologies.get(technologyId);
```

Reserve `read` for operations where reading is part of the actual behaviour, especially files, streams, archive entries, readers, cursors, or sequential records.

```ts
manifest.read(path);
archive.read(reader);
queue.read(cursor);
```

Prefer `get` when either verb would be technically possible but the caller is conceptually retrieving a value rather than consuming input.

### Avoid generic lifecycle names

Avoid functions such as:

```ts example=counterexample
runWorker();
startManager();
stopHandler();
```

Use the actual resource and lifecycle operation:

```ts
browser.start();
browserPool.dispose();
routeQueue.close();
capture.cancel();
```

## Runtime identifiers

Use `camelCase` for runtime values:

- variables
- functions
- methods
- object properties
- factory functions
- executable operations

```ts
const pool = await browserPool.create(options);
const result = await capture.domain({ domain, pool, writer, signal });
```

Names should preserve useful distinctions:

```ts
const route = routeRecord.route;
const normalizedRoute = normalizeRoute(route);
const routeCaptureResult = await captureRoute({ route: normalizedRoute, browserContext, signal });
```

Do not reuse one vague variable through several transformations.

