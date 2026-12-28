# Apply Solid 2 contracts

Use this page only after resolving **`solid-js@2.x`** and compatible renderer,
compiler, router, and library peers. Read [reactivity](reactivity.md) first for
tracking and identity; use [verification](verification.md) for diagnostics and
runtime evidence. The [Solid 1 page](solid-1.md) owns existing 1.x applications.

## Contents

- [Effects and lifecycle](#separate-tracked-computation-from-imperative-work)
- [Staged writes and stores](#account-for-staged-writes-and-draft-stores)
- [Async readiness and mutations](#model-async-readiness-and-changed-answers-separately)
- [Web integration](#migrate-the-web-integration-as-a-set)

## Separate tracked computation from imperative work

Solid 2 `createEffect(compute, effect)` tracks the compute phase. The effect
phase receives its result, runs untracked, and can return cleanup. Read every
field that should retrigger the effect during compute. Passing a store proxy
through and reading its fields later does not subscribe to those fields.

This **Solid 2** component reconnects when its channel changes. The adapter is
a stable service dependency and returns an unsubscribe function:

```tsx
import { createEffect } from "solid-js";

/** Owns one subscription, replacing it when the live channel changes. */
function Subscription(props: {
  /** Reactive source identity; changing it reconnects the subscription. */
  channel: string;
  /** Stable adapter whose return value releases the acquired subscription. */
  subscribe: (channel: string) => () => void;
}) {
  createEffect(
    () => props.channel,
    (channel) => props.subscribe(channel),
  );

  return null;
}
```

If adapter replacement is reactive, capture it in compute too. An extracted
module-level effect function can make dependencies easier to review, but its
location alone does not prevent hidden reads. Do not create nested reactive
primitives in the effect callback. The surrounding component/root owns the
effect; its returned cleanup handles replacement and disposal.

Use `onSettled` for browser setup after the owner settles, returning teardown
from its callback. It is not a place to create nested primitives. `onCleanup`
still exists for supported owner-level use; do not substitute it for returned
effect cleanup. Confirm specialized lifecycle scopes against their API.

## Account for staged writes and draft stores

Ordinary setters stage updates for the next microtask. A read immediately after
a setter can still see the committed old value. Use `flush` only where
imperative integration or a test must observe a completed update. Default
batching does not justify replacing every old `batch` with `flush`.

Function-form `createSignal(fn)` creates writable derived state in this major.
Use pure derivations for relationships that must remain synchronized. Do not
write signals from component bodies or ordinary memo computations. Treat
development diagnostics as evidence about the misplaced read or write.

Stores now come from `solid-js` and use draft setters. This **Solid 2** excerpt
updates one existing field; call the setter from an event or other allowed
imperative scope:

```ts
import { createStore } from "solid-js";

const [settings, setSettings] = createStore({ density: "comfortable" });
/** Derives the compact layout from the current tracked size. */
const compact = () => setSettings((draft) => {
  draft.density = "compact";
});
```

Use `omit` and `merge` for the corresponding prop/store adaptations. Verify
defaults carefully: `merge` treats `undefined` as an overriding value. Use
`snapshot` for a plain nonreactive value; use `deep` only when subscribing to
every nested property is required.

## Model async readiness and changed answers separately

Solid 2 computations can return a promise or async iterable. Read the source
key before awaiting. An initial unresolved read needs a `Loading` region; a
failed computation needs appropriate `Errored` recovery.
Its function fallback receives an error accessor, so read `error()`. Coordinate
reset and refetch with the operation that can recover the failed computation.

This **Solid 2** excerpt derives the result from the live key. `fetchUser` is the
application's validated data adapter:

```ts
import { createMemo } from "solid-js";

const user = createMemo(() => fetchUser(props.userId));
```

Place the *read* under the loading/error region whose fallback matches the user
task. The computation can be declared elsewhere. Keep usable shell content
visible when only a panel is waiting; choose a larger region when the product
needs coordinated readiness. Lazy loading is a bundle and first-use decision,
not a requirement for every conditionally hidden component.

After initial content is committed, an async update can hold the previous
committed screen until its next answer is ready. Review coupled inputs: a
shared filter can wait for the slowest dependent computation. `isPending`
describes an unrevealed changed answer; a bare `refresh` does not make it true.
Do not turn every pending flag into a first-load spinner.

Actions and optimistic primitives own async mutations. Verify their transaction,
failure, rollback, and refresh behavior before replacing an existing cache or
mutation owner. Rejecting an obsolete result does not guarantee network abort,
stream closure, or server-side cancellation. Test those separately.

## Migrate the web integration as a set

The [Solid lint rules](../../../../references/tools/lint.md#solid) read both versions, and they
accept what only Solid 2 has.

| Solid 1 surface | Solid 2 selection |
| --- | --- |
| `solid-js/web`, web JSX types from `solid-js` | `@solidjs/web`, including DOM JSX types |
| `vite-plugin-solid` | `@solidjs/vite-plugin` with matching test conditions |
| `splitProps`, `mergeProps` | `omit`, `merge`; inspect the changed contracts |
| `<Index>` | `<For keyed={false}>` |
| `Context.Provider` | The context component itself |
| `Suspense`, `ErrorBoundary` | `Loading`, `Errored` |
| `classList`, `on:`, `use:` | Supported `class`, event props, and ref-based integration |

Use `dynamic()` for a runtime-selected element or component; create the returned
component once. `Dynamic` is deprecated. Keep server rendering, streaming,
hydration, root event delegation, and request/response integration on compatible
packages. Do not infer third-party compatibility from successful TypeScript
resolution.

## Sources and freshness

Reviewed 2026-12-07 against the official
[effect API](https://docs.solidjs.com/reference/solid-js/reactivity/create-effect/),
[onSettled](https://docs.solidjs.com/reference/solid-js/lifecycle-actions/on-settled/),
[stores](https://docs.solidjs.com/concepts/stores/),
[async reactivity](https://docs.solidjs.com/concepts/async-reactivity/),
[boundaries](https://docs.solidjs.com/concepts/boundaries/), and
[migration guide](https://docs.solidjs.com/migration/from-solid-1/).
These are documented contracts, not a claim that every example ran on Solid 2
in this guidance repository. Verify the installed patch release and host.
