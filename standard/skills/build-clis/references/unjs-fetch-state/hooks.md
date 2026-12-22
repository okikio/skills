# Fingerprints and hook lifecycles

ohash identity and scope, hookable ordering, interception, errors and disposal.

Read the [guide index](../unjs-fetch-state.md) to select adjacent decisions. The
[shared quality contract](../../../../guides/software-quality.md) owns common engineering obligations.
Use the target project's current instructions and selected tools.

Read the [scope and evidence limit](fetch.md#version-and-evidence-limit) first.
Package names do not establish network, durability, identity or lifecycle
guarantees. Load the adjacent owner when a request, cache or hook crosses it.

## ohash

### Exact v2 surface

The verified 2.0.11 imports are:

```ts
import { digest, hash, isEqual, serialize } from "ohash";
import { diff } from "ohash/utils";
```

The root package also exports `ohash/crypto` through a conditional Node/JS
implementation, but ordinary consumers should use the root `digest` export.

In v2.0.11:

- `serialize(input)` creates a best-effort stable string representation;
- `digest(string)` applies SHA-256 and Base64URL encoding;
- `hash(input)` is `serialize` followed by `digest`;
- `isEqual(a, b)` first checks `===`, then compares serialized values;
- `diff(a, b)` returns `DiffEntry` objects from `ohash/utils` with `key`,
  `type`, `newValue`, optional `oldValue`, and string/JSON renderers.

The v2 documentation explicitly says serialization is not designed for
security and intentional collisions remain possible. SHA-256 does not repair
ambiguity in the serializer or make low-entropy secrets safe to expose.

### Fingerprint envelope

Hash a versioned, schema-validated, normalized envelope rather than a mutable
request object:

```ts
const fingerprint = hash({
  fingerprintVersion: 2,
  operation: "catalog-import",
  source: normalizedSourceIdentity,
  requestedMode: request.mode,
  schemaVersion: request.schemaVersion,
});

const checkpointKey = `checkpoint:import:v3:${fingerprint}`;
```

Define which inputs are material. Exclude correlation IDs, timestamps, and
presentation-only values unless they change semantic identity. Include tenant,
authorization scope, selected account, input artifact identity, and operation
version when omitting them could make two unsafe operations collide.

Never use `hash()` as:

- a password hash;
- a message authentication code or request signature;
- proof that untrusted content is authentic;
- an authorization token;
- an entire idempotency/recovery protocol;
- a compatibility guarantee across package upgrades without a golden test.

For server-side idempotency, the server must atomically bind an identity to an
operation/result and reject incompatible reuse. `ohash` can produce a component
of that identity after its collision and disclosure properties are accepted.

### Comparison and diffs

Use `isEqual` for the package's structural serialization semantics, not domain
equality such as URL identity, timestamps within tolerance, database row
identity, or secret comparison. Use `diff` for diagnostics after redacting or
projecting sensitive fields:

```ts
const changes = diff(
  redactForDiff(previousConfig),
  redactForDiff(nextConfig),
);

for (const change of changes) {
  diagnostics.configChange({
    key: change.key,
    type: change.type,
    summary: change.toString(),
  });
}
```

`redactForDiff` and `diagnostics` are application-owned. Do not log
`newValue`/`oldValue` blindly; the diff object can retain original values.

### Version line

`ohash` v2 has different documentation and outputs from the maintained v1 line.
Persist a fingerprint algorithm/version beside the value. On upgrade, either
retain the old reader, migrate under an explicit policy, or invalidate the
cache. Do not silently recompute a persisted recovery identity with a new major
version.

## hookable

### Exact v6 surface

The verified 6.1.1 root exports include:

```ts
import {
  Hookable,
  HookableCore,
  createDebugger,
  createHooks,
  flatHooks,
  mergeHooks,
} from "hookable";
```

Use `createHooks<T>()` or `new Hookable<T>()` for typed product hooks:

```ts
/** Immutable command identity and cooperative cancellation shared with extensions. */
interface CommandContext {
  /** Canonical command path, without secrets from argv. */
  readonly command: string;
  /** Borrowed root signal; extensions must pass it to their own I/O. */
  readonly signal: AbortSignal;
  /** Correlation ID for this invocation, not an idempotency key. */
  readonly requestId: string;
}

/** Awaited extension points; the application defines failure and ordering policy. */
interface CliHooks {
  /** Runs before domain execution and may reject to prevent the command starting. */
  "command:before": (context: CommandContext) => void | Promise<void>;
  /** Observes the terminal outcome after domain work has settled. */
  "command:after": (
    context: CommandContext,
    outcome: "succeeded" | "failed" | "cancelled",
  ) => void | Promise<void>;
}

/** Hook registry owned and torn down by this command's composition root. */
const hooks = createHooks<CliHooks>();

const unregister = hooks.hook("command:before", async (context) => {
  await extension.prepare(context);
});

try {
  await hooks.callHook("command:before", context);
} finally {
  unregister();
}
```

`extension` is application-owned. Hook payloads should carry the owned signal
and immutable identifiers rather than giving extensions an entire mutable
composition root.

`hook()` and `hookOnce()` return unregister functions. `addHooks()` accepts a
nested object, flattens names with `:`, and returns one unregister function.
`removeHook`, `removeHooks`, `removeAllHooks`, and v6 `clearHook` provide other
cleanup paths.

### Ordering and failures

`callHook(name, ...args)` invokes registered handlers sequentially in
registration order. It awaits an async handler before starting the next. A
thrown/rejected handler rejects the call and later handlers do not run.

`callHookParallel(name, ...args)` starts handlers through `Promise.all`. It can
reduce latency only when handlers are independent. It does not roll back a
handler that completed before another rejected, establish deterministic
completion order, limit concurrency, or aggregate all failures.

Choose and document one policy per hook:

- fail-fast required hook;
- best-effort hook whose failures are collected and reported;
- independently bounded parallel hook;
- compensatable hook with an application-owned rollback protocol.

Hookable supplies only the invocation primitive. Add timeout/cancellation in
the handler contract, and do not swallow hook failure at the command entrypoint.

`beforeEach` and `afterEach` register synchronous spy callbacks. In v6 the
`afterEach` callbacks are run from `finally` when an async hook call rejects.
They are suitable for light instrumentation, not awaited work, output rendering,
or resource cleanup.

### Minimal core and version differences

`HookableCore` is a v6 smaller surface with `hook`, `removeHook`, and
`callHook`. Use it only when those operations are sufficient. It is absent from
the verified 5.5.3 package.

The historical example graphs contained both 5.5.3 and 6.1.1. Common operations
such as `createHooks`, `hook`, `hookOnce`, sequential `callHook`, and parallel
`callHookParallel` exist in the inspected v5.5.3 line, but v6 adds
`HookableCore` and `clearHook` and changes the low-level `callHookWith` calling
shape. Keep `callHookWith` behind an adapter or avoid it; inspect the installed
declaration before writing a custom caller.

Since v5, a hook failure rejects `callHook` rather than being redirected to a
global error hook. Do not write code assuming the older pre-v5 swallow-and-log
behavior.

### Output and deprecation traps

The verified v6 `createDebugger()` uses `console.time`, `console.timeLog`, and
`console.timeEnd`. Registering a handler through a deprecated hook name can use
`console.warn`.
Hookable v5 removed its old custom logger parameter. Therefore, in a CLI where
LogTape owns operational diagnostics:

- do not enable `createDebugger` in production command paths;
- do not delegate public deprecation rendering to Hookable;
- normalize deprecated hook names at the application/plugin interface and emit
  the warning through the owned LogTape category;
- capture stdout/stderr in tests to prove no package helper bypasses transport.

### Plugin interface

Hookable is not a plugin loader or sandbox. If third-party code registers hooks,
the application must define:

- discovery, allowlisting, version negotiation, and integrity;
- hook names and runtime-validated payloads;
- registration and teardown ownership;
- execution order, reentrancy, concurrency, timeout, and cancellation;
- exception and partial-side-effect policy;
- filesystem, network, environment, and process capability restrictions;
- secret and diagnostic exposure;
- compatibility and deprecation policy.

Prefer explicit service interfaces when one extension owns a coherent
capability. Use hooks for genuine many-listener lifecycle extension, not as a
replacement for dependency injection or ordinary function calls.

