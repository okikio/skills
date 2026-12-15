---
title: Schedule Independent Route Work Safely
impact: CRITICAL
impactDescription: measure the affected route and runtime
tags: api-routes, server-actions, waterfalls, parallelization
---

## Start independent route work without orphaned rejections

Overlap operations only when neither depends on the other's result or authority.
Attach failure handlers to every started promise. Read
[dependency scheduling](async-dependencies.md) for larger graphs and
[parallel operations](async-parallel.md) for cancellation limits.

The route fragment assumes application-owned `auth`, `fetchConfig` and `fetchData`
functions. Config is public and independent of identity. `auth` rejects an
unauthorized request; user data is not requested until it succeeds.

```ts example=fragment
/** Loads public configuration alongside authentication, then fetches authorized data. */
export async function GET() {
  const sessionPromise = auth();
  const configPromise = fetchConfig();
  const dataPromise = sessionPromise.then((session) => fetchData(session.user.id));
  const [config, data] = await Promise.all([configPromise, dataPromise]);
  return Response.json({ data, config });
}
```

The dependency chain observes authentication failure, and `Promise.all` observes
both branches immediately. It does not cancel sibling work after rejection.
Propagate an abort signal when the adapters support it, and map public errors
through the route's established error owner. Do not start protected reads or
writes before their authorization dependency.
