# Folders express capability and ownership

Folder placement, capability structure, generic mechanics, packages, registries and executable composition.

Read the [guide index](../naming-and-folder-structure-guide.md) to select adjacent decisions. The
[shared quality contract](../software-quality.md) owns common engineering obligations.
Use the target project's current instructions and selected tools.

Read the [current naming contract](names.md) before applying these examples.
Use [engineering contracts](../engineering/contracts.md) for schema and field ownership.

## Folder naming

Prefer a single concrete word when the parent path already supplies the missing domain context. Use kebab-case only when a multiword name is genuinely required.

Prefer:

```text
packages/
  browser/
    pool/
    capture/
    lighthouse/
  routes/
    queue/
    classify/
  technology/
    detect/
    evidence/
  db/
    clickhouse/
    postgres/
```

Here, `browser/pool/` is precise because the parent establishes that the pool owns browser processes. `technology/detect/` is clearer and shorter than repeating `technology` in `technology-detection/`.

Use a multiword folder when:

- one word would be ambiguous among siblings
- the concept is an established compound term, such as `service-worker`
- removing a word would misidentify the runtime resource or capability
- the folder is consumed independently and loses the parent path's context
- an existing package export or ecosystem convention uses the compound name

```text
packages/
  browser/
    service-worker/
  analysis/
    thread-pool/
  routes/
    priority-queue/
```

Do not shorten a folder into a vague architectural placeholder.

Avoid:

```text
core/
base/
common/
shared/
misc/
stuff/
```

Also avoid redundant or inflated names:

```text
browser-process-management-system/
shared-common-utilities/
clickhouse-database-adapter-package/
redpanda-message-queue-resource-implementation/
```

The folder hierarchy should carry context without repeating every ancestor in each descendant. Prefer `browser/pool/` over `browser/browser-process-pool/`, but keep `process-pool/` when the folder appears without enough browser context or must be distinguished from another pool.

### Underscore-prefixed files and folders

Use a leading underscore only when the containing tree has automatic discovery semantics and ordinary sibling names are interpreted as commands, routes, plugins, tasks, migrations, or another executable registration.

In that setting, the underscore means:

> This entry supports discovered modules but must not itself be discovered as one.

For example, when every ordinary file under `commands/` becomes a CLI command:

```text
clis/main/src/commands/
  browser/
    archive.ts
    wacz.ts
    _options.ts
    _output.ts
```

When discovery works at the folder level, prefix the supporting folder instead:

```text
app/routes/
  imports/
    index.ts
    $importId.ts
    _components/
    _schemas/
```

Use the narrowest semantic name after the underscore:

```text
_options.ts
_output.ts
_schema.ts
_components/
_format/
```

Avoid generic underscore names unless the folder is genuinely narrow and local:

```text
_shared/
_helpers/
_utils/
_private/
_internal/
```

An underscore prefix does **not**:

- create JavaScript or TypeScript privacy
- prevent direct imports
- replace package export controls
- make an unstable API safe to expose
- justify keeping reusable implementation inside a CLI or route tree

Before using an underscore prefix, verify:

- the loader or framework actually ignores underscore-prefixed entries
- tests cover discovery so support modules cannot become commands or routes accidentally
- the prefixed module is local support code rather than a reusable capability
- reusable logic has been moved into `packages/` or `utils/`
- the entry is not exported through a public package entry point
- one underscore is sufficient; use double-underscore names only when a tool requires them

Do not add underscore prefixes in ordinary module trees merely to signal “private.” In non-discovered code, use focused package entry points, explicit exports, and normal concrete names to define the public API.

## Organize by capability and domain

Prefer folders that group code by the capability delivered to callers.

```text
packages/browser/capture/
  src/
    capture-domain.ts
    capture-page.ts
    capture-route.ts
    index.ts
    schemas.ts
    types.ts
```

Avoid organizing the entire repository by technical artifact type:

```text
src/
  classes/
  functions/
  interfaces/
  schemas/
  types/
```

Technical groupings such as `schemas.ts` or `types.ts` remain useful inside a focused domain folder. They should not replace domain-oriented architecture.

## Root architecture

The following example application layout illustrates a library-first dependency direction:

```text
clis/
  ↓
packages/
  ↓
utils/
```

`registry/` should remain declarative and depend only on the foundational contracts required to define registrations. It should not become an executable orchestration layer.

The essential responsibilities are:

| Root | Responsibility |
| --- | --- |
| `utils/` | Generic, reusable, platform-level primitives |
| `packages/` | Concrete capabilities, integrations, and product domain implementations |
| `registry/` | Declarative definitions and registrations consumed by interpreters or packages |
| `clis/` | Argument parsing, dependency selection, executable composition, terminal output, signals, and exit codes |

Dependencies should point toward more foundational layers. Generic code must not import concrete integrations or CLI modules.

## `utils/`

In this application layout, `utils/` contains reusable primitives that do not know about the product or its domain. The utility repository packages these same ownership roles under `packages/*`.

Appropriate examples:

```text
utils/
  async/
  codecs/
  env/
  headers/
  http/
  iterators/
  lifecycle/
  problem/
  query/
  resource/
  schema/
  streams/
  workflow/
```

A utility may define contracts and composition primitives that concrete packages implement.

```text
utils/resource/
  define.ts
  scope.ts
  types.ts
```

Do not place concrete integrations in `utils/`:

```text
utils/browser-process-pool/
utils/clickhouse/
utils/clerk/
utils/redpanda/
utils/wacz/
```

Those belong in `packages/`.

### Utility naming test

A generic mechanism can be described accurately without the current product or a specific business domain. In the illustrated application layout it belongs in `utils/`; in the utility workspace it is a focused package under `packages/*`.

If removing the domain name makes the API vague or misleading, preserve that domain in the capability's name and contract. Its directory follows the target repository's model.

## `packages/`

In the illustrated application layout, `packages/` contains concrete capabilities and domain implementations usable independently from a CLI. This is not a restriction on a generic library workspace's `packages/*` directory.

Appropriate examples:

```text
packages/
  analysis/
    thread-pool/
  archive/
    wacz/
  authentication/
    clerk/
  browser/
    capture/
    lighthouse/
    pool/
  db/
    clickhouse/
    postgres/
  queue/
    redpanda/
```

A package may implement a generic contract from `utils/`, compose several utilities, and expose a focused public API.

A package must not depend on `clis/` for parsing, configuration, execution, output, or lifecycle management.

### Package structure

Follow established repository patterns first. When no stronger local convention exists, prefer a structure similar to:

```text
packages/browser/pool/
  deno.jsonc
  package.json
  src/
    create.ts
    index.ts
    pool.ts
    process.ts
    schemas.ts
    types.ts
  tests/
    pool.test.ts
    process.test.ts
```

Keep public contracts and entry points easy to find. Keep implementation files close to the domain concept they implement.

Do not introduce nested `src/` folders mechanically when the package is too small to benefit from them or when the repository uses a different established layout.

### Maintained tools are workspace owners

In a monorepo that uses `tools/`, treat it as a package container like
`packages/`. Each maintained tool belongs in a cohesive member with its own
manifest, declared dependencies and real callers. Include that member in the
native workspace and its relevant check, test and build discovery. A loose
implementation directly in the container, or a manifest with no integration,
does not establish ownership.

For example, a content tool can own `tools/content/build/pages.ts` and its
package tasks. Runtime modules and generated output still belong with their
actual consumers; moving the build command does not move the runtime contract.
Use the repository's existing package conventions, without adding a workspace
to a single-package project solely to reproduce this example.

Keep one-off inspection scripts in the repository-approved ignored investigation
workspace. A recurring generator or lint rule belongs in maintained tooling
only when it has an ongoing consumer and verification contract.

## `registry/`

`registry/` contains declarative definitions that are discovered, indexed, validated, or interpreted elsewhere.

Appropriate examples include technology definitions, extractor registrations, fact definitions, and policy registrations.

A registry module should primarily declare data and definitions:

The `registry/technologies/analytics` module supplies the domain context.

```ts
/** Analytics definitions consumed by the detector; importing them starts no work. */
export const definitions = [
  defineTechnology({ id: 'google-analytics', category: 'analytics', evidence: googleAnalyticsEvidence }),
] as const;
```

Avoid placing runtime orchestration, browser ownership, queue consumption, persistence, or CLI parsing in a registry module.

Prefer explicit registry names:

```text
registry/technologies/
registry/extractors/
registry/facts/
```

Avoid vague names such as:

```text
registry/items/
registry/data/
registry/misc/
```

## `clis/`

`clis/` contains executable interfaces that compose public library APIs.

Appropriate responsibilities include:

- parsing commands and flags
- loading CLI-specific configuration
- selecting package implementations
- wiring dependencies
- converting process signals into cancellation
- formatting terminal output
- selecting exit codes

```text
clis/
  main/
    src/
      commands/
        browser-wacz.ts
        commoncrawl-import.ts
      index.ts
```

CLI command names should identify the user-visible operation.

Prefer:

```text
browser-wacz.ts
commoncrawl-import.ts
technology-detect.ts
```

Avoid:

```text
run.ts
execute.ts
handler.ts
command.ts
```

The CLI should delegate core work to `packages/`.

```ts
const result = await capture.domain({ domain, routes, writer, signal });
```

Do not implement the browser capture, archive writer, queue, extractor, or detection engine directly inside the command module.

## Dependency rules

For the illustrated application layout, the expected dependency direction is:

```text
clis → packages → utils
          ↓
       registry
```

The exact relationship with `registry/` depends on the definition being consumed, but registries should remain declarative and foundational rather than importing executable orchestration.

Within that layout, prohibited dependency directions include:

```text
utils → packages
utils → clis
packages → clis
registry → clis
```

Avoid circular package dependencies. When two packages require the same contract, move the generic contract to an appropriate `utils/` module or a narrowly scoped foundational package.

Do not create a generic `shared/` package merely to break a cycle. Name and locate the extracted contract according to its actual responsibility.

## Count package folder depth from its owner

Use the named package manifest directory as the reference point. Count nested
directories, including `src`, but not the filename or workspace prefix. For
example `packages/capture/src/browser/pool/state.ts` has depth 3 inside the
capture package. Prefer a useful hierarchy of at most four levels. Do not add
a layer merely to satisfy an abstract pattern. Generated and framework-mandated
paths may need an explicit exception. The project checker can enforce the
configured `maxPackageDepth` for maintained source; the owner reviews names,
readability and framework conventions. See [adoption](../../handbook/adoption.md).
