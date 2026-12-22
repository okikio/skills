---
title: Use flatMap to Map and Filter in One Pass
impact: LOW-MEDIUM
impactDescription: eliminates intermediate array
tags: javascript, arrays, flatMap, filter, performance
---

## Combine mapping and filtering without changing the contract

Use `flatMap` when zero-or-one output values explain the transformation clearly.
It can avoid a large intermediate mapped array, but each callback may still
allocate a small array. Measure before promising a speedup. Keep the predicate
identical: `filter(Boolean)` removes empty strings as well as null values.

This fragment assumes validated users with Boolean `isActive` and string `name`
fields. The original operation removes inactive users and empty names.

```ts example=fragment
const names = users
  .map((user) => user.isActive ? user.name : null)
  .filter(Boolean);
```

The equivalent `flatMap` keeps the empty-name rule. If empty names should be
valid, change and document that policy separately from the iteration refactor.

```ts example=fragment
const names = users.flatMap((user) =>
  user.isActive && user.name !== "" ? [user.name] : []
);
```

For parsing, define what counts as valid before choosing the loop. `parseInt`
accepts a numeric prefix such as `12px`; it is not full-string numeric validation.
Use the owning schema or parser for external values, and test zero, empty input,
whitespace, invalid suffixes and values at the accepted limits.
