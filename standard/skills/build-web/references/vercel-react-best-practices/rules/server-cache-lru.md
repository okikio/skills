---
title: Cross-Request LRU Caching
impact: HIGH
impactDescription: caches across requests
tags: server, cache, lru, cross-request
---

## Bound shared caches and state their authority

A process-local LRU cache can reuse public data across requests handled by that
instance. It is separate from [React request memoization](server-cache-react.md).
Read [server isolation](server-no-shared-module-state.md) before caching any
viewer-specific result.

This fragment assumes a validated public `Country` type and a `fetchCountry`
adapter. Neither result contains private or viewer-dependent fields. The cache
holds at most 250 entries for up to five minutes from insertion.

```ts example=fragment
import { LRUCache } from "lru-cache";

/** Bounded public reference data; entries belong to this process only. */
const countries = new LRUCache<string, Country>({
  max: 250,
  ttl: 5 * 60 * 1000,
});

/** Reads public reference data, keeping the stored result immutable to callers. */
export async function getCountry(code: string): Promise<Country> {
  const cached = countries.get(code);
  if (cached !== undefined) return cached;
  const country = await fetchCountry(code);
  countries.set(code, country);
  return country;
}
```

This minimal cache does not deduplicate concurrent misses. Use the installed
cache's fetch contract or another tested request owner if that matters. Do not
mutate a returned shared object. Define invalidation when the source changes.

Warm invocations may share an instance, including in serverless deployments;
new instances have empty caches. Separate instances do not share entries. Use
an external cache only when shared consistency or reuse justifies it, with a
clear timeout, failure and invalidation policy. A user ID alone may be an
insufficient key for data that also varies by tenant, role or permissions.

Reference: [lru-cache](https://github.com/isaacs/node-lru-cache).
