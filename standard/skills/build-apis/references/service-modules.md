# Definitions, bindings, compilation, and Fetch services

## The programming model

A service can begin as `(Request) => Response | Promise<Response>`. Add declared
contracts when clients, hosts, gateways, and documentation need the same API
facts. Use the smallest level that solves the use case:

A plain Fetch route can apply HTTP middleware and return a `Response`.
A composed service has a longer lifecycle:

1. Bind endpoint descriptions to the exact handlers and resources.
2. Compile the service implementation and create its Fetch runtime.
3. Start the host listener and accept requests.
4. Await response-body completion before releasing request-owned resources.
5. Dispose resources owned by the host during shutdown.

Definitions describe accepted inputs and results. Bindings supply behavior.
Compilation links the imported graph and rejects missing/conflicting contracts.
The compiled service contains a handler-free route plan and prepared operation
information reused by Fetch execution and projections; it is partial evaluation
of stable structure, not code generation or permission to skip declared checks.
Runtime creation owns live request/resource lifetimes. The deployment host owns
the listener. These are different operations even when one file composes them.

## Select the actual API

The public [okikio/utils source](https://github.com/okikio/utils/blob/41d097db844e438722d0ae96ca587deddd3ce5dc/packages/server/package.json) declares
`@okikio/server` and `@okikio/http` source packages. Use `use-utils` to verify
registry availability and the consumer's actual resolution before adopting
an import. Source version `1.0.0` is not proof of a published release.
`@okikio/utils/<package>` forwards focused entries; `/all` loads the broad graph.
Package ownership does not prescribe an application's folder tree.

Inspect the current export map, implementation and tests.
`service.compile(implementation)` links executable bindings;
`service.compileDefinition(definition)` prepares the definition graph without
runtime handlers. Both are public. `server/client` and `server/gateway/openapi`
are declared subpaths; `http/client` is absent. A source file alone does not
create a package export.

## One complete current service

This composition follows the inspected current workspace public entrypoints. Use the
consumer's resolved imports; these names do not assert registry availability.
The two explicit polyfill imports belong at the host when Temporal/disposal
globals are absent, never in import-safe endpoint definitions.

```ts
import '@okikio/duration/polyfill';
import '@okikio/dispose/polyfill';
import * as endpoint from '@okikio/server/endpoint';
import * as service from '@okikio/server/service';
import * as response from '@okikio/http/response';
import * as schema from '@okikio/schema';

/** Body returned only after the supplied name passes request validation. */
const GreetingSchema = schema.object({
  /** Human-readable greeting for the validated name. */
  message: schema.string(),
});
/** Query accepted by the greeting endpoint. */
const QuerySchema = schema.object({
  /** Nonempty display name; it is not an authenticated identity. */
  name: schema.string({ minLength: 1 }),
});
/** Shared response identity used by both the definition and its handler. */
const Greeting = response.ok(GreetingSchema, {
  id: 'greeting.ok', description: 'A greeting for the supplied name.',
});
/** Import-safe route description; constructing it starts no listener. */
const Greet = endpoint.get({ id: 'greeting.get', path: '/greeting', query: QuerySchema, responses: [Greeting] });
/** Service prefix and endpoint identities shared by compilation and clients. */
const Api = service.define({ id: 'greeting-api', path: '/api', endpoints: [Greet] });
/** Binds behavior to the exact endpoint and response objects declared above. */
const implementation = service.implement(Api, {
  endpoints: [endpoint.handler(Greet, ({ input }) =>
    response.create(Greeting, { message: `Hello, ${input.query.name}!` }))],
});
await using runtime = service.create(service.compile(implementation), { host: {} });
const reply = await runtime.fetch(new Request('https://service.invalid/api/greeting?name=Sam'));
console.log(reply.status, await reply.text()); // 200 {"message":"Hello, Sam!"}
```

The request runs in process; it starts no network listener. The response body is
consumed, and runtime disposal is awaited. Validation produces typed
`input.query`; Hono's `c.req.valid()` is not part of this handler contract.

## Exact identity and static contracts

Bind handlers, middleware, resources, requirements, and result definitions to
the exact imported objects. An equal diagnostic ID does not recreate identity.
Do not rebuild a definition inside each handler or compare only strings.

Endpoint method helpers handle a single method. Use `endpoint.operation.*`
and `endpoint.define()` for multiple methods sharing a path. Groups and
selections compose path and policy data without starting work. Compiler checks
must cover exhaustive handler bindings, route conflicts, resource reachability,
and middleware preconditions before traffic arrives.

Input locations are lower-case `param`, `query`, `header`, `cookie`, `json`,
`form`, and `raw`. `raw` is mutually exclusive with parsed body contracts.
Use Standard Schema for validator-neutral runtime acceptance and transformations.
Use Standard JSON Schema or the verified projector for the wire description;
request input and response output projections can differ.

Declare allowed response/problem values. Ordinary handlers return those values;
an operation must opt into `rawResponse: true` to return a native Response.
Raw SSE/proxy/provider responses still need cancellation and body completion.

## Live ownership and middleware

For an input-rejection review, follow the declared operation into the selected
runtime, not a neighboring framework example. Current service parsing failure
uses `ServerProblems.InvalidRequest` (400); unsupported media is a distinct
problem. Authentication runs before ordinary input parsing/validation, within
the declared middleware lanes. Compilation neither performs that authentication
nor licenses skipping it. Read [runtime](runtime.md) for request ordering and
verify the current implementation/tests before claiming observed HTTP behavior.

Runtime-owned resource collections acquire declared implementations lazily and
share admitted acquisition. A borrowed host/client is not disposed by its
consumer. Request admission and resource use must apply the current actor's
policy, not reuse the first actor's authorization with a cached client.

Middleware declares required/provided request values and executes in the
verified lane: `wholeRequest`, `beforeValidation`, `afterValidation`, or
`aroundOperation`. Inspect exact ordering and handler signatures. Static
availability does not authenticate an actor or implement a permission check;
the live host supplies that behavior. Keep generic execution context lifetime
separate from endpoint `input`, `host`, and `resources`.

`@okikio/capability/effect` declares required side-effect announcements;
they are not the Effect TypeScript runtime. An observer records lifecycle
metadata. A required effect needs an accepting emitter. Neither log delivery
nor sequential calls create a transactional outbox.

## Files follow ownership, not a compulsory tree

Keep API descriptions import-safe, implementations beside the behavior they
bind, and live composition at an executable root. A substantial service may
separate domain contracts, endpoint definitions/handlers, storage adapters, and
real workflows. A small route does not need empty `runtime/activities/workflows`
folders or a universal registry just to resemble an example.

A project chooses its tree once. When several services each have their own, a
reader has to learn every one of them. Write the tree down, and let every
service follow it, gateways and workers included. When a project has no tree of
its own, use this one and leave out the folders that would be empty:

```text
services/<service>/
  mod.ts                       what other packages may import
  definition.ts                the endpoint families of this service
  handlers.ts                  the implementation of each family
  endpoints/<family>/
    definition.ts              the list of endpoints, and nothing else
    handler.ts                 binds that list to its code
    contracts.ts               schemas that several endpoints share
    <name>.definition.ts       one endpoint: input, answers, problems
    <name>.handler.ts          its code
  resources/
    mod.ts                     what endpoints may use, and who opens and closes it
    <capability>/              code that several handlers share
  jobs/<name>.definition.ts    work that continues after the answer
  jobs/<name>.handler.ts
  hosts/<name>.ts              a file that starts a program
  tests/
```

A query, a rule or a constant does not live between the endpoint files, because
a reader who opens a family must see only what a client can ask for. Name what
handlers borrow `Resources`, and keep `host` for the program that runs them. One
word for both hides who owns the lifetime. Protect the tree with an architecture
test. A document alone does not stop the next file from landing elsewhere.

Gateways import the same service definitions and derive method/path forwarding
ownership. They do not start services or replace origin-side validation and
authorization. Read the gateway reference when a network hop is involved.

## Verification and failure signatures

- Import definitions without environment reads, listeners, or provider clients.
- Reject a missing handler, duplicate route, and same-ID/different-object binding.
- Send valid and malformed requests through the compiled Fetch runtime. Verify
  the declared rejection status; do not assume the old Hono 422 default.
- Reject an undeclared/invalid handler result and compare generated OpenAPI with
  the reachable service graph and wire transformations.
- Verify current actor policy on repeated resource borrowing, shared acquisition,
  failure cleanup, cancellation, and stream-body retirement where affected.
- Exercise the actual host for networking/readiness/shutdown claims. In-process
  Fetch tests prove service behavior but do not prove the listener adapter.

## Sources and freshness

Read on 2026-11-26. The links, the package entries and the examples were checked again
on 2026-12-25 at `41d097db844e438722d0ae96ca587deddd3ce5dc`:
[service exports](https://github.com/okikio/utils/blob/41d097db844e438722d0ae96ca587deddd3ce5dc/packages/server/service/mod.ts),
[compilation](https://github.com/okikio/utils/blob/41d097db844e438722d0ae96ca587deddd3ce5dc/packages/server/service/compile.ts),
[HTTP responses](https://github.com/okikio/utils/blob/41d097db844e438722d0ae96ca587deddd3ce5dc/packages/http/response/mod.ts), and
[resources](https://github.com/okikio/utils/blob/41d097db844e438722d0ae96ca587deddd3ce5dc/packages/capability/resource/mod.ts).
The example targets those public source entries. It does not assert a published
package, listener or deployment. Recheck the consumer and run its request,
rejection and cleanup paths before claiming the integration works.
