---
title: Hoist Static JSX Elements
impact: LOW
impactDescription: avoids re-creation
tags: rendering, jsx, static, optimization
---

## Hoist Static JSX Elements

Extract static JSX outside components to avoid re-creation.

**Before optimization (an ordinary component is still valid):** This counterexample illustrates element recreation, not a correctness failure. Its loading state and styles are omitted.

```tsx example=counterexample
function LoadingSkeleton() {
  return <div className="animate-pulse h-20 bg-gray-200" />
}

function Container() {
  return (
    <div>
      {loading && <LoadingSkeleton />}
    </div>
  )
}
```

**Reuse an element that has no props, context, IDs or instance-specific state:**

```tsx
/** Static loading text shared by containers; no per-instance identity. */
const loading = <p role="status">Loading results…</p>;

/** Show the static loading message while this result section is pending. */
function Results({ pending }: {
  /** Whether the section's data request is still in progress. */
  pending: boolean;
}) {
  return <div>{pending ? loading : null}</div>;
}
```

Measure before applying this to ordinary elements. A module-level constant
must not capture request data or reuse a DOM ID across instances. If React
Compiler is enabled, inspect its output and the profile before adding manual
memoization.

Reference: [React Compiler](https://react.dev/learn/react-compiler).
