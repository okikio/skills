# Okikio Utils source package map

Find the smallest owner in [okikio/utils](https://github.com/okikio/utils).
Every row names an `@okikio/<package>` source package. Slash entries are public
subpaths at the recorded revision; choose an exact entry rather than importing
literal wildcard or brace notation.

**Source snapshot:** `32ecdf41cf9d29ea2cd0ffe2605f9199d4afa0a7`, checked 2026-11-26.
The table's versions come from source manifests, not confirmed registry
releases. npm exposed only placeholders or missing packages at that check;
JSR publication could not be verified. Follow [adoption](adoption.md) before
installation. Preserve the consumer's existing owner when it already fits.

## Lifetime, control and cleanup

| Package and source version | Purpose | Public entries |
| --- | --- | --- |
| [`context` 1.0.0][context] | Give related work one lifetime, deadline and cancellation signal | `/state`, `/events`, `/testing` |
| [`dispose` 0.1.0][dispose] | Give cleanup one owner | `/once`, `/run`, `/polyfill`, `/ponyfill` |
| [`duration` 0.1.0][duration] | Write and convert time budgets such as `sec(8)` | `/units`, `/conversion`, `/instant`, `/temporal`, `/polyfill` |
| [`task` 0.1.0][task] | Pause, resume or cancel one local operation and await its result | `/group`, `/progress` |
| [`result` 1.0.0][result] | Return success or failure as a value; declare failures; bound faults | `/failure`, `/fault`, `/async` |

## Work, scheduling and recovery

| Package and source version | Purpose | Public entries |
| --- | --- | --- |
| [`activity` 1.0.0][activity] | Declare a named job with checked input and output, and run it | `/engine`, `/local`, `/process`, `/worker`, `/http`, `/selection` |
| [`workflow` 1.0.0][workflow] | Record a program's steps so a new worker can resume it after a crash | `/dispatch`, `/history`, `/replay`, `/execution`, `/testing` |
| [`scheduler` 1.0.0][scheduler] | Reserve capacity, bound concurrency and queue accepted work | `/capacity`, `/concurrency`, `/queue` |
| [`pool` 0.1.0][pool] | Reuse a costly resource, such as a connection or a page, with leases | root |
| [`worker` 1.0.0][worker] | Own a child process or thread, its streams and its messages | `/process`, `/thread`, `/protocol`, `/supervisor`, `/stream` |
| [`storage` 1.0.0][storage] | Store workflow history, queues, state, sessions and outbox records | `/workflow/postgres`, `/queue/postgres`, `/state`, `/session/postgres`, `/outbox/postgres` |
| [`capability` 1.0.0][capability] | Declare resources and requirements; announce effects; choose retries | `/resource`, `/requirement`, `/effect`, `/resilience`, `/execution` |

## Services and the wire

| Package and source version | Purpose | Public entries |
| --- | --- | --- |
| [`server` 1.0.0][server] | Define endpoints and services, compile them and host them; gateways | `/endpoint`, `/service`, `/gateway`, `/middleware`, `/http`, `/client` |
| [`http` 1.0.0][http] | Read requests, cookies and headers; write responses and RFC 9457 problems | `/request`, `/response`, `/problem`, `/cookie`, `/webhook` |
| [`hono` 0.1.0][hono] | Host an existing Hono application through the server contract | root |
| [`query` 1.0.0][query] | Declare the fields a caller may filter, sort and select; parse requests | `/definition`, `/expression`, `/pagination`, `/cursor`, `/url`, `/postgres` |
| [`authz` 0.1.0][authz] | Declare permissions, roles and plan entitlements; check access | `/permission`, `/role`, `/entitlement` |

## Data, formats and configuration

| Package and source version | Purpose | Public entries |
| --- | --- | --- |
| [`schema` 1.0.0][schema] | Validate values and two-way conversions (codecs), share contracts | `/zod`, `/codec`, `/time`, `/types` |
| [`env` 1.0.0][env] | Read raw configuration once and validate it into typed options | `/zod`, `/standard`, `/valibot`, `/resolve` |
| [`format` 1.0.0][format] | Parse and write CSV; parse sitemaps under input budgets | `/csv`, `/sitemap` |
| [`streams` 0.1.0][streams] | Pass bounded bytes, text, JSON and frames while respecting the reader | `/bytes`, `/text`, `/json`, `/frame`, `/reader`, `/events` |
| [`hash` 0.1.0][hash] | Hash exact bytes; derive stable IDs; HMAC | `/digest`, `/id`, `/uuid`, `/hmac`, `/stream` |
| [`collection` 1.0.0][collection] | Catalogs of named definitions; record fields and bounded JSON changes | `/catalog`, `/record`, `/iterable` |
| [`input` 1.0.0][input] | Collect form, keyboard, pointer, file and clipboard input in a UI | `/forms`, `/keys`, `/pointer`, `/files`, `/commands` |

## Runtimes and observation

| Package and source version | Purpose | Public entries |
| --- | --- | --- |
| [`runtime` 1.0.0][runtime] | Use Deno, Node, Bun and browser APIs behind one contract | `/deno/*`, `/node/*`, `/bun/worker`, `/browser/worker` |
| [`telemetry` 0.1.0][telemetry] | Report events, traces and metrics; the application picks backends | `/logtape`, `/otel`, `/server`, `/observe`, `/lifecycle` |
| [`utils` 1.0.0][utils] | Forward focused package entries from one umbrella | `/<package>/…`, `/all` |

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
  [consolidation guide](https://github.com/okikio/utils/blob/32ecdf41cf9d29ea2cd0ffe2605f9199d4afa0a7/docs/maintenance/04-consolidation.md), not a scope-only rename.
- Application-specific entities, facts, extractors, registries, crawl definitions,
  SQL/Drizzle wrappers and private application packages have no implied counterpart.
  Inspect their actual contract and migrate only verified operations.

## Sources and freshness

The public [package directory](https://github.com/okikio/utils/blob/32ecdf41cf9d29ea2cd0ffe2605f9199d4afa0a7/docs/01-packages.md), each linked package
README/manifest and export target were inspected at `32ecdf41cf9d29ea2cd0ffe2605f9199d4afa0a7` on 2026-11-26.
The source contains 27 packages with 516 declared entries including umbrella
forwarders. These counts describe the checkout, not independently installed
packages. Source versions and registry availability are separate evidence.

[context]: https://github.com/okikio/utils/blob/32ecdf41cf9d29ea2cd0ffe2605f9199d4afa0a7/docs/context/01-guide.md
[dispose]: https://github.com/okikio/utils/blob/32ecdf41cf9d29ea2cd0ffe2605f9199d4afa0a7/docs/dispose.md
[duration]: https://github.com/okikio/utils/blob/32ecdf41cf9d29ea2cd0ffe2605f9199d4afa0a7/docs/packages/05-duration.md
[task]: https://github.com/okikio/utils/blob/32ecdf41cf9d29ea2cd0ffe2605f9199d4afa0a7/docs/task/01-guide.md
[result]: https://github.com/okikio/utils/blob/32ecdf41cf9d29ea2cd0ffe2605f9199d4afa0a7/docs/packages/17-result.md
[activity]: https://github.com/okikio/utils/blob/32ecdf41cf9d29ea2cd0ffe2605f9199d4afa0a7/docs/activity.md
[workflow]: https://github.com/okikio/utils/blob/32ecdf41cf9d29ea2cd0ffe2605f9199d4afa0a7/docs/workflows/README.md
[scheduler]: https://github.com/okikio/utils/blob/32ecdf41cf9d29ea2cd0ffe2605f9199d4afa0a7/docs/capacity.md
[scheduler-2]: https://github.com/okikio/utils/blob/32ecdf41cf9d29ea2cd0ffe2605f9199d4afa0a7/docs/concurrency.md
[scheduler-3]: https://github.com/okikio/utils/blob/32ecdf41cf9d29ea2cd0ffe2605f9199d4afa0a7/docs/queue.md
[pool]: https://github.com/okikio/utils/blob/32ecdf41cf9d29ea2cd0ffe2605f9199d4afa0a7/docs/pool.md
[worker]: https://github.com/okikio/utils/blob/32ecdf41cf9d29ea2cd0ffe2605f9199d4afa0a7/docs/process.md
[worker-2]: https://github.com/okikio/utils/blob/32ecdf41cf9d29ea2cd0ffe2605f9199d4afa0a7/docs/worker.md
[storage]: https://github.com/okikio/utils/blob/32ecdf41cf9d29ea2cd0ffe2605f9199d4afa0a7/docs/postgres/01-workflow.md
[storage-2]: https://github.com/okikio/utils/blob/32ecdf41cf9d29ea2cd0ffe2605f9199d4afa0a7/docs/postgres/02-outbox.md
[capability]: https://github.com/okikio/utils/blob/32ecdf41cf9d29ea2cd0ffe2605f9199d4afa0a7/docs/resource.md
[capability-2]: https://github.com/okikio/utils/blob/32ecdf41cf9d29ea2cd0ffe2605f9199d4afa0a7/docs/effect/01-guide.md
[capability-3]: https://github.com/okikio/utils/blob/32ecdf41cf9d29ea2cd0ffe2605f9199d4afa0a7/docs/resilience.md
[server]: https://github.com/okikio/utils/blob/32ecdf41cf9d29ea2cd0ffe2605f9199d4afa0a7/docs/server/01-guide.md
[http]: https://github.com/okikio/utils/blob/32ecdf41cf9d29ea2cd0ffe2605f9199d4afa0a7/docs/http/01-guide.md
[hono]: https://github.com/okikio/utils/blob/32ecdf41cf9d29ea2cd0ffe2605f9199d4afa0a7/docs/packages/11-hono.md
[query]: https://github.com/okikio/utils/blob/32ecdf41cf9d29ea2cd0ffe2605f9199d4afa0a7/docs/query.md
[authz]: https://github.com/okikio/utils/blob/32ecdf41cf9d29ea2cd0ffe2605f9199d4afa0a7/docs/authz/01-guide.md
[schema]: https://github.com/okikio/utils/blob/32ecdf41cf9d29ea2cd0ffe2605f9199d4afa0a7/docs/schema/01-schema.md
[env]: https://github.com/okikio/utils/blob/32ecdf41cf9d29ea2cd0ffe2605f9199d4afa0a7/docs/env.md
[format]: https://github.com/okikio/utils/blob/32ecdf41cf9d29ea2cd0ffe2605f9199d4afa0a7/docs/csv.md
[format-2]: https://github.com/okikio/utils/blob/32ecdf41cf9d29ea2cd0ffe2605f9199d4afa0a7/docs/packages/21-sitemap.md
[streams]: https://github.com/okikio/utils/blob/32ecdf41cf9d29ea2cd0ffe2605f9199d4afa0a7/docs/streams.md
[hash]: https://github.com/okikio/utils/blob/32ecdf41cf9d29ea2cd0ffe2605f9199d4afa0a7/docs/packages/10-hash.md
[collection]: https://github.com/okikio/utils/blob/32ecdf41cf9d29ea2cd0ffe2605f9199d4afa0a7/docs/packages/01-catalog.md
[collection-2]: https://github.com/okikio/utils/blob/32ecdf41cf9d29ea2cd0ffe2605f9199d4afa0a7/docs/packages/15-record.md
[input]: https://github.com/okikio/utils/blob/32ecdf41cf9d29ea2cd0ffe2605f9199d4afa0a7/docs/input/01-collection.md
[runtime]: https://github.com/okikio/utils/blob/32ecdf41cf9d29ea2cd0ffe2605f9199d4afa0a7/docs/packages/04-deno.md
[telemetry]: https://github.com/okikio/utils/blob/32ecdf41cf9d29ea2cd0ffe2605f9199d4afa0a7/docs/telemetry/01-guide.md
[utils]: https://github.com/okikio/utils/blob/32ecdf41cf9d29ea2cd0ffe2605f9199d4afa0a7/docs/packages/22-utils.md
