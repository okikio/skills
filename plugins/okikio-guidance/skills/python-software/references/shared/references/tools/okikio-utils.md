# `@okikio/utils` packages

Read this page before you write a helper for time, cancellation, retries, limits,
settings, hashing, files or requests. Find the need in the first table and use
the call that is named there. Every example ran from the npm packages on
2026-12-25, on Node 26.15.1, Deno 2.9.10 and Bun 1.4.5.

This page covers `okikio/utils`. A project that uses another suite, such as
`Kaiju-Ind/Utils`, keeps that suite and its own names.

## Find the call

| You are about to write | Use | Call |
| --- | --- | --- |
| `5 * 60 * 1000` | `@okikio/duration` | `minutes(5)`; `elapsed(minutes(5))` gives milliseconds |
| `new Promise((r) => setTimeout(r, n))` | `@okikio/context` | `delay(n, signal)` |
| An `AbortController` with a timer | `@okikio/context` | `context.timeout(ctx, sec(5))` |
| A `finally` with three clean-up calls | `@okikio/dispose` | `new AsyncDisposableStack()`, then `defer()` |
| A `close()` that two callers can start | `@okikio/dispose/once` | `once(cleanup)`; both callers join the same result |
| A retry loop | `@okikio/capability/resilience` | `attempt(work, { policy: retry(…), … })` |
| A loop that asks "is there work?" | `@okikio/capability/resilience/poll` | `poll(iteration, options)` |
| `Promise.all` over many items | `@okikio/scheduler/concurrency` | `mapOrdered({ items, concurrency, map })` |
| A counter that limits jobs | `@okikio/scheduler/capacity` | `capacity.create({ job: 4 })`, then `acquire()` and `release()` |
| A list of reusable connections or pages | `@okikio/pool` | `pool.create(…)`, then `pool.withLease(…)` |
| `process.env.PORT ?? "3000"` | `@okikio/env` and `@okikio/schema` | `env.define({ PORT: env.variable(schema.coerce.number(…), …) })`. A project with Zod can keep it, with `/zod` |
| `Deno.args` or `process.argv` | A `#USAGE` line and `@okikio/env` | See [a task in TypeScript](mise-tasks.md#write-a-task-in-typescript) |
| `createHash("sha256")` | `@okikio/hash` | `await sha256(value)`; `/sync` has the same names without a promise |
| A random or a repeatable ID | `@okikio/hash/id`, `/uuid` | `random()`, `id("import", parts)`, `uuid.v7()` |
| A signature check | `@okikio/hash/hmac` | `hmac.sign("sha256", key, body)`, `hmac.verify(…)` |
| `text.split(",")` for a CSV file | `@okikio/format/csv` | `csv.parse(text, { headerRow: 1 })` |
| A loop that joins stream chunks | `@okikio/streams` | `lines(body, { maximumLineBytes })`, `batch(…)` |
| `{ ok: true, value }` types | `@okikio/result` | `ok(value)`, `fail(reason)` |
| A SQL string with `${}` in it | `@okikio/sql/postgres` | `sql.select(…).from(table).where(…)` |
| A filter, sort and page parser | `@okikio/query` | `query.selection({ fields, filters })` |
| `await request.json()` with checks | `@okikio/server`, `@okikio/http/request` | an endpoint, or `parseJson(request, { maximumBodyBytes })` |
| A 404 or 422 body | `@okikio/http/problem` | `problem.define(…)` for the RFC 9457 shape |
| A client that opens on first use | `@okikio/capability/resource` | `resource.define(…)`, `implement(…)`, `open(…)` |
| A job table, a lock table, a retry column | `@okikio/storage` and `@okikio/workflow` | a queue or a workflow on PostgreSQL |

If no row fits, look for the package in the
[package directory](https://github.com/okikio/utils/blob/main/docs/01-packages.md).
If no package fits, keep small local code and say what is missing.

`@std/*` is the other place to look. Take a path, glob, text or byte helper from
[`@std`](std.md). Take a lifetime, a policy or a contract from here.

## Install and import

```sh
pnpm add @okikio/context @okikio/duration
```

- **Use Node 26 or later.** Each package declares `engines.node: ">=26"`. With an
  older Node, npm silently installs version `0.0.0`, which is an empty
  placeholder. The error is then `Cannot find package …/index.js`. Change the
  Node version, not the import.
- Name each package that the code imports. In a library, use the focused package.
  `@okikio/utils/<package>` is for an application that wants one dependency, and
  `@okikio/utils/all` loads everything.
- Most packages are on npm only. `collection`, `dispose`, `duration`, `env`,
  `format`, `result`, `schema`, `sql` and `streams` are on JSR too.
- Zod and Valibot are optional peers of `@okikio/env`. Install the one that the
  project has already.

Import a package as a namespace when its names are short verbs. The call then
says what it creates:

```ts
import * as context from '@okikio/context';
import * as env from '@okikio/env/zod';
import * as pool from '@okikio/pool';
import { minutes, sec } from '@okikio/duration';
import type { Context } from '@okikio/context/types';
```

Types come by name from `/types`. Do not write `context.Context` in a signature.

## One lifetime for one piece of work

A context holds a signal, a deadline and a clean-up list. Open it with
`await using`, and give its signal to the call that does the work.

```ts
import * as context from '@okikio/context';
import { sec } from '@okikio/duration';

await using ctx = context.create({ id: 'import' });
await using step = context.timeout(ctx, sec(5));
const response = await fetch(url, { signal: step.signal });
```

- A context does not stop code that ignores its signal.
- The end of a child does not cancel its parent. The end of a parent cancels
  each child.
- The error for a deadline is `ContextDeadlineExceededError`. The error for a
  cancel is `ContextCancelledError`.
- `delay()` takes a **number of milliseconds**. `timeout()` takes a duration.
  `delay(sec(1))` fails with a `RangeError`.
- A test does not wait. Give the context a `TestClock`:

```ts
const clock = new context.TestClock();
await using ctx = context.create({ id: 'test', clock });
await using step = context.timeout(ctx, sec(5));
clock.advance({ seconds: 5 });
await Promise.resolve();
expect(step.signal.aborted).toBe(true);
```

## Settings

Describe the settings one time, in one file. The program reads its environment at
its start, and each other module receives the checked values.

```ts
import * as env from '@okikio/env/zod';
import { z } from 'zod';

/** The settings of the server. The host parses them once, at the start. */
export const Settings = env.define({
  PORT: env.variable(z.coerce.number().int().default(8000), { description: 'Port of the server.' }),
  TOKEN: env.secret(z.string().min(16), { description: 'Key of the mail provider.' }),
});

const settings = Settings.parseSync(env.ambient);
```

- `description` is required. A field without one throws when the module loads.
- Use `env.secret()` for a private value. The error text then names the field and
  not the value.
- In a test, pass `env.record({ PORT: '1', TOKEN: '…' })`. Do not change
  `process.env`.
- In a repository that uses Mise, the [environment schema](mise.md) in
  `mise.toml` says which variables must exist. This package turns their text into
  typed values. One does not replace the other.

## Retries, polls and limits

```ts
import { attempt, retry } from '@okikio/capability/resilience';
import { ms, sec } from '@okikio/duration';

const page = await attempt(() => read(url, ctx.signal), {
  signal: ctx.signal,
  policy: retry({ maximumAttempts: 4, initialDelay: ms(200), maximumDelay: sec(5) }),
  jitter: Math.random,
  isRetryable: (error) => error instanceof TemporaryError,
});
```

- `isRetryable` is required. Name the errors that can pass; do not write
  `() => true` in real code.
- Jitter is on by default and needs a source. Without `jitter: Math.random` the
  call throws `Retry jitter requires a sample source`. A test sets
  `jitter: false` in the policy.
- Retry a write only when a second write has no effect.

```ts
import { mapOrdered } from '@okikio/scheduler/concurrency';

const pages = mapOrdered({
  items: urls,
  concurrency: 4,
  map: (url, { signal }) => read(url, signal),
});
for await (const page of pages) await save(page);
```

`mapOrdered` is lazy: nothing starts until something reads it. Use `each` when
there is no result, and `mapUnordered` when the order has no meaning.

A capacity lease is released by hand, so put `lease.release()` in a `finally`.
A pool lease works with `await using`, and `pool.withLease(items, ctx, use)` is
the short form.

## Requests and services

Describe the endpoint first. The description opens nothing, so a client, a test
and a document can import it.

```ts
import * as response from '@okikio/http/response';
import * as schema from '@okikio/schema';
import * as endpoint from '@okikio/server/endpoint';
import * as service from '@okikio/server/service';

const Saved = response.ok(schema.object({ title: schema.string() }), {
  id: 'note.saved',
  description: 'The saved note.',
});
const Save = endpoint.post({
  id: 'note.save',
  path: '/notes',
  json: schema.object({ title: schema.string({ minLength: 1 }) }),
  responses: [Saved],
});
const Api = service.define({ id: 'notes', path: '/api', endpoints: [Save] });

const ApiLive = service.implement(Api, {
  endpoints: [endpoint.handler(Save, ({ input }) => response.create(Saved, { title: input.json.title }))],
});
await using api = service.create(service.compile(ApiLive), { host: {} });
```

`api.fetch(request)` runs it without a network, which is how a test calls it. An
empty title gives status 400 with a problem body that names `json.title`. The
handler never sees it. For resources, middleware and clients, read the
[service recipes](https://github.com/okikio/skills/blob/bb5481cae6f8af0db60dc6406d21fe3940dbbc0f/standard/skills/use-utils/references/services.md).

## Names that repeat

The packages use the same words for the same step. Use these words in a project
that builds on them.

| Word | Meaning |
| --- | --- |
| `define` | Describe a contract. It has no side effect, so it can be a module constant |
| `implement` | Connect code to that contract. Its name ends in `Live` |
| `compose` | Join definitions into one |
| `create` or `open` | Start something that has an owner. Use it with `await using` |
| `document`, `inspect` | Return plain data that describes a definition |
| `XSchema`, `XType` | A schema, and the type that comes from it |

## Traps

| You see | Cause | Do |
| --- | --- | --- |
| `Cannot find package …/index.js` | npm installed `0.0.0` on an old Node | Use Node 26, delete the lock entry and install again |
| `RangeError: Delay must be between…` | A duration went to `delay()` | Pass `elapsed(sec(1))` or a number |
| `Retry jitter requires a sample source` | No `jitter` option | Pass `jitter: Math.random` |
| `Environment field requires a description` | A field without text | Say what the value is for |
| `Unsupported SHA-2 algorithm` | `"sha-256"` | The name is `"sha256"` |
| A deadline passes and the work goes on | The signal was not given to the call | Pass `ctx.signal` to the I/O |
| A queue is empty after a restart | `queue.memory()` or `stores.memory()` | Use the PostgreSQL adapter for work that must survive |
| Two `Temporal.Duration` values are "equal" | `toEqual` from `@std/expect` does not compare them | Read [`@std/expect`](std-expect.md) |

## Sources

The packages at version 0.1.4 (`sql` 0.1.3; `dispose` and `duration` 0.1.1;
`capability`, `query`, `storage` and `utils` 0.2.0) from npm, and the
[source](https://github.com/okikio/utils/tree/41d097db844e438722d0ae96ca587deddd3ce5dc)
of 2026-12-23. The suite changes often. When a name on this page is missing, read
the `.d.mts` files of the installed version, and correct this page.
