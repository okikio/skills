---
title: Read Current Values in Effect Callbacks
impact: LOW
impactDescription: avoids restarting an effect for a non-reactive callback
tags: advanced, hooks, useEffectEvent, optimization
---

## Read Current Values in Effect Callbacks

Use `useEffectEvent` when an effect needs the latest callback but a callback
change should not restart the effect. The returned function is not a stable
callback identity. Call it only from the effect or a subscription it creates,
and keep actual synchronization inputs in the dependency list.

Here the query controls a debounce timer. Replacing `onSearch` should not
restart that timer, but the timer should call the current handler. The first
mount also schedules the initial empty query; change that policy explicitly
if the product should search only after user input.

```tsx
import { useEffect, useEffectEvent, useId, useState } from "react";

/** Debounce a query while leaving request ownership with the caller. */
function SearchInput({ onSearch }: {
  /** Receive the current query; own request cancellation and failure state. */
  onSearch: (query: string) => void;
}) {
  const id = useId();
  const [query, setQuery] = useState("");
  const search = useEffectEvent(onSearch);

  useEffect(() => {
    const timer = setTimeout(() => search(query), 300);
    return () => clearTimeout(timer);
  }, [query]);

  return (
    <label htmlFor={id}>
      Search
      <input id={id} value={query} onChange={(event) => setQuery(event.target.value)} />
    </label>
  );
}
```

The 300 ms delay is an example product choice. It does not cancel a request
that already started. Read the [React Effect Event contract](https://react.dev/reference/react/useEffectEvent)
and [request lifecycle guidance](../../prior-delivery/react/lifecycle.md)
before composing this with a remote search.
