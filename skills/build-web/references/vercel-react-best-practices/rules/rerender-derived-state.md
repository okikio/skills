---
title: Subscribe to Derived State
impact: MEDIUM
impactDescription: reduces re-render frequency
tags: rerender, derived-state, media-query, optimization
---

## Subscribe to Derived State

Subscribe to derived boolean state instead of continuous values to reduce re-render frequency.

**Incorrect (re-renders on every pixel change):**

```tsx example=counterexample
function Sidebar() {
  const width = useWindowWidth()  // updates continuously
  const isMobile = width < 768
  return <nav className={isMobile ? 'mobile' : 'desktop'} />
}
```

**Subscribe to the decision value:** This fragment omits the project's
`useMediaQuery` hook. It must subscribe to `MediaQueryList` changes, remove the
listener on cleanup, and provide a matching server snapshot when rendered on
the server. Reuse the existing hook rather than inventing another utility.

```tsx example=fragment
/** Choose navigation behavior from one responsive breakpoint. */
function Sidebar() {
  const compact = useMediaQuery("(width < 768px)");
  return (
    <nav aria-label="Projects" className={compact ? "compact" : "wide"}>
      <a href="/projects">All projects</a>
    </nav>
  );
}
```

Use CSS media queries when only layout changes. A JavaScript subscription is
useful when the breakpoint changes behavior that CSS cannot express.
