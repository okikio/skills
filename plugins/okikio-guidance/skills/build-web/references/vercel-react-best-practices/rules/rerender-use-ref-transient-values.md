---
title: Use useRef for Transient Values
impact: MEDIUM
impactDescription: avoids unnecessary re-renders on frequent updates
tags: rerender, useref, state, performance
---

## Use useRef for Transient Values

When a value changes frequently and you don't want a re-render on every update (e.g., mouse trackers, intervals, transient flags), store it in `useRef` instead of `useState`. Keep component state for UI; use refs for temporary DOM-adjacent values. Updating a ref does not trigger a re-render.

**Incorrect (renders every update):**

```tsx example=counterexample
function Tracker() {
  const [lastX, setLastX] = useState(0)

  useEffect(() => {
    const onMove = (e: MouseEvent) => setLastX(e.clientX)
    window.addEventListener('mousemove', onMove)
    return () => window.removeEventListener('mousemove', onMove)
  }, [])

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: lastX,
        width: 8,
        height: 8,
        background: 'black',
      }}
    />
  )
}
```

**Keep visual-only pointer samples outside React state:** This example owns
one animation frame and one DOM transform. It is decoration, so it is hidden
from assistive technology and cannot intercept input. The effect cleans up its
listener and queued frame. CSS hides the decoration for reduced motion.

```tsx
import { useEffect, useRef } from "react";

/** Move a decorative marker without rerendering the component per event. */
function Tracker() {
  const dot = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let latestX = 0;
    let frame: number | null = null;

    /** Commit the most recent sample once per scheduled animation frame. */
    const paint = () => {
      frame = null;
      if (dot.current) dot.current.style.transform = `translateX(${latestX}px)`;
    };

    /** Replace a stale pointer sample and schedule at most one paint. */
    const move = (event: PointerEvent) => {
      latestX = event.clientX;
      frame ??= requestAnimationFrame(paint);
    };

    window.addEventListener("pointermove", move, { passive: true });
    return () => {
      window.removeEventListener("pointermove", move);
      if (frame !== null) cancelAnimationFrame(frame);
    };
  }, []);

  return <div ref={dot} className="pointer-marker" aria-hidden="true" />;
}
```

The visual default is hidden. Apply the decoration only on a fine pointer with
no reduced-motion preference, and keep the transform under the effect's ownership.

```css
.pointer-marker {
  display: none;
  position: fixed;
  inset: 0 auto auto 0;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: currentColor;
  pointer-events: none;
}

@media (pointer: fine) and (prefers-reduced-motion: no-preference) {
  .pointer-marker { display: block; }
}
```

Use state when a change should affect rendered content or accessibility. Refs
are not an alternate state store to read during rendering.
