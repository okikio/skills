# Architecture, state and resource ownership

Dependency direction, composition, observation, lifetimes and compatibility removal.

Read the [guide index](../engineering-standards.md) to select adjacent decisions. The
[shared quality contract](../software-quality.md) owns common engineering obligations.
Use the target project's current instructions and selected tools.

Read [review and authority](review.md) before an engineering change. Then load
only the owners affected by the task.

## Architecture separates ownership roles

These are ownership roles, with one possible application layout below. The
utility repository puts generic mechanisms under `packages/*`; its directory
name does not make them product capabilities. Use the existing repository's
layout and dependency graph rather than adding a second `utils/` tree.

```text
utils/
  generic programming models and mechanics

packages/
  concrete capabilities and domain semantics

registry/
  declarative definitions interpreted by packages or applications

clis/ and apps/
  executable composition, user interaction, and product policy
```

### Generic mechanics remain useful outside the product

A utility should remain meaningful outside the current domain.

Examples:

```text
context
resource ownership
workflow mechanics
retry
streams
permissions model
capacity primitives
process control
generic codec representation conversion
```

### Concrete capabilities own domain semantics

A concrete capability can be reusable without being generic.

Examples:

```text
HLS
DASH
version semantics
RDF
SPARQL
technology registry
OPFS adapters
media inspection
storage providers
```

Sharing across applications does not erase a capability's domain semantics. Name and package the actual contract; folder names alone do not decide ownership.

### Composition belongs at executable roots

Applications and CLIs own decisions that should not leak into reusable packages:

```text
argv
prompts
terminal output policy
environment discovery
application LogTape configuration
service startup
signal installation
product permissions and entitlements
routing
UI state composition
```

A reusable library can expose the capability. The executable decides how the product configures and presents it.

## Dependency direction

Executable composition depends on domain capabilities, which depend on generic
mechanisms. Foundational code must not import the executable merely to obtain
its configuration or lifecycle.

Focused third-party libraries and Web APIs can enter at the layer that actually uses them.

Do not fix a cycle with `shared/`.

Avoid dumping-ground names:

```text
shared/
common/
misc/
helpers/
```

If two packages need the same contract, identify which concept owns it. If the concept is truly generic, move that concept to a focused utility. If it is domain-specific, give it a real package or module name.

## Functional code and service-authored contracts

Prefer pure transformations and completed records for domain logic. Keep I/O,
environment discovery, long-lived resources, and deployment registration in
explicit executable adapters. A class or mutation is appropriate when the
framework or resource lifetime requires it; do not prohibit syntax without
examining the behavior. Prefer static imports for unconditional modules.

Services author their own import-safe request, response, problem, endpoint, and
OpenAPI definitions. Public contract packages re-export those exact definitions
and build clients from them; they do not independently author the catalog that
the original service then imports. Validate the request at its transport entry,
propagate the parsed value, and prove every advertised response variant. Avoid
repeated validation of the same value or duplicate API documentation owners.

## Resource ownership must be explicit

A live resource has an owner.

Examples include:

- a browser process;
- a worker;
- a database connection;
- a filesystem adapter;
- a media input;
- a writable file;
- a lock;
- a network response body;
- a conversion session.

Injected resources are borrowed by default.

The caller creates the resource and passes it to the package. When the package
finishes, the resource remains open and the caller still owns its cleanup.

Ownership changes only through an explicit option or constructor contract.

If construction acquires several resources and then fails, release everything already acquired before returning the failure. A cleanup failure must not erase the primary operation failure. Preserve both so diagnostics retain the original cause and the cleanup defect.

Cancellation and disposal are different:

```text
cancel
  asks active work to stop

dispose
  releases resources after work ends or can no longer continue
```

A task can be canceled and still require disposal. A resource can be disposed after successful completion without ever being canceled.

When the runtime supports explicit resource management, prefer `using`, `await using`, `Disposable`, `AsyncDisposable`, `DisposableStack`, and `AsyncDisposableStack` when they improve the ownership model.

## Observation is not authority

Progress events, observables, and LogTape records describe what happened. They do not automatically own the operation.

A long-running operation often has three distinct forms of information:

```text
current state
  authoritative snapshot

terminal result
  authoritative completion / failure / cancellation

events and logs
  observation for UI, debugging, metrics, and telemetry
```

Do not make a high-frequency event stream the terminal result store. Do not make a log line the durable fact another package must consume.

## Context carries scoped lifetime, not arbitrary dependencies

When a project uses an execution context programming model, keep the concept narrow. A context can carry scoped execution information such as:

```text
cancellation
deadline
clock
identity
trace/span context
child lifetime
```

It should not silently become the place where every database, client, store, logger, configuration object, or unrelated service is hidden. Pass concrete capabilities explicitly when the operation depends on them.

Use `ctx` as the parameter name when the context type and surrounding API make the meaning obvious:

```ts
await inspect(ctx, source);
await resource.create(ctx, definition);
```

Use a longer name only when several different context concepts exist at the same call site.

## Do not preserve obsolete compatibility by default

A deliberate replacement should finish the migration.

That means updating:

- current imports and call sites;
- exports and package subpaths;
- tests and fixtures;
- docs and examples;
- config and environment contracts;
- generated code;
- persisted data or migrations when affected;
- user flows and UI;
- integration adapters.

Then remove the obsolete implementation.

Compatibility is appropriate when the current requirement or an external public contract explicitly requires it. It is not the default answer to an internal refactor.

