# Integrate Solid with application state

Read the [Solid version and task selector](https://github.com/okikio/skills/blob/f87b6d8be913b4291ea90217739fd399cebd75bd/standard/skills/build-web/references/solid/README.md)
before choosing an API. Its [reactive model](https://github.com/okikio/skills/blob/f87b6d8be913b4291ea90217739fd399cebd75bd/standard/skills/build-web/references/solid/reactivity.md)
owns accessors, tracking, composition, and identity. Read the selected
[Solid 1](https://github.com/okikio/skills/blob/f87b6d8be913b4291ea90217739fd399cebd75bd/standard/skills/build-web/references/solid/solid-1.md) or
[Solid 2](https://github.com/okikio/skills/blob/f87b6d8be913b4291ea90217739fd399cebd75bd/standard/skills/build-web/references/solid/solid-2.md) contract for effects,
stores, async state, cleanup, and renderer syntax. Use
[Solid verification](https://github.com/okikio/skills/blob/f87b6d8be913b4291ea90217739fd399cebd75bd/standard/skills/build-web/references/solid/verification.md) for a
reactive defect, lifecycle claim, or migration.

This reference owns application integration and primitive selection. Its
package candidates come from historical source reviews; verify installed
exports and peer dependencies before adoption.

## Keep application state with its authority

URL state, remote cache, session, durable records, and component interaction
have different lifetimes. Keep the selected router or query owner when it
already supplies sharing, invalidation, retry, and cancellation. A new Solid
primitive is not a reason to mirror its state into a second authority.

Use accessors when a reusable primitive needs a changing key or option. Trace
session and organization changes through query keys, resource inputs, pending
work, and cleanup. Server-side authentication and authorization remain necessary
for every protected operation, including server functions.

For SSR, create request-sensitive state inside the request's owner. A browser
singleton is not automatically safe for a server request. Verify an explicit
server fallback and first client value before adopting environment, storage,
media, or shared-root primitives. Experimental hydratable roots require their
own release and integration evidence.

## Select the smallest primitive that fits

Search the current Solid Primitives package list and consuming lockfile before
writing browser wiring. Treat these as candidates, not a frozen export catalog:

| Concern | Candidate packages | Contract to verify |
| --- | --- | --- |
| Events | `event-listener`, `event-bus`, `event-props` | Target changes, event options, unsubscribe, and owner cleanup |
| Scheduling | `scheduled`, `raf`, `timer`, `idle` | Cancellation, leading/trailing behavior, visibility, and disposal |
| Observers | `intersection-observer`, `mutation-observer`, `resize-observer` | Initial value, browser delivery, and disconnect |
| Environment | `media`, `page-visibility`, `connectivity`, `permission` | Deterministic SSR default and denied/unavailable capability |
| State and streams | `resource`, `storage`, `fetch`, `sse`, `websocket` | Cache authority, serialization, cancellation, and reconnection |
| Composition | `props`, `refs`, `context`, `controlled-props`, `keyed` | Live accessors, forwarding, and stable identity |
| Collections | `list`, `map`, `set`, `pagination`, `virtual` | Identity, focus, measured window, and data ownership |
| Roots | `rootless`, `lifecycle` | Reason ordinary ownership is insufficient and who disposes |
| Motion | `spring`, `tween`, `presence`, `transition-group` | Exit lifetime, interruption, SSR, and reduced motion |
| Browser capabilities | `clipboard`, `fullscreen`, `geolocation`, `workers` | Permission, failure, server fallback, and resource termination |

For a candidate, inspect its README, current exports, tests, maturity, supported
Solid peer, and the actual installed artifact. Distinguish `make*` setup from
`create*` reactive behavior by reading the implementation, not by relying on
its prefix alone. Check whether it registers cleanup, returns early disposal,
or requires the caller to own termination.

The historical event-listener **package 2.x** documentation described
`createEventListener` without an early-clear return function. That number was
the package version, not Solid's major. Verify the installed API before using
an older returned-disposer example or assuming Solid 2 compatibility.

## Give scheduling and shared resources one lifetime

For many pointer, scroll, or animation consumers, consider one shared frame
scheduler when measurements justify it. Define subscriber registration,
visibility pause, elapsed-time handling, reduced motion, and teardown after the
last subscriber. An in-memory event bus can deliver transient notifications;
it does not replace URL state, remote cache, or durable workflow events.

Use ordinary component ownership when it fits. If a resource must outlive one
component or end earlier, make its root and disposer explicit. Test repeated
mounts, early disposal, final-subscriber teardown, and pending work at disposal.
A cancellation method does not establish that all retained work has stopped.

Treat historical Solid motion experiments as evidence about their snapshot.
Verify the installed runtime's gesture, presence, SSR, and type support. Preserve
exit lifetime, interruption, nested ownership, focus, and reduced motion; the
[web motion reference](https://github.com/okikio/skills/blob/f87b6d8be913b4291ea90217739fd399cebd75bd/standard/skills/build-web/references/motion.md) owns the detailed
motion contract.

## Verify the integration at its consumer

Start with the package's owner/disposer test, then exercise the application's
actual route, session changes, error recovery, and repeated navigation. Test
browser observers and frame scheduling in a real browser where layout matters.
Inspect production SSR and hydration for environment-dependent primitives.
Use the [application verification guide](verification.md) for the complete
product flow and record any unrun layer.

## Sources and freshness

The package candidates and event-listener observation originated in the
2026-07-17 Solid Primitives and application-consumer review. They are historical
selection evidence, not claims about current package count, maturity, or peers.
Use the [official Solid Primitives documentation](https://primitives.solidjs.community/)
and [source repository](https://github.com/solidjs-community/solid-primitives)
to verify the specific package now. The major-specific framework references
were reviewed against official Solid documentation on 2026-12-07.
