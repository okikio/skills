# Fetch behavior and evidence limits

Activation, versions, capability ownership and ofetch request, retry, hook and failure behavior.

Read the [guide index](../unjs-fetch-state.md) to select adjacent decisions. The
[shared quality contract](../../../../guides/software-quality.md) owns common engineering obligations.
Use the target project's current instructions and selected tools.

Read the [scope and evidence limit](fetch.md#version-and-evidence-limit) first.
Package names do not establish network, durability, identity or lifecycle
guarantees. Load the adjacent owner when a request, cache or hook crosses it.

## UnJS fetch, state, fingerprints, and hooks

### Contents

- [When to load this reference](fetch.md#when-to-load-this-reference)
- [Version and evidence limit](fetch.md#version-and-evidence-limit)
- [Capability ownership](fetch.md#capability-ownership)
- [ofetch](fetch.md#ofetch)
- [unstorage](storage.md#unstorage)
- [ohash](hooks.md#ohash)
- [hookable](hooks.md#hookable)
- [Integration patterns](integration.md#integration-patterns)
- [Exclusions and non-capabilities](integration.md#exclusions-and-non-capabilities)
- [Failure signatures](integration.md#failure-signatures)
- [Testing and verification](integration.md#testing-and-verification)
- [Sources and freshness](integration.md#sources-and-freshness)

### When to load this reference

Load this reference when a CLI uses or is considering one or more of:

- `ofetch` for HTTP transport;
- `unstorage` for cache, local state, or checkpoint persistence;
- `ohash` for cache keys, fingerprints, or structural comparison;
- `hookable` for application-owned extension points.

Read only the package sections relevant to the change. Read all four sections
when they form one fetch-cache, resumable-import, or plugin lifecycle.

This reference defines application ownership around the packages. It does not
make a package direct merely because it appears in a lockfile, and it does not
upgrade a cache into a durable workflow, a hash into an idempotency protocol, or
a hook collection into a trusted plugin system.

### Version and evidence limit

The exact stable package artifacts verified on 2026-07-17 are:

| Package | npm `latest` | Exact surface used here | Important alternate line |
|---|---:|---|---|
| `ofetch` | `1.5.1` | npm 1.5.1 package README, exports, declarations, and built source | npm `alpha` is `2.0.0-alpha.3` |
| `unstorage` | `1.17.5` | npm 1.17.5 package, declarations, drivers, core, and official guide | npm `alpha` is `2.0.0-alpha.7` |
| `ohash` | `2.0.11` | npm 2.0.11 package README, exports, and declarations | npm `1x` is `1.1.6` |
| `hookable` | `6.1.1` | npm 6.1.1 package README, exports, declarations, and built source | historical example graphs also pinned `5.5.3` |

Treat the version in the repository manifest and lockfile as authoritative for
that repository. Historical project reviews recorded distinct dependency graphs,
represented here as anonymized examples:

- a CLI lockfile resolved `ohash@2.0.11`;
- application, auth-integration, site, and motion examples resolved stable
  `ofetch@1.5.1`, `unstorage@1.17.5`, and `ohash@2.0.11` transitively;
- the example graphs included both `hookable@5.5.3` and `hookable@6.1.1`;
- another application graph resolved `ofetch@2.0.0-alpha.3` and
  `unstorage@2.0.0-alpha.7`.

These are historical version combinations, not claims about the active project.

A lockfile occurrence proves resolution, not direct application use or an
approved API. Do not copy the stable examples below into an alpha dependency.
Inspect that exact alpha package's exports, declarations, changelog, and source.
Likewise, do not use a v6-only Hookable surface in a package pinned to v5.

### Capability ownership

| Concern | Package role | Application-owned contract |
|---|---|---|
| HTTP request and response mechanics | `ofetch` | endpoint policy, authentication, schema validation, retry safety, deadline, cancellation, redaction, error mapping |
| Key-value access and backend adaptation | `unstorage` | key namespace, value schema, migration, consistency, atomicity, retention, lease, recovery, driver selection |
| Structural serialization and digest | `ohash` | canonical input envelope, schema version, identity meaning, collision policy, secret handling |
| Awaitable in-process callbacks | `hookable` | hook vocabulary, payload schema, ordering, timeout, cancellation, trust, failure policy, cleanup |

Prefer small application adapters over exporting package instances throughout a
codebase. This keeps package-version details in one module and prevents
interceptors, driver options, fingerprints, and hooks from becoming invisible
global policy.

### ofetch

#### Exact stable surface

The verified 1.5.1 root export includes:

```ts
import {
  FetchError,
  ofetch,
  type FetchOptions,
  type FetchResponse,
} from "ofetch";
```

The callable `ofetch` has three additional properties:

- `ofetch.raw(request, options)` returns the `Response` extended with parsed
  data in the package-specific `_data` field;
- `ofetch.native` exposes the underlying native-compatible `fetch` function;
- `ofetch.create(defaults)` creates another callable instance.

There is no default export. The package has conditional exports for Node and
browser, Deno, worker, and other web-compatible conditions. In Node, the 1.5.1
package uses its Node entry and `node-fetch-native`; where `globalThis.fetch` is
available it uses that implementation.

#### Response and request behavior

`ofetch<T>()` supplies a compile-time result type only. It does not validate the
wire response. Fetch as `unknown`, then parse with the repository's runtime
schema owner:

```ts
const raw: unknown = await ofetch("/api/jobs/42", {
  baseURL: config.apiBaseUrl,
  retry: false,
  signal,
});

const result = JobResponseSchema.safeParse(raw);
if (!result.success) {
  throw new InvalidRemoteResponse({ cause: result.error });
}

return result.data;
```

`JobResponseSchema` and `InvalidRemoteResponse` are application-owned symbols in
this example, not `ofetch` APIs.

In 1.5.1:

- JSON-compatible object bodies are stringified for payload methods;
- `content-type: application/json` and `accept: application/json` are added for
  JSON-compatible bodies on the packaged implementation's payload methods
  (`POST`, `PUT`, `PATCH`, and `DELETE`) when absent;
- response parsing is selected from `responseType`, `parseResponse`, or the
  response content type;
- supported explicit response types are `json`, `text`, `blob`, `arrayBuffer`,
  and `stream`;
- the default JSON path uses `destr`, not `JSON.parse`;
- `query` is the current option and `params` is a deprecated alias;
- `baseURL` and query composition use `ufo` semantics;
- HTTP 4xx/5xx responses throw `FetchError` unless `ignoreResponseError` is
  true.

Use `parseResponse: JSON.parse` only when strict JSON parsing is intentionally
required. A generic type argument does not change parsing or validate shape.

#### Client defaults and interceptors

Create one transport adapter per endpoint policy rather than one mutable global
client:

```ts
/** Per-operation client; request identity is captured from this command's scope. */
const api = ofetch.create({
  baseURL: config.apiBaseUrl,
  headers: {
    accept: "application/json",
  },
  retry: false,
  /** Attaches correlation without exposing credentials in diagnostics. */
  onRequest({ options }) {
    options.headers.set("x-request-id", requestContext.id);
  },
  /** Observes parsed responses, including statuses later mapped as errors. */
  onResponse({ response }) {
    diagnostics.httpResponse({
      requestId: requestContext.id,
      status: response.status,
    });
  },
  /** Records transport failure without dumping request headers or body. */
  onRequestError({ error }) {
    diagnostics.httpTransportFailure({
      requestId: requestContext.id,
      error,
    });
  },
  /** Records an HTTP error status before adapter-level error mapping. */
  onResponseError({ response }) {
    diagnostics.httpStatusFailure({
      requestId: requestContext.id,
      status: response.status,
    });
  },
});
```

`requestContext` and `diagnostics` are application-owned dependencies. Do not
log complete request options, headers, URLs with secret query parameters, or
parsed response bodies by default.

Interceptor arrays are awaited sequentially. In the verified implementation,
`onResponse` runs after body parsing, including for an error status, and then
`onResponseError` runs before retry/error mapping. With
`ignoreResponseError: true`, the status-error branch and `onResponseError` are
skipped. Do not use `ignoreResponseError` merely to inspect a failure; map the
thrown `FetchError` or use an explicitly owned raw-response policy.

`ofetch.create()` defaults are cloned and inherited only one level deep. Treat
nested defaults such as mutable header objects as construction-time values.
Do not mutate a shared object after creating clients and expect isolated state.

#### Errors

Map package errors once at the HTTP adapter API:

```ts
try {
  return await api<unknown>(path, options);
} catch (error) {
  if (error instanceof FetchError) {
    throw new RemoteRequestFailed({
      cause: error,
      status: error.status,
      data: error.data,
    });
  }
  throw error;
}
```

`RemoteRequestFailed` is application-owned. A `FetchError` exposes optional
`request`, `options`, `response`, `data`, `status`, `statusText`, and compatible
status aliases. Do not serialize the whole error object into user output: it can
retain a request and options containing credentials.

#### Retry policy

The verified 1.5.1 default is one retry for non-payload methods and zero retries
for `POST`, `PUT`, `PATCH`, and `DELETE`. The default status set is `408`, `409`,
`425`, `429`, `500`, `502`, `503`, and `504`; the default delay is zero. A
numeric `retry` explicitly supplied by the caller also applies to payload
methods.

Therefore:

- set `retry: false` when the domain owner performs retries;
- do not add payload retries merely because an idempotency header exists;
- define attempt count, total deadline, delay/backoff, retryable transport
  errors, retryable statuses, and server `Retry-After` behavior explicitly;
- prove that the remote operation recognizes the chosen idempotency identity;
- emit one logical-operation correlation ID plus attempt numbers, not four
  unrelated success/failure stories.

The package's `retryDelay` option accepts either milliseconds or a function of
the fetch context. It is not a full retry budget or backoff protocol.

#### Cancellation and deadline

`timeout` is milliseconds and is disabled by default. A critical 1.5.1 source
detail is that the package creates its timeout controller only when no `signal`
was supplied. Passing both a root `signal` and `timeout` does not compose them;
the supplied signal wins and the internal timeout is not installed.

Compose the root cancellation and deadline outside `ofetch`, then pass the one
resulting signal. This helper is application code, not an `ofetch` API:

```ts
/** Combined cancellation resource owned by one HTTP operation. */
interface Deadline {
  /** Aborts for either parent cancellation or the configured deadline. */
  readonly signal: AbortSignal;
  /** Releases the timer and parent listener on every completion path. */
  dispose(): void;
}

/** Composes a 1..2,147,483,647 millisecond deadline with a borrowed parent signal. */
function withDeadline(
  parent: AbortSignal,
  timeoutMs: number,
): Deadline {
  if (!Number.isInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 2_147_483_647) {
    throw new RangeError("HTTP timeout must be 1..2,147,483,647 milliseconds.");
  }
  const controller = new AbortController();
  /** Preserves the parent's cancellation reason for downstream error mapping. */
  const onAbort = () => controller.abort(parent.reason);

  if (parent.aborted) {
    onAbort();
  } else {
    parent.addEventListener("abort", onAbort, { once: true });
  }

  const timer = parent.aborted ? undefined : setTimeout(() => {
    controller.abort(new DOMException("HTTP deadline exceeded", "TimeoutError"));
  }, timeoutMs);

  return {
    signal: controller.signal,
    /** Safe to call again after either cancellation or ordinary completion. */
    dispose() {
      if (timer !== undefined) clearTimeout(timer);
      parent.removeEventListener("abort", onAbort);
    },
  };
}

const deadline = withDeadline(rootSignal, config.httpTimeoutMs);
try {
  return await api<unknown>("/jobs", {
    retry: false,
    signal: deadline.signal,
  });
} finally {
  deadline.dispose();
}
```

If the target runtime has a verified `AbortSignal.any` and
`AbortSignal.timeout`, those primitives can replace the helper. Still dispose
streams, readers, agents, and application resources; aborting fetch is not
process cleanup.

The maximum delay prevents overflow in timer implementations such as
[Node's `setTimeout`](https://nodejs.org/api/timers.html#settimeoutcallback-delay-args),
which converts an out-of-range delay to one millisecond. Reject invalid
configuration before starting the operation.

#### Raw responses and streams

Use `ofetch.raw` when status, headers, or both parsed data and transport metadata
belong to the adapter result:

```ts
const response: FetchResponse<unknown> = await api.raw<unknown>("/jobs/42", {
  retry: false,
  signal,
});

const etag = response.headers.get("etag");
const raw = response._data;
```

`_data` is package-specific, not a standard `Response` property. Do not return
the extended response across the domain interface when a smaller owned result
will do.

For a stream, request `responseType: "stream"`, own the reader, propagate
cancellation, bound idle time, parse framing incrementally, and cancel/release
the reader in `finally`. `ofetch` selects `stream` automatically for
`text/event-stream` in 1.5.1, but protocol-level reconnection, cursor replay,
duplicate suppression, backpressure, and terminal event semantics remain the
application's responsibility.

#### Node dispatcher integration

The 1.5.1 declarations expose `dispatcher` for Node 18+ Undici-compatible
dispatchers and `agent` for the older Node polyfill path. This is runtime-
specific configuration. Do not place an Undici dispatcher in a browser/Deno
adapter or disable certificate verification as a compatibility workaround.
Proxy, connection pool, certificate, and disposal policy belong to the Node
composition root and must be tested under the packaged runtime.

