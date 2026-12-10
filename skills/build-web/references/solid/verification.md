# Verify the Solid behavior that changed

Use this reference for a reactive defect, resource lifetime, version migration,
or completion claim. Select the major through the [Solid router](README.md)
and read [reactivity](reactivity.md) before tracing dependencies. The wider
[web verification guide](../verification.md) owns browser, accessibility, and
deployment checks. Select its applicable layers instead of repeating them all.

## Trace a symptom to an observable contract

| Symptom | Mechanism to inspect | Smallest useful proof |
| --- | --- | --- |
| Canvas changes only after resize | Data is read only in an observer/event callback | Change data without resizing, then resize without changing data |
| Prop or derived UI stays stale | Setup snapshot or read outside tracking | Change the actual upstream accessor and assert the consumer updates |
| Effect runs too often | Broad or unintended tracked reads | Change an unrelated input and assert no external work occurs |
| Solid 2 effect misses a store update | Store field read only in the untracked effect phase | Change that field without replacing the store |
| Rows retain another record's state | Position identity chosen for item-owned state | Reorder rows with a focused edited input |
| Work survives navigation | Missing owner/disposer or delayed resource creation | Dispose the actual owner and assert external work stops |
| Old request overwrites current intent | Wrong key, stale commit, or missing cancellation | Resolve two requests in reverse order and inspect the visible result |
| Hydration mismatch or flash | Initial snapshots differ | Compare server HTML and first hydrated output before enhancement |

For the chart regression, the historical example's maximum memo updated while
the canvas kept the old points until a resize. A focused probe with official
Solid 1.9.9 reactivity reproduced that distinction and verified the added data
subscription. A controlled observer callback established reactive wiring, not
browser layout, canvas pixels, or compiled JSX. Keep those scopes separate.

## Use the intended runtime and scheduling

Pure reactive tests still need the correct client or server export conditions.
A server implementation can behave differently from client reactivity. DOM
tests need the production JSX transform and an explicit DOM environment. Server
rendering needs its own configuration and assertions.

For Solid 1, account for the effect's scheduled first run and the resource's
async result. For Solid 2, flush after creating an effect or setting state before
asserting the committed outcome. Await async settlement through supported
primitives such as `resolve`; await actions before asserting final mutation
state. A single resolved JavaScript promise is not a universal settle operation.

Always dispose test roots and render results, including when an assertion
throws. Use `try/finally` or the selected runner's cleanup lifecycle. Assert that
listeners, observers, timers, frames, streams, and subscriptions stop; calling
an abort method alone does not prove the external task terminated.

Keep loading, empty, error, retry, background refresh, and optimistic rollback
as distinct cases when the changed feature exposes them. Test reverse-order
resolution and owner disposal while work is pending. Use fake timers only for
the scheduling contract they actually simulate.

## Fix diagnostics at their source

Solid 2 development diagnostics can identify top-level untracked reads,
reactive writes from owned scopes, missing effect callbacks, async reads outside
loading regions, and primitives created in forbidden callbacks. Record the
actual diagnostic and trace its source. Do not broadly apply `untrack`, suppress
warnings, or move the entire application under one fallback to make it disappear.

Run the relevant production client and server builds after development checks.
Inspect server HTML, hydrate representative routes, navigate repeatedly, and
exercise native events, focus, and reduced motion where the behavior depends on
them. Test request isolation with distinct users or tenants when SSR state is
in scope. An owner-root test cannot establish these browser or server contracts.

## Record evidence at the scope it supports

Report the exact major and patch, renderer/compiler, test export conditions,
command, source revision, and result. Distinguish source inspection, reactive
unit proof, compiled component execution, real browser interaction, SSR,
hydration, and deployed-adapter behavior. Mark a blocked or unrun layer explicitly.
Do not describe an example as tested merely because this document recommends a
test for it.

The official [Solid 2 testing guide](https://docs.solidjs.com/guides/testing/)
and [migration checks](https://docs.solidjs.com/migration/from-solid-1/#update-tests)
were reviewed on 2026-12-07. Recheck the selected test adapter's compatibility
before upgrading a project. The existing repository's runner remains the owner
unless changing it is part of the task.
