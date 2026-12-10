---
title: Conditional Module Loading
impact: HIGH
impactDescription: loads large data only when needed
tags: bundle, conditional-loading, lazy-loading
---

## Load optional modules when the feature needs them

A dynamic import can defer a dependency until activation. Inspect the generated
chunks before claiming a bundle reduction: a runtime `typeof window` condition
does not itself prove that the server bundle excludes the module. Read
[analyzable paths](bundle-analyzable-paths.md) and
[intent preloading](bundle-preload.md) when choosing the loading path.

The fragment omits the application's `Frame`, `Canvas` and `Skeleton` imports.
`animation-frames.ts` is a same-package data module; use a public package subpath
when the owner is another workspace package. The data is immutable after import.

```tsx example=fragment
import { useEffect, useState } from "react";

/** Loads immutable frame data for the active player and ignores retired Effects. */
function Player({ enabled }: {
  /** Whether the caller currently wants the optional player rendered. */
  enabled: boolean;
}) {
  const [frames, setFrames] = useState<Frame[] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!enabled || frames) return;
    let active = true;
    setFailed(false);
    import("./animation-frames.ts").then(
      (module) => { if (active) setFrames(module.frames); },
      () => { if (active) setFailed(true); },
    );
    return () => { active = false; };
  }, [enabled, frames]);
  if (!enabled) return null;
  if (failed) return <p role="alert">The animation could not be loaded.</p>;
  return frames ? <Canvas frames={frames} /> : <Skeleton />;
}
```

The guard prevents a completed import from updating a retired Effect; it does
not cancel the network transfer or module evaluation. A load failure needs the
product's retry or static fallback path. Keep required content visible without
the optional renderer, and dispose the renderer's own resources on unmount.
