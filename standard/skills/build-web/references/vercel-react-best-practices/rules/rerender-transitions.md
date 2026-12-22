---
title: Schedule Non-Urgent Rendering as a Transition
impact: MEDIUM
impactDescription: allows urgent input to take priority over result rendering
tags: rerender, transitions, startTransition, performance
---

## Schedule Non-Urgent Rendering as a Transition

Use a transition when an update can wait while direct input remains responsive.
It changes React's scheduling priority; it does not throttle events, move work
to another thread, or guarantee a cheap render. Keep controlled input values
urgent, and use a worker for a long computation that blocks JavaScript.

This fragment omits the application's `Results` component. The input reflects
each edit immediately while the results use the transition's query.

```tsx example=fragment
import { useId, useState, useTransition } from "react";

/** Keep input editing urgent while scheduling the result view separately. */
function Search() {
  const id = useId();
  const [input, setInput] = useState("");
  const [query, setQuery] = useState("");
  const [pending, startTransition] = useTransition();

  return (
    <div>
      <label htmlFor={id}>Search</label>
      <input
        id={id}
        value={input}
        onChange={(event) => {
          const value = event.target.value;
          setInput(value);
          startTransition(() => setQuery(value));
        }}
      />
      <section aria-label="Search results" aria-busy={pending}>
        <Results query={query} />
      </section>
    </div>
  );
}
```

For scroll and pointer decoration, avoid state updates for each event when CSS
or an owned animation value can express the behavior. See
[transient refs](rerender-use-ref-transient-values.md). For asynchronous work,
read [transition loading](rendering-usetransition-loading.md); a transition
alone does not cancel requests or order their results.

Reference: [React useTransition](https://react.dev/reference/react/useTransition).
