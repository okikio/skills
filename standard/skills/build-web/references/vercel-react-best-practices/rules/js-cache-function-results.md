---
title: Cache Repeated Function Calls
impact: MEDIUM
impactDescription: avoid redundant computation
tags: javascript, cache, memoization, performance
---

## Cache expensive pure work within a bounded owner

First reuse an existing project utility or derive the result once in the data
owner. Add memoization only when repeated computation matters. Define the key,
size limit, invalidation and lifetime. An unbounded module Map can retain private
inputs across requests and grow for the lifetime of a server process.

This utility fragment demonstrates a small owner-scoped cache for a deterministic
slug function. The caller supplies the existing project slug utility and creates
one cache for its data-processing lifetime. It is not a new authentication cache
or an instruction to write external mutable state during React render.

```ts
/** Memoizes a pure slug conversion with a bounded insertion-order eviction policy. */
function createSlugCache(convert: (text: string) => string, limit = 256) {
  if (!Number.isSafeInteger(limit) || limit < 1) {
    throw new RangeError("Cache limit must be a positive safe integer.");
  }
  const values = new Map<string, string>();

  /** Converts a name once while it remains in this owner's bounded cache. */
  return function slug(text: string): string {
    const cached = values.get(text);
    if (cached !== undefined) return cached;
    const result = convert(text);
    if (values.size >= limit) {
      const first = values.keys().next();
      if (!first.done) values.delete(first.value);
    }
    values.set(text, result);
    return result;
  };
}
```

The converter's locale and options must remain fixed for that cache. If they
change, create a new owner or include them in the key. This is insertion-order
eviction, not LRU. Use a maintained cache when richer policies are needed.
React `useMemo` can suit an instance's expensive pure derivation; server request
memoization and cross-request caches have separate contracts. See
[React cache](server-cache-react.md) and [bounded LRU](server-cache-lru.md).
