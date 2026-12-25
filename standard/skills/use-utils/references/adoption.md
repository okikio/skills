# Adopt a verified utility contract

First use [project selection](projects.md) to establish the utility source.
The concrete APIs and publication observations on this page describe
`okikio/utils`. For Kaiju work, apply the verification procedure to the actual
Kaiju artifacts and use their own API evidence.

## Separate source from publication

On 2026-12-25 npm had a release for each of the 27 packages and for `utils`, from
2026-12-18 and 2026-12-22. JSR had nine of them: `collection`, `dispose`, `duration`,
`env`, `format`, `result`, `schema`, `sql` and `streams`. The versions are in the
[package map](packages.md).

The first release of each name is `0.0.0`, without code. npm chooses it when no
newer version accepts the Node that runs, because each real release declares
`engines.node: ">=26"`. An empty package in `node_modules` therefore means an old
Node and not a missing release.

Verify registry metadata directly, for example
[`@okikio/server`](https://registry.npmjs.org/@okikio/server). Do not inherit a
private registry scope, token requirement or install command from another
organization's package. Use the consumer's existing dependency configuration.

## Resolve the consumer

1. Read its manifests, import map, lockfile and registry configuration.
2. Record the exact registry version, vendored source or immutable commit that
   resolves the requested import. Match its license and public export map.
3. Inspect the operation's source/types and relevant tests at that resolution.
   A branch name, README example or sibling package does not establish an API.
4. If a verified release exists, add it under the consumer's version policy and
   refresh the lockfile. If only source is available, use an explicitly agreed
   source/build arrangement and test the generated artifact. Do not invent a
   registry version to make the example install.
5. Inspect the generated package engine requirements and dependency conditions,
   not only the source manifest. Preserve the consumer's declared runtime.
6. Run an import/type fixture plus the changed behavior and cleanup paths.
   Test each host whose support the change claims.

For a source checkout, follow its [repository setup and examples](https://github.com/okikio/utils/blob/41d097db844e438722d0ae96ca587deddd3ce5dc/README.md)
and [package checks](https://github.com/okikio/utils/blob/41d097db844e438722d0ae96ca587deddd3ce5dc/AGENTS.md). Its package manifests own exports;
Deno manifests and generated npm artifacts must preserve those decisions.
A publication dry run is not a release.

A consumer on Node 24 must solve this difference before it adopts a package. Do not
change its runtime without a decision, and do not edit the engine field.

## Start with explicit configuration

This example checks the text of a port without reading the environment of the
process. It ran with `@okikio/env` 0.1.4.

```ts
import * as env from '@okikio/env';
import * as schema from '@okikio/schema';

/** Listener configuration parsed from an explicit source, with no ambient reads. */
const ConfigSchema = env.define({
  /** TCP port from 1 through 65535; required because this example has no default. */
  PORT: env.variable(
    schema.coerce.number({ integer: true, minimum: 1, maximum: 65535 }),
    { description: 'Port used by the listener.' },
  ),
});
const config = ConfigSchema.parseSync(env.record({ PORT: '8787' }));
console.log(config.PORT); // 8787
```

The [environment root](https://github.com/okikio/utils/blob/41d097db844e438722d0ae96ca587deddd3ce5dc/packages/env/mod.ts) is validator-neutral and inert
on import. `/zod` and `/valibot` are optional adapters; `/resolve` owns explicit
source resolution. Mark sensitive fields with `secret()` and keep raw values
out of diagnostics. Validate configuration at the executable composition root.

Use `env.define()`, not the retired `env.environment()` alias. `env.manifest()`
projects configuration metadata; it is distinct from the retired
`resource.manifest()` alias, whose replacement is `resource.document()`.
The [consolidation guide](https://github.com/okikio/utils/blob/41d097db844e438722d0ae96ca587deddd3ce5dc/docs/maintenance/04-consolidation.md) records these changes.

[Schema](https://github.com/okikio/utils/blob/41d097db844e438722d0ae96ca587deddd3ce5dc/packages/schema/mod.ts) provides native builders and Standard
Schema validation. Object schemas reject unknown keys by default. A selected
project validator can remain the owner; do not impose another validator just
because a utility accepts the same standard. Use `/codec` for explicit two-way
wire conversions and verify input and output projections separately.

## Replace a local utility by capability

List its exports and every consumer. Map each operation to an actual public
entry, compare errors, data shapes, ownership and runtime behavior, then migrate
one coherent capability. Update imports, exports, tests, benchmarks, fixture
paths, task discovery, docs, config and persisted representations before
removing the previous implementation. Resolve other package owners through
their declared public exports, as described in [project selection](projects.md).

Do not rename application aliases or an organization's scope by pattern. A historical
database/auth/SQL package may have no current counterpart. `query/postgres`
compiles SQL; it is not a general database or Drizzle executor. `authz` declares
and checks access; it is not a Better Auth factory.

Keep domain policies in their application. If a verified package cannot meet a
required contract, record the missing behavior and its test. Keep a narrow local
implementation or propose an upstream change; adopting the suite is optional.

## Sources and freshness

Read on 2026-11-26. The links, the package entries and the examples were checked again
on 2026-12-25 at `41d097db844e438722d0ae96ca587deddd3ce5dc`:
[manifests](https://github.com/okikio/utils/blob/41d097db844e438722d0ae96ca587deddd3ce5dc/docs/01-packages.md), [environment](https://github.com/okikio/utils/blob/41d097db844e438722d0ae96ca587deddd3ce5dc/packages/env/mod.ts),
[schema](https://github.com/okikio/utils/blob/41d097db844e438722d0ae96ca587deddd3ce5dc/packages/schema/mod.ts), [codecs](https://github.com/okikio/utils/blob/41d097db844e438722d0ae96ca587deddd3ce5dc/packages/schema/codec/mod.ts),
[release procedure](https://github.com/okikio/utils/blob/41d097db844e438722d0ae96ca587deddd3ce5dc/docs/maintenance/03-releases.md), and the registry
metadata described above. Recheck source and artifact when the consumer changes.
