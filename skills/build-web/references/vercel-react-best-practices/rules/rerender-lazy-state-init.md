---
title: Use Lazy State Initialization
impact: MEDIUM
impactDescription: wasted computation on every render
tags: react, hooks, useState, performance, initialization
---

## Initialize owned state with a pure function

Pass an initializer function to `useState` when constructing initial state is
expensive. React uses its returned value for that mounted state owner. The
initializer must be pure: Strict Mode may call it twice in development, and
rendering can restart. It is not an exactly-once setup hook.

This fragment assumes `Item`, `buildIndex` and `SearchResults` from the project.
The index is an editable snapshot of `initialItems`, so its lifetime belongs to
this mounted component. A new dataset identity remounts this owner. If the index
should always follow current props, derive it instead of storing initial state.

```tsx example=fragment
import { useId, useState } from "react";

/** Searches one mounted dataset snapshot without rebuilding its initial index. */
function Search({ initialItems }: {
  /** Validated immutable items used only when this state owner is created. */
  initialItems: readonly Item[];
}) {
  const [index] = useState(() => buildIndex(initialItems));
  const [query, setQuery] = useState("");
  const id = useId();
  return (
    <>
      <label htmlFor={id}>Search items</label>
      <input id={id} value={query} onChange={(event) => setQuery(event.currentTarget.value)} />
      <SearchResults index={index} query={query} />
    </>
  );
}
```

Do not read the DOM, start subscriptions or write storage in an initializer.
For SSR, browser storage is also unavailable and a browser-only initial value
can mismatch the server. Read [hydration snapshots](rendering-hydration-no-flicker.md)
for preference initialization and validate stored data at its owner.
Cheap primitive defaults need no initializer wrapper.

Reference: [React useState](https://react.dev/reference/react/useState).
