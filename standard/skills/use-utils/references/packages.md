# Okikio Utils source package map

Read [the call for each need](../../../references/tools/okikio-utils.md) first when
you know what you are about to write. Use this map to see what each package owns
and which entries it has. Every row names an `@okikio/<package>` package. Slash
entries are public subpaths; choose an exact entry and do not import a wildcard.

**Versions:** the `latest` tag of npm on 2026-12-25. Each package needs Node 26 or
later. The guide links point at the source commit
`41d097db844e438722d0ae96ca587deddd3ce5dc`. Compare them with the version in the
consumer's lockfile, and keep an owner that already does the work.

## Lifetime, control and cleanup

| Package and version | Purpose | Public entries |
| --- | --- | --- |
| [`context` 0.1.4][context] | Give related work one lifetime, deadline and cancellation signal | `/state`, `/events`, `/testing` |
| [`dispose` 0.1.1][dispose] | Give cleanup one owner | `/once`, `/run`, `/polyfill`, `/ponyfill` |
| [`duration` 0.1.1][duration] | Write and convert time budgets such as `sec(8)` | `/units`, `/conversion`, `/instant`, `/temporal`, `/polyfill` |
| [`task` 0.1.4][task] | Pause, resume or cancel one local operation and await its result | `/group`, `/progress` |
| [`result` 0.1.4][result] | Return success or failure as a value; declare failures; bound faults | `/failure`, `/fault`, `/async` |

## Work, scheduling and recovery

| Package and version | Purpose | Public entries |
| --- | --- | --- |
| [`activity` 0.1.4][activity] | Declare a named job with checked input and output, and run it | `/engine`, `/local`, `/process`, `/worker`, `/http`, `/selection` |
| [`workflow` 0.1.4][workflow] | Record a program's steps so a new worker can resume it after a crash | `/dispatch`, `/history`, `/replay`, `/execution`, `/actors`, `/testing` |
| [`scheduler` 0.1.4][scheduler] | Reserve capacity, bound concurrency, queue work and share workers fairly between tenants | `/capacity`, `/concurrency`, `/queue`, `/fair` |
| [`pool` 0.1.4][pool] | Reuse a costly resource, such as a connection or a page, with leases | root |
| [`worker` 0.1.4][worker] | Own a child process or thread, its streams and its messages | `/process`, `/thread`, `/protocol`, `/supervisor`, `/stream` |
| [`storage` 0.2.0][storage] | Store workflow history, queues, state, sessions and outbox records | `/workflow/postgres`, `/queue/postgres`, `/state`, `/session/postgres`, `/outbox/postgres`, `/actors/postgres` |
| [`capability` 0.2.0][capability] | Declare resources and requirements; announce effects; choose retries | `/resource`, `/requirement`, `/effect`, `/resilience`, `/execution` |

## Services and the wire

| Package and version | Purpose | Public entries |
| --- | --- | --- |
| [`server` 0.1.4][server] | Define endpoints and services, compile them and host them; gateways | `/endpoint`, `/service`, `/gateway`, `/middleware`, `/http`, `/client` |
| [`http` 0.1.4][http] | Read requests, cookies and headers; write responses and RFC 9457 problems | `/request`, `/response`, `/problem`, `/cookie`, `/webhook` |
| [`hono` 0.1.4][hono] | Host an existing Hono application through the server contract | root |
| [`query` 0.2.0][query] | Declare the fields a caller may filter, sort and select; parse requests | `/definition`, `/expression`, `/pagination`, `/cursor`, `/url`, `/postgres` |
| [`authz` 0.1.4][authz] | Declare permissions, roles and plan entitlements; check access | `/permission`, `/role`, `/entitlement` |

## Data, formats and configuration

| Package and version | Purpose | Public entries |
| --- | --- | --- |
| [`schema` 0.1.4][schema] | Validate values and two-way conversions (codecs), share contracts | `/zod`, `/codec`, `/time`, `/types` |
| [`env` 0.1.4][env] | Read raw configuration once and validate it into typed options | `/zod`, `/standard`, `/valibot`, `/resolve` |
| [`format` 0.1.4][format] | Parse and write CSV; parse sitemaps, robots.txt and CSS under input budgets | `/csv`, `/sitemap`, `/robots`, `/css` |
| [`sql` 0.1.3][sql] | Build typed SQL statements and tables; the application runs them | `/postgres`, `/postgres/drizzle`, `/postgres/kysely`, `/postgres/pg`, `/postgres/postgresjs`, `/postgres/cockroach` |
| [`streams` 0.1.4][streams] | Pass bounded bytes, text, JSON and frames while respecting the reader | `/bytes`, `/text`, `/json`, `/frame`, `/reader`, `/events` |
| [`hash` 0.1.4][hash] | Hash exact bytes; derive stable IDs; HMAC | `/digest`, `/id`, `/uuid`, `/hmac`, `/stream` |
| [`collection` 0.1.4][collection] | Catalogs of named definitions; record fields and bounded JSON changes | `/catalog`, `/record`, `/iterable` |
| [`input` 0.1.4][input] | Collect form, keyboard, pointer, file and clipboard input in a UI | `/forms`, `/keys`, `/pointer`, `/files`, `/commands` |

## Runtimes and observation

| Package and version | Purpose | Public entries |
| --- | --- | --- |
| [`runtime` 0.1.4][runtime] | Use Deno, Node, Bun and browser APIs behind one contract | `/deno/*`, `/node/*`, `/bun/worker`, `/browser/worker` |
| [`telemetry` 0.1.4][telemetry] | Report events, traces and metrics; the application picks backends | `/logtape`, `/otel`, `/server`, `/observe`, `/lifecycle` |
| [`utils` 0.2.0][utils] | Forward focused package entries from one umbrella | `/<package>/…`, `/all` |

Prefer the focused package in a library. An application may use `@okikio/utils/<package>`; `/all` loads the whole
graph and is only for deliberate broad composition.

The package links open their main guides. These additional guides explain
the distinct capabilities grouped under one package:

- `scheduler`: [Concurrency][scheduler-2], [Queue][scheduler-3].
- `worker`: [Worker][worker-2].
- `storage`: [Outbox][storage-2].
- `capability`: [Effect][capability-2], [Resilience][capability-3].
- `format`: [Sitemap][format-2].
- `collection`: [Record][collection-2].

## Owner and export checks

- Use `context/state` for local/persisted cells and read-only observations;
  `capability/resource` owns resource acquisition. There are no standalone
  `state` or `resource` packages in this map.
- Keep external `@okikio/observables` for Observable operators and EventBus.
  Context and Input use it; `@okikio/utils/observables` is not an export.
- `server/service` exports both `compile` and `compileDefinition` for executable
  and definition-only graphs. `server/client` and `server/gateway/openapi` exist;
  `http/client` does not.
- `query/postgres` compiles SQL and parameters. It never executes SQL and does
  not replace a database client, ORM, auth factory or SPARQL engine.
- Old standalone entitlement, meter and codec APIs moved to
  `authz/entitlement`, `capability/effect/meter` and `schema/codec`. Follow the
  [consolidation guide](https://github.com/okikio/utils/blob/41d097db844e438722d0ae96ca587deddd3ce5dc/docs/maintenance/04-consolidation.md), not a scope-only rename.
- Application-specific entities, facts, extractors, registries, crawl definitions,
  SQL/Drizzle wrappers and private application packages have no implied counterpart.
  Inspect their actual contract and migrate only verified operations.

## Sources and freshness

On 2026-12-25 every entry that this collection names was compared with the
`exports` of the npm packages, and the [package directory](https://github.com/okikio/utils/blob/41d097db844e438722d0ae96ca587deddd3ce5dc/docs/01-packages.md)
was read at that commit. There are 27 focused packages and the `utils` umbrella.
A version here is out of date after the next release; the lockfile decides.

[context]: https://github.com/okikio/utils/blob/41d097db844e438722d0ae96ca587deddd3ce5dc/docs/context/README.md
[dispose]: https://github.com/okikio/utils/blob/41d097db844e438722d0ae96ca587deddd3ce5dc/docs/packages/dispose.md
[duration]: https://github.com/okikio/utils/blob/41d097db844e438722d0ae96ca587deddd3ce5dc/docs/packages/duration.md
[task]: https://github.com/okikio/utils/blob/41d097db844e438722d0ae96ca587deddd3ce5dc/docs/task/README.md
[result]: https://github.com/okikio/utils/blob/41d097db844e438722d0ae96ca587deddd3ce5dc/docs/result/README.md
[activity]: https://github.com/okikio/utils/blob/41d097db844e438722d0ae96ca587deddd3ce5dc/docs/activity/README.md
[workflow]: https://github.com/okikio/utils/blob/41d097db844e438722d0ae96ca587deddd3ce5dc/docs/workflows/README.md
[scheduler]: https://github.com/okikio/utils/blob/41d097db844e438722d0ae96ca587deddd3ce5dc/docs/scheduler/capacity.md
[scheduler-2]: https://github.com/okikio/utils/blob/41d097db844e438722d0ae96ca587deddd3ce5dc/docs/scheduler/concurrency.md
[scheduler-3]: https://github.com/okikio/utils/blob/41d097db844e438722d0ae96ca587deddd3ce5dc/docs/scheduler/queue.md
[pool]: https://github.com/okikio/utils/blob/41d097db844e438722d0ae96ca587deddd3ce5dc/docs/packages/pool.md
[worker]: https://github.com/okikio/utils/blob/41d097db844e438722d0ae96ca587deddd3ce5dc/docs/worker/process.md
[worker-2]: https://github.com/okikio/utils/blob/41d097db844e438722d0ae96ca587deddd3ce5dc/docs/worker/thread.md
[storage]: https://github.com/okikio/utils/blob/41d097db844e438722d0ae96ca587deddd3ce5dc/docs/storage/workflow.md
[storage-2]: https://github.com/okikio/utils/blob/41d097db844e438722d0ae96ca587deddd3ce5dc/docs/storage/outbox.md
[capability]: https://github.com/okikio/utils/blob/41d097db844e438722d0ae96ca587deddd3ce5dc/docs/capability/resource.md
[capability-2]: https://github.com/okikio/utils/blob/41d097db844e438722d0ae96ca587deddd3ce5dc/docs/capability/effect/README.md
[capability-3]: https://github.com/okikio/utils/blob/41d097db844e438722d0ae96ca587deddd3ce5dc/docs/capability/resilience.md
[server]: https://github.com/okikio/utils/blob/41d097db844e438722d0ae96ca587deddd3ce5dc/docs/server/README.md
[http]: https://github.com/okikio/utils/blob/41d097db844e438722d0ae96ca587deddd3ce5dc/docs/http/README.md
[hono]: https://github.com/okikio/utils/blob/41d097db844e438722d0ae96ca587deddd3ce5dc/docs/packages/hono.md
[query]: https://github.com/okikio/utils/blob/41d097db844e438722d0ae96ca587deddd3ce5dc/docs/packages/query.md
[authz]: https://github.com/okikio/utils/blob/41d097db844e438722d0ae96ca587deddd3ce5dc/docs/authz/README.md
[schema]: https://github.com/okikio/utils/blob/41d097db844e438722d0ae96ca587deddd3ce5dc/docs/schema/README.md
[env]: https://github.com/okikio/utils/blob/41d097db844e438722d0ae96ca587deddd3ce5dc/docs/packages/env.md
[format]: https://github.com/okikio/utils/blob/41d097db844e438722d0ae96ca587deddd3ce5dc/docs/format/csv.md
[format-2]: https://github.com/okikio/utils/blob/41d097db844e438722d0ae96ca587deddd3ce5dc/docs/format/sitemap.md
[streams]: https://github.com/okikio/utils/blob/41d097db844e438722d0ae96ca587deddd3ce5dc/docs/packages/streams.md
[hash]: https://github.com/okikio/utils/blob/41d097db844e438722d0ae96ca587deddd3ce5dc/docs/hash/README.md
[collection]: https://github.com/okikio/utils/blob/41d097db844e438722d0ae96ca587deddd3ce5dc/docs/collection/catalog.md
[collection-2]: https://github.com/okikio/utils/blob/41d097db844e438722d0ae96ca587deddd3ce5dc/docs/collection/record.md
[input]: https://github.com/okikio/utils/blob/41d097db844e438722d0ae96ca587deddd3ce5dc/docs/input/01-collection.md
[runtime]: https://github.com/okikio/utils/blob/41d097db844e438722d0ae96ca587deddd3ce5dc/docs/packages/deno.md
[telemetry]: https://github.com/okikio/utils/blob/41d097db844e438722d0ae96ca587deddd3ce5dc/docs/telemetry/README.md
[utils]: https://github.com/okikio/utils/blob/41d097db844e438722d0ae96ca587deddd3ce5dc/docs/packages/utils.md
[sql]: https://github.com/okikio/utils/blob/41d097db844e438722d0ae96ca587deddd3ce5dc/packages/sql/README.md
