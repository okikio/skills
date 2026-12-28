# Apply Solid 1 contracts

Use this page only after resolving **`solid-js@1.x`**. Read
[reactivity](reactivity.md) for tracking and identity, and
[verification](verification.md) for behavior checks. Use [Solid 2](solid-2.md)
only for an explicitly selected upgrade; similarly named APIs are not portable.

## Contents

- [External effects and cleanup](#track-the-work-that-drives-an-external-effect)
- [Signals, stores, and props](#keep-state-updates-native-to-this-major)
- [Async resources and recovery](#let-resources-own-component-local-async-state)
- [JSX and server integration](#keep-jsx-and-server-integration-aligned)

## Track the work that drives an external effect

Solid 1 `createEffect(fn, initialValue?)` tracks reads in `fn`. Its first run
follows the current rendering phase. Its return value becomes the computation's
previous value; returning a function does not register cleanup.

This **Solid 1** component subscribes to one source and disposes the old
subscription before replacing it. `subscribe` is a caller-owned adapter that
returns an unsubscribe function:

```tsx
import { createEffect, on, onCleanup } from "solid-js";

/** Owns one subscription, replacing it when the live channel changes. */
function Subscription(props: {
  /** Reactive source identity; changing it reconnects the subscription. */
  channel: string;
  /** Stable adapter whose return value releases the acquired subscription. */
  subscribe: (channel: string) => () => void;
}) {
  createEffect(on(() => props.channel, (channel) => {
    const unsubscribe = props.subscribe(channel);
    onCleanup(unsubscribe);
  }));

  return null;
}
```

Here the channel is reactive and the adapter is a stable service dependency.
If replacing the adapter must reconnect too, include it in the tracked source.
`on(...)` makes the dependency explicit and leaves its callback untracked.
Use its `defer` option only when skipping the initial synchronization is intended.

Create browser-only resources in `onMount` or an appropriate client effect.
Register `onCleanup` in the scope that owns them. A returned function from
`onMount` is also not cleanup. Keep and call each manually created root's
disposer. Do not create an unowned computation in a timer or after `await`.

A `ResizeObserver` callback is an event, not a subscription to every signal it
reads. The [renderer chart example](../renderers.md#solid-runtime-contract)
separates data updates from resize events and disposes the observer with its
component.

## Keep state updates native to this major

Signals hold their supplied initial value. `createSignal(() => value)` stores a
function in Solid 1; it does not create a writable derivation. A normal signal
read after its setter sees the new value. Use `batch` when related writes need
to share an update; do not copy Solid 2 `flush()` calls into this runtime.

Import stores from `solid-js/store`. Use the supported path setter or `produce`
when a draft update fits. A bare Solid 2 draft callback is not a replacement
for the Solid 1 store setter contract. Use `splitProps` to preserve reactive
passthrough props and `mergeProps` for reactive defaults. Object spread or
destructuring can capture a value too early. The [Solid lint rules](../../../../references/tools/lint.md#solid)
find and repair the common cases.

For **Solid 1**, this partial component setup preserves a reactive filter:

```ts
import { createMemo } from "solid-js";

/**
 * Derives matching labels under the caller's current reactive owner.
 * Both accessors are read during tracking; the owner disposes the memo.
 */
function createMatches(items: () => readonly string[], query: () => string) {
  return createMemo(() => items().filter((item) => item.includes(query())));
}
```

Create this primitive under the intended owner. Do not add an effect that writes
its result into another signal.

## Let resources own component-local async state

Use `createResource(source, fetcher)` when the component's async value should
participate in Solid 1 loading and error behavior. Keep a router/query cache as
the authority when it already owns freshness, shared identity, or invalidation.
Model initial loading, empty results, refresh, stale content, failure, and retry.

This **Solid 1** excerpt keeps the changing key in the resource source.
`fetchUser` is the application's validated data adapter:

```ts
import { createResource } from "solid-js";

const [user, { refetch }] = createResource(() => props.userId, fetchUser);
```

Place the reading UI under an appropriate `Suspense` and `ErrorBoundary`.
Use `Show` or an explicit empty state for an absent result. An error fallback
must coordinate retry/refetch and boundary reset for the intended recovery.
Do not eagerly read the resource outside the region that handles it.

A resource's treatment of an obsolete result does not prove that the underlying
request stopped. If cancellation matters, give the fetch adapter an explicit
abort/disposal contract and test it. Use `startTransition` or `useTransition`
for a measured nonurgent update, not to conceal a race or duplicate state owner.

## Keep JSX and server integration aligned

Web rendering, portals, and `Dynamic` use `solid-js/web`; DOM `JSX` types come
from `solid-js`. This major supports `classList`, directives, and `on:` native
event forms. Delegated handlers receive native events, not React synthetic
events. Choose native listener options deliberately and dispose imperative
listeners.

Render request-specific state per request. Keep initial server and client HTML
consistent, including IDs, class/style, and async data. Browser measurements,
storage, time, and randomness need an explicit initial snapshot or client
enhancement. Hiding the entire application until mount does not establish
correct hydration. Verify the actual Astro/SolidStart/router adapter as well
as Solid itself.

## Sources and freshness

Reviewed 2026-12-07. Exact API owners are the official Solid 1
[effect](https://v1.solidjs.com/reference/basic-reactivity/create-effect),
[cleanup](https://v1.solidjs.com/reference/lifecycle/on-cleanup),
[resource](https://v1.solidjs.com/reference/basic-reactivity/create-resource),
and [store](https://v1.solidjs.com/reference/store-utilities/create-store)
references. A focused reactive-wiring probe used official **Solid 1.9.9** source
at `0af2c2b4dc5f7da8022c16563c25d0687f68aff3`; it did not validate a browser
canvas, a complete JSX application, or an SSR adapter. Consumer projects still
need their own build and runtime evidence.
