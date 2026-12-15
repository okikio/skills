---
title: Build Index Maps for Repeated Lookups
impact: LOW-MEDIUM
impactDescription: avoids repeatedly scanning the same collection
tags: javascript, map, indexing, optimization, performance
---

## Index repeated lookups while preserving duplicate behavior

A map can avoid scanning the same collection for each lookup. Define uniqueness,
missing values and index lifetime first. `find` returns the first duplicate;
`new Map(entries)` keeps the last value for a duplicate key. Replacing one with
the other can change behavior even when it is faster.

This fragment assumes existing validated `Order` and `User` types. Their imports
are omitted. Missing users remain undefined, and duplicate IDs retain the first
record, matching the original `find` contract.

```ts example=fragment
/** Joins orders to the first matching user while indexing the user list once. */
function attachUsers(orders: readonly Order[], users: readonly User[]) {
  const byId = new Map<string, User>();
  for (const user of users) {
    if (!byId.has(user.id)) byId.set(user.id, user);
  }
  return orders.map((order) => ({ ...order, user: byId.get(order.userId) }));
}
```

If duplicate IDs are invalid, reject them at the input owner instead. Rebuild or
invalidate an index when the source changes. Map lookup performance is
implementation-dependent; the useful comparison is one indexing pass plus
lookups versus repeated scans. Do not report a fixed operation count from array
lengths alone.
