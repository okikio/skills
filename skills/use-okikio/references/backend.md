# Current Okikio utility workspace contracts

## One forward source, verified at the consumer

The `okikio/utils` repository is the forward source of utility contracts. Its
`packages/*` workspace contains generic mechanisms, not product-specific code.
Core utilities and archived applications are context for an explicitly scoped
migration or historical repair. Do not load their APIs as competing defaults.

| Consumer need | Public source | Contract |
| --- | --- | --- |
| Focused dependency | `packages/<name>/{deno.jsonc,package.json}` and public module | `@okikio/<name>` owns the implementation |
| One application installation | `packages/utils/` | `@okikio/utils/<name>` forwards the focused entry |
| Suite inventory | `@okikio/utils` root | Lightweight package-name data, not a barrel of operations |
| Deliberately broad composition | `@okikio/utils/all` | Eager namespace graph |

The inspected packages are experimental `0.0.0`. Local manifests do not prove
registry publication. Match the consumer's actual revision, runtime, and public
entrypoint; a current default does not silently migrate an existing consumer.

Read the root README for a complete first operation, `docs/packaging.md` for
public entry/side-effect contracts, and the focused package README and tests
for the decision at hand. Generated API docs help discovery; confirm exports
and implementation before adapting a signature.

## Load the programming model

```text
import-safe definition -> exact implementation binding -> compilation
  -> live owner -> ordinary request/operation -> terminal result + cleanup
```

This graph describes declared services, not a mandatory path for every utility.
`csv.parse()` can return an ordinary document; a bounded mapper can return an
async iterable; a Task handle controls work whose `done` carries the result.
Choose by the value and lifetime needed, without loading unrelated machinery.
This is a set of selectable capabilities, not one universal runtime object.
A plain Fetch route can remain plain. Declared services add prepared checks.
Compilation does not transpile code, open resources, bind a port, or prove
that a deployed endpoint is reachable.

## HTTP and server ownership

| Concept | Current focused owner | Role |
| --- | --- | --- |
| Input parsing, cookies, headers, success representations, RFC 9457 problems | `http/{request,cookie,response,problem}` | Protocol values and body completion |
| Method/path/input/result definitions | `server/endpoint` | Import-safe API facts |
| Context producers/consumers and lanes | `server/middleware` | Declared ordering and live callbacks |
| Exact binding, graph checks, resource/request lifetime | `server/service` | `define -> implement -> compile -> create` |
| Routing and optional host middleware | `server/http` | Native Request/Response composition |
| Network forwarding | `server/gateway` | Imported route ownership and explicit forwarding policy |
| Hono host | `hono` | Optional adapter; not the service compiler |

Use lower-case authoring fields (`id`, `path`, `query`, `responses`) and the
actual method helper or operation API. `endpoint.handler()` binds exact imported
definitions. The compiled runtime supplies validated `input`; adding a Hono
validator to that path creates a second validation owner.

Standard Schema controls runtime validation. Standard JSON Schema controls
representations for documentation. Coerced input and output can differ. OpenAPI
must use the selected service's resolved graph and version-supported projector,
not a remembered generator signature.

Responses are declared HTTP representations. Problems are public HTTP failures.
Generic `result`, expected `failure`, unexpected diagnostic `fault`, and an HTTP
problem have different roles. Do not rename or merge these concepts because
their payloads look similar.

## Reuse the environment owner

Inspect a consumer's existing `utils/env/` or forwarding module before adding
runtime access. Current `@okikio/env` supplies record/merge sources and lazy
`env.get(key)` reads; its Zod entry integrates typed configuration. Importing
the source reads no environment value. The inspected `packages/env/source.ts`
uses guarded `globalThis` Deno/process lookup, not a static Node module import;
no matching host yields an empty source. Pass browser/edge bindings explicitly,
parse once at composition, and inject typed values into shared code. Permission
errors remain errors; do not hide them as missing configuration. A README that
still names `getBuiltinModule` is not proof that this implementation uses it.

## Verify focused exports and facade parity

Inspect the focused manifest and public module, then the matching facade export.
Do not infer a public subpath from a source file or from another repository.
At inspection, service authoring uses `define -> implement -> compile -> create`;
`compileDefinition` is not a public service export. Server client and gateway
OpenAPI subpaths are not declared. Generate service OpenAPI through the current
service/endpoint public API. Telemetry adapters live under `@okikio/telemetry`,
including `/server`, `/logtape`, and `/otel`; applications configure backends.
HTTP exports `/webhook` and `/webhook/standard`; workflow exports `/dispatch`
and `/history`; schema exports its root and `/types`, not `/zod`.

Facade modules forward the same implementation. Verify export parity and
representative bundles when changing packaging. A `sideEffects: false` flag
alone proves neither import safety nor tree-shaking. Explicit Temporal/disposal
polyfills belong at executable setup; pure ponyfill entries do not install
globals or automatically initialize lifecycle consumers.

## Resource, policy, and consequence model

Context owns/scopes lifetime, cancellation, deadline, clock, and identity. A
resource collection owns created values; callers borrow them. Endpoint handler
arguments separate `ctx`, `input`, `host`, and declared `resources`. Use actual
typed resource resolution rather than an arbitrary dependency bag.

Requirements declare host policy; the host interprets active requirements.
Permission, entitlement, quota, or placement are distinct families. Static
reachability is metadata, not automatic admission to all reachable capabilities.
Shared resource caching must not cache one actor's authorization for others.

`effect` announces a declared side effect to an accepting emitter. It is not
the Effect TypeScript runtime and is not optional telemetry. Acceptance means
the chosen emitter accepted responsibility, not that every consequence finished.
Atomic domain mutation plus effect acceptance needs the application's
transaction/outbox contract. An in-memory emitter cannot prove crash durability.

## Queries are checked data, not execution

Current query authoring starts with `query.define()`, field/operator policy,
sort order, and pagination. A definition's `parse()` checks the request language;
`encode()` returns its supported wire representation. An application adapter
executes the checked data and must reject unsupported semantics. Do not infer
SQL, SPARQL, tenant authorization, cursor consistency, or transactional behavior
from successful query parsing.

## Integration and proof

1. Resolve the current utility workspace/export and the consumer revision; label local/experimental/public status.
2. Read the package's complete common-path example, then its public types.
3. Trace the desired export into implementation, tests, and the real consumer.
4. Compose only the required level; keep definitions inert and hosts explicit.
5. Verify import/type inference and the actual request/operation, including the
   changed rejection, identity, cancellation, and cleanup path.
6. Verify the built/published artifact and runtime only when those are claimed.

Compose `build-apis` for service/gateway behavior, `build-libraries` for reusable
API changes, `build-data` for query execution, and `build-workflows` for durable
execution. This reference owns exact local identity, not all domain policy.

## Sources and freshness

Inspected 2026-10-14: `okikio/utils` root README, workspace manifests,
`docs/{composition,packaging,server,testing}.md`, focused HTTP/server/schema/
query/telemetry/Context/resource/Task/activity/workflow/effect public modules,
and the relevant tests. Exact artifacts and digests live in the source ledger.
No registry release, complete utility suite, or deployed service is certified.

Before changing a contract, compare the current checkout/consumer revision with
the recorded evidence, read changed exports and their implementation/tests, and
refresh only affected claims. Run `deno task sources:verify --local` in this skills
repository to detect registered local drift; matching hashes prove snapshot
identity, not semantic correctness. Keep reference-only hash/date refreshes
separate from changed behavioral rules and evaluate the latter.
