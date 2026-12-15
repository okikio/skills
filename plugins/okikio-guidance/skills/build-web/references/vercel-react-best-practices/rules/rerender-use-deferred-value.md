---
title: Use useDeferredValue for Expensive Derived Renders
impact: MEDIUM
impactDescription: keeps input responsive during heavy computation
tags: rerender, useDeferredValue, optimization, concurrent
---

## Use useDeferredValue for Expensive Derived Renders

When user input triggers expensive computations or renders, use `useDeferredValue` to keep the input responsive. The deferred value can lag behind while React prioritizes the input update.

**Incorrect (input feels laggy while filtering):**

```tsx example=counterexample
function Search({ items }: { items: Item[] }) {
  const [query, setQuery] = useState('')
  const filtered = items.filter(item => fuzzyMatch(item, query))

  return (
    <>
      <input value={query} onChange={e => setQuery(e.target.value)} />
      <ResultsList results={filtered} />
    </>
  )
}
```

**Defer the result query and let the expensive child skip unchanged input:**
This fragment omits `Item`, `fuzzyMatch` and `ResultsList`. Keep `items`
immutable and preserve its identity while its contents are unchanged. The
matching function is pure and works on the supplied item and query.

```tsx example=fragment
import { memo, useDeferredValue, useId, useState } from "react";

/** Input to one local search result calculation. */
interface SearchProps {
  /** Immutable collection owned by the page or data layer. */
  items: readonly Item[];
}

/** Skip the urgent input render while the deferred query is unchanged. */
const Results = memo(function Results({ items, query }: SearchProps & {
  /** Query selected by React for this result render. */
  query: string;
}) {
  const filtered = items.filter((item) => fuzzyMatch(item, query));
  return <ResultsList results={filtered} />;
});

/** Update the text field immediately and mark stale results as pending. */
function Search({ items }: SearchProps) {
  const id = useId();
  const [query, setQuery] = useState("");
  const deferred = useDeferredValue(query);
  const stale = query !== deferred;

  return (
    <div>
      <label htmlFor={id}>Search</label>
      <input id={id} value={query} onChange={(event) => setQuery(event.target.value)} />
      <section aria-label="Search results" aria-busy={stale}>
        <Results items={items} query={deferred} />
      </section>
    </div>
  );
}
```

Deferral is not a debounce or an idle-time guarantee. It does not prevent one
long synchronous filter from blocking the thread. Profile the actual list;
large computations may need indexing, a worker or a smaller data window.
Memoizing only the filter does not stop an expensive result child from
rendering on the urgent update, so consider the whole render path.

Reference: [React useDeferredValue](https://react.dev/reference/react/useDeferredValue).
