# SPARQL construction and explicit execution

Read [package evidence](packages.md) before choosing a source or release, and
[RDF composition](rdf.md) when terms, query engines or persistent stores also
change. The examples below target the inspected source revision, not an assumed
registry release.

## Contents

- Status and layers
- Values and expressions
- Graph patterns
- Query construction
- Updates
- Executor interface
- Safe public query mapping
- Federation and engine differences
- Failure signatures
- Verification
- Sources and freshness

## Status and layers

On 2026-12-08, source revision
[`76cfd1c37088c948daaa5651a879d42b9c2daf04`](https://github.com/okikio/sparql-client/tree/76cfd1c37088c948daaa5651a879d42b9c2daf04)
(repository tag `v0.2.1`) declares `@okikio/sparql` 0.2.0. Repository and package
versions differ because the repository contains several packages. The source
manifest and tag do not prove registry publication.
The earlier 0.0.2 reference used a different executor shape. Inspect the
consumer's actual artifact before migrating between them.

The public documentation describes three layers:

1. values/terms and expressions;
2. composable graph patterns;
3. complete query/update builders, with execution through a separate client.

The inspected manifest exports the root, `/http`, `/syntax` and `/graph-store`. Use the root for
query construction and `/http` for endpoint transport:

```ts
import { raw, select, triple, v } from "@okikio/sparql";
import * as http from "@okikio/sparql/http";
import * as rdf from "@okikio/rdf";
```

This revision does not export `/executor`, `executeSparql` or `transformResults`.
Consumer code importing an old path is migration evidence, not proof of a current
public export. Keep the source checkout's workspace resolver or verify a published
artifact before running these imports.

## Values and expressions

Use `v("name")` for variables and fluent value expressions. Confirmed fluent/standalone capabilities include:

- comparisons: `eq`, `neq`, `gt`, `gte`, `lt`, `lte`;
- boolean composition: `and`, `or`;
- arithmetic: `add`, `sub`, `mul`, `div`;
- math: `abs`, `round`, `ceil`, `floor`;
- strings: `concat`, `strlen`, `ucase`, `lcase`, `contains`, `startsWith`, `endsWith`, `regex`, and standalone `substr`;
- conditionals: `ifElse`, `coalesce`;
- checks: `isNull`, `isNotNull`, `isIri`, `isBlank`, `isLiteral`, `bound`;
- aliasing: `.as("name")`;
- aggregates demonstrated through `count()` and `avg(...)`.

The source also exports `mod`, but it serializes `%`. That operator is absent
from the [SPARQL 1.2 draft's multiplication grammar](https://www.w3.org/TR/2026/WD-sparql12-query-20261201/#rMultiplicativeExpression).
Do not treat it as portable SPARQL. Use an engine-supported, tested expression
when the application requires remainder semantics.

```ts
const finalPrice = ifElse(
  v("inStock").eq(true),
  v("basePrice").mul(0.9).round(),
  v("basePrice").add(10),
).as("finalPrice");
```

Core conversion escapes string literals and formats numbers/dates according to the package. Verify exact RDF datatype/language behavior for application values; JavaScript string conversion does not prove the desired RDF term.

Treat `raw(...)` as trusted SPARQL text. Building `IN`, `NOT IN`, range or cursor predicates by concatenating term `.value` strings can bypass escaping and datatype serialization. Use verified term/expression helpers and allowlisted fields. Never put untrusted values into raw query text.

## Graph patterns

The following fragments illustrate pattern construction. A complete query must
also declare the prefixes it uses. Use RDF variables in triple-object positions;
the fluent `v()` expression object is for expression composition and does not
satisfy this revision's node-property type.

```ts
triple("?person", "foaf:name", "?name");
```

```ts
node("product", "schema:Product", {
  "schema:name": rdf.variable("name"),
  "schema:publisher": node("publisher", "schema:Organization", {
    "schema:name": rdf.variable("publisherName"),
  }),
});
```

```ts
match(
  node("person", "foaf:Person", { "foaf:name": rdf.variable("name") }),
  rel("person", "foaf:knows", "friend"),
  node("friend", "foaf:Person", { "foaf:name": rdf.variable("friendName") }),
);
```

The `cypher` template tag provides visual ASCII-like path syntax that compiles to SPARQL triples. Use it only with verified pattern objects and static relation syntax; it is not a Cypher database query and must not accept arbitrary user interpolation.

Property-path helpers demonstrated by primary docs:

- `zeroOrMore(predicate)`;
- `sequence(...predicates)`;
- `alternative(...predicates)`.

Also confirmed: named graph `graph(...)`, federated `service(...)`, and nested `subquery(...)` patterns.

## Query construction

Build a bounded query with an explicit prefix declaration. `build()` returns a
query document; its `value` contains the serialized SPARQL text.

```ts
const adults = select(["?name", "?age"])
  .prefix("foaf", "http://xmlns.com/foaf/0.1/")
  .where(triple("?person", "foaf:name", "?name"))
  .where(triple("?person", "foaf:age", "?age"))
  .filter(v("age").gte(18))
  .orderBy("?name")
  .limit(100);

const text = adults.build().value;
console.log(text);
```

Confirmed fluent clauses/examples include:

- repeated `.where(...)`;
- `.filter(...)`;
- `.bind(expression.as(...))`;
- `.groupBy(...)` and `.having(...)`;
- `.orderBy(variable, direction?)`;
- `.limit(...)` and consumer evidence for `.offset(...)`;
- `.fromNamed(...)`;
- subqueries, named graphs, and services;
- `.build()` and result-specific methods on a selected `Queryable` client.

A broad README support claim is not a conformance result. Inspect exact factory
names and tests for ASK, CONSTRUCT, DESCRIBE, dataset clauses or update forms
before using them. A builder's types do not prove the target engine accepts its
serialized output.

## Updates

Bind the calculated value in `WHERE`, then use that variable in the insert
template. An arithmetic expression directly in a triple's object position does
not make a valid SPARQL update. This example only constructs the update.

```ts
import * as rdf from "@okikio/rdf";
import { bind, filter, modify, triple, v } from "@okikio/sparql";

const age = rdf.namedNode("http://xmlns.com/foaf/0.1/age");
const increment = modify()
  .delete(triple("?person", age, "?oldAge"))
  .insert(triple("?person", age, "?newAge"))
  .where(triple("?person", age, "?oldAge"))
  .where(filter(v("oldAge").gte(0)))
  .where(bind(v("oldAge").add(1), "newAge"))
  .done()
  .build();
console.log(increment.value);
```

Updates require separate authorization, endpoint capability, graph ownership, idempotency, timeout, audit, and partial-failure semantics. A builder prevents some syntax defects; it does not make arbitrary graph mutation safe.

## Executor interface

The current source exposes `Queryable` with `queryBindings`, `queryQuads`,
`queryBoolean` and `update`. `BindingType` preserves RDF terms in a read-only
map; `mapBindings()` projects those rows into application values. The HTTP
entry exports `create()` and `QueryError`.

Use the client only with an approved endpoint and an explicit response budget.
The application supplies `endpoint` and `signal`; constructing the client makes
no request. Calling a query method does.

```ts
/** Approved endpoint selected by the application's configuration. */
declare const endpoint: URL;
/** Request lifetime borrowed from the caller; this example does not abort it. */
declare const signal: AbortSignal;

const client = http.create({
  /** This URL is application configuration, never a caller-provided target. */
  endpoint,
  /** Maximum buffered JSON response size in bytes for this application. */
  maxResponseBytes: 1_048_576,
});
const bindings = await client.queryBindings(adults, { signal });
for await (const row of bindings) console.log(row.get("name"));
```

The application validates a domain query specification and maps its fields to
approved predicates and operators. The builder serializes that specification.
The client owns endpoint transport, credentials, deadlines and response parsing.
The final mapping converts RDF bindings into the domain result without losing
datatype, language or graph identity.

Map errors by stable kind/status. Define separate policy for a timeout, rejected upstream credentials and rate limiting; the HTTP response depends on which system owns the failure. Do not expose the full query when it can contain sensitive literals; keep a redacted, length-bounded preview.

This source's query builder has no `.execute()` method. Select the result mode
explicitly through the client. Its bindings response is parsed under a byte
budget before iteration; an `AsyncIterable` return does not prove incremental
network parsing. Verify cancellation, timeouts and response-body cleanup for the
exact result mode used by the application.

## Safe public query mapping

For API filters/sorts:

1. validate transport input with Zod/Standard Schema;
2. map public fields to approved variables/predicates;
3. apply server-owned tenant/graph/base patterns first;
4. map operators to builder expressions;
5. serialize values through package term/value APIs;
6. add a stable sort tie-breaker;
7. encode a cursor bound to sort/filter context;
8. bound limit, timeout, result bytes, and graph complexity;
9. keep updates unavailable unless explicitly authorized.

Never accept a predicate, service endpoint, graph IRI, variable name, raw filter, or update fragment directly from an untrusted request.

Preserve the cursor value's RDF datatype and precision. For example, a timestamp cannot be reduced to `xsd:date` without changing comparisons. Use verified typed-literal helpers; otherwise isolate the serializer and test escaping, timezones and comparison behavior against the target engine.

## Federation and engine differences

`service(endpoint, pattern)` emits federated SPARQL, but the target engine controls support, timeouts, credentials, result limits, and SSRF risk. Never let a browser/user choose arbitrary service endpoints.

QLever, Blazegraph, Virtuoso, Fuseki, and other engines differ in extensions, update support, inference, full-text search, optimizer behavior, and protocol details. Inspect the deployed engine, dataset, and endpoint. A repository README naming Blazegraph does not prove a current QLever deployment behaves the same.

Define namespace/prefix ownership and collision behavior. Preserve RDF term identity, datatype, language tags, blank-node scope, and graph provenance through result mapping.

## Failure signatures

| Signature | Likely defect | Correction |
|---|---|---|
| filters allow injected syntax | `raw` concatenates untrusted value/field | native term builder plus allowlist |
| cursor repeats/skips | order lacks deterministic tie-breaker | compound order/filter and context-bound cursor |
| query works on one engine only | extension/inference assumed standard | engine compatibility fixture |
| result loses datatype/language | binding flattened to string | typed binding/domain transform |
| authorization filter missing | base patterns applied after/optionally | server-owned mandatory scope |
| timeout leaves request alive | AbortSignal not propagated | executor cancellation test |
| logs expose secrets/query literals | raw query logged | redacted bounded preview |
| update modifies wrong graph | graph/endpoint authority unclear | explicit graph and permission contract |
| service clause reaches internal URL | user-controlled federation | endpoint allowlist/disable federation |

## Verification

- assert exact `.build()` output for triples, nodes, paths, filters, binds, groups, subqueries, graph/service, and updates;
- test string escaping, Unicode, IRIs, dates, datatypes, language tags, blank nodes, and malicious values;
- test every approved filter/operator without `raw` interpolation;
- execute against the actual QLever/Blazegraph/etc. versions;
- test empty/optional/missing bindings and transform behavior;
- test timeout, abort, 401/403, 429, 5xx, malformed media, and huge result;
- test cursor stability under concurrent changes;
- test tenant/graph isolation and federation endpoint allowlists;
- test update authorization, idempotency, and audit;
- pin the selected source or artifact and rerun export and SPARQL fixtures before upgrade.

## Sources and freshness

Checked on 2026-12-08 at the source revision above:
[manifest](https://github.com/okikio/sparql-client/blob/76cfd1c37088c948daaa5651a879d42b9c2daf04/packages/sparql/deno.json),
[root exports](https://github.com/okikio/sparql-client/blob/76cfd1c37088c948daaa5651a879d42b9c2daf04/packages/sparql/mod.ts),
[query contract](https://github.com/okikio/sparql-client/blob/76cfd1c37088c948daaa5651a879d42b9c2daf04/packages/sparql/client.ts),
[HTTP client](https://github.com/okikio/sparql-client/blob/76cfd1c37088c948daaa5651a879d42b9c2daf04/packages/sparql/http/mod.ts),
and [update construction](https://github.com/okikio/sparql-client/blob/76cfd1c37088c948daaa5651a879d42b9c2daf04/packages/sparql/update.ts).
The earlier [JSR 0.0.2 reference](https://jsr.io/@okikio/sparql/0.0.2) is a
different API line. This review does not establish publication of source 0.2.0
or compatibility with a live engine. The documented builder fragments were
type-checked and executed against this exact checkout. That probe covers query
construction, including the explicit prefix and bound update value; it does not
exercise endpoint requests or establish SPARQL engine conformance. Verify the actual registry artifact and
endpoint before making those claims.
