# Select the Solid contract

Use this selector before implementing, reviewing, or diagnosing Solid code.
Identify the resolved `solid-js` major, renderer, JSX compiler, router or
metaframework, third-party peers, and browser/server test conditions. A familiar
function name does not establish compatible behavior across majors.

Read [reactivity](reactivity.md) for the shared mental model, then the installed
major's contract: [Solid 1](solid-1.md) or [Solid 2](solid-2.md). Read
[verification](verification.md) for a diagnosis or completion claim. Use
[application integrations](https://github.com/okikio/skills/blob/73258d72bdfd625b8644dc724db73f8ca5e6317c/standard/skills/build-web-apps/references/solid.md) only
when selecting primitives or changing application state ownership.

## Choose the next reference

| Decision or symptom | Read |
| --- | --- |
| Props stop updating, effects copy state, rows retain the wrong state | [Reactivity and identity](reactivity.md) |
| Existing `solid-js@1` effects, resources, stores, or browser setup | [Solid 1 contracts](solid-1.md) |
| `solid-js@2` split effects, async derivations, staged writes, or migration | [Solid 2 contracts](solid-2.md) |
| Stale canvas, repeated subscriptions, diagnostics, SSR, or hydration evidence | [Verification](verification.md) |
| Astro islands or several renderers share a route | [Renderer ownership](../renderers.md) |
| URL, remote cache, session, forms, or Solid Primitives integration | [Application integrations](https://github.com/okikio/skills/blob/73258d72bdfd625b8644dc724db73f8ca5e6317c/standard/skills/build-web-apps/references/solid.md) |
| Focus, portal dismissal, touch, or motion behavior | [Components](../components.md), [touch](../touch-interactions.md), or [motion](../motion.md) for the affected decision |

## Establish the version before copying syntax

Check the lockfile and installed exports, not only a manifest range. Record the
exact versions used for the behavior being tested. An event-listener package
at version 2 does not establish that the application uses Solid 2.

Solid 2 is a released major as of this review on 2026-12-07. The current
[official documentation](https://docs.solidjs.com/) describes Solid 2;
[the Solid 1 documentation](https://v1.solidjs.com/) describes the earlier
major. Verify release and integration status again when adopting this guidance.
An existing Solid 1 application stays on its selected major until a migration
is part of the authorized task.

For migration, establish a passing Solid 1 baseline and upgrade the runtime,
renderer, compiler, and integrations as a compatible set. Follow the official
[migration guide](https://docs.solidjs.com/migration/from-solid-1/) and test
changed scheduling, async behavior, server rendering, and hydration. A type
check cannot establish those runtime contracts.

## Keep the scope of each source clear

These focused references replace the long prior-delivery Solid instructions.
They retain the composition, identity, async recovery, native semantics, and
lifetime lessons while separating version-specific APIs. The broader web
references continue to own accessibility, motion, assets, and renderer handoffs.

The review also examined
[`lxsmnsyc/solid-skills` at `06a72d4`](https://github.com/lxsmnsyc/solid-skills/tree/06a72d4dc3058c17558fc29eb4a806d5d7fb3e45).
Its focused task guides are useful research input. Check their examples against
the installed version and primary sources. Whole-component loading wrappers,
mandatory lazy loading, and one routing layout are design choices to evaluate
against the actual user flow, rather than universal Solid requirements.
