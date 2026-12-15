---
title: Per-Request Deduplication with React.cache()
impact: MEDIUM
impactDescription: deduplicates within request
tags: server, cache, react-cache, deduplication
---

## Share work within a React server render

Use `cache` in React Server Components when several consumers need the same
work during a request. Create one cached function at module scope and import
that same function. This cache is invalidated between server requests; ordinary
calls outside the server component cache context do not establish deduplication.
Read [cross-request caching](server-cache-lru.md) for the separate lifetime.

This fragment assumes an application database adapter whose public query returns
only fields authorized for the current server request. Its import is omitted.

```ts example=fragment
import { cache } from "react";

/** Memoizes this request's authorized profile query by primitive record ID. */
export const getProfile = cache(async (id: string) => {
  return await db.profile.findUnique({ where: { id } });
});
```

React compares arguments with `Object.is`. Primitive IDs avoid accidental misses
caused by constructing a fresh object. If an API takes an object, the same object
reference is required for a hit. Do not change a primitive-taking function's
call site to pass an object merely to demonstrate that rule.

Cached failures are also reused for matching calls in that request. Keep
authorization and request ownership inside the established server path; a cache
does not authorize a read. Next.js fetch memoization has its own method, option
and rendering-context restrictions. Check the installed version rather than
assuming every fetch in every route handler is deduplicated.

References: [React cache](https://react.dev/reference/react/cache),
[Next.js request memoization](https://nextjs.org/docs/app/deep-dive/caching#request-memoization).
