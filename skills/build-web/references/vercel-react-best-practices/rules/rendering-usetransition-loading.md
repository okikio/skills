---
title: Track Transition Work and Request Ownership
impact: LOW
impactDescription: reduces re-renders and improves code clarity
tags: rendering, transitions, useTransition, loading, state
---

## Track transition work without hiding request ownership

React `useTransition` exposes pending state for an Action and marks updates as
non-urgent. It does not cancel fetches or order their responses. Keep controlled
input updates urgent. Read [deferred rendering](rerender-use-deferred-value.md)
when the expensive work is rendering an existing value rather than fetching.

This React 19 fragment submits one search at a time. It assumes the application's
`findResults` promise and `Results` renderer; their imports and validated result
schema are omitted. An exclusive submit avoids overlapping request ordering.
A type-ahead flow instead needs cancellation and a request identity guard.

```tsx example=fragment
import { useId, useRef, useState, useTransition } from "react";

/** Submits one search at a time and keeps text entry responsive during the request. */
function Search() {
  const inputId = useId();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  // Prevent a second submit before React commits the pending button state.
  const active = useRef(false);

  /** Owns the request; React owns the pending indicator and deferred result render. */
  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (active.current) return;
    active.current = true;
    setError(null);
    startTransition(async () => {
      try {
        const next = await findResults(query);
        // Updates after await need a new transition scope in this React API.
        startTransition(() => setResults(next));
      } catch {
        setError("Search failed. Try again.");
      } finally {
        active.current = false;
      }
    });
  }

  return (
    <form onSubmit={submit}>
      <label htmlFor={inputId}>Search catalog</label>
      <input id={inputId} value={query} onChange={(event) => setQuery(event.currentTarget.value)} />
      <button type="submit" disabled={pending}>Search</button>
      <p role="status">{pending ? "Searching…" : ""}</p>
      {error && <p role="alert">{error}</p>}
      <Results items={results} />
    </form>
  );
}
```

A route/query owner is usually the better place for fetch cancellation, cache
identity and navigation cleanup. Manual pending state can also be correct when
it models that owner's lifecycle. Choose the API by behavior, then test failures,
repeated submissions and route departure; fewer state variables alone prove no
performance improvement.

Reference: [React useTransition](https://react.dev/reference/react/useTransition).
