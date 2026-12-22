---
title: Defer Await Until Needed
impact: HIGH
impactDescription: avoids blocking unused code paths
tags: async, await, conditional, optimization
---

## Defer Await Until Needed

Move `await` operations into the branches where they're actually used to avoid blocking code paths that don't need them.

**Incorrect (blocks both branches):**

```typescript example=counterexample
async function handleRequest(userId: string, skipProcessing: boolean) {
  const userData = await fetchUserData(userId)

  if (skipProcessing) {
    // Returns immediately but still waited for userData
    return { skipped: true }
  }

  // Only this branch uses userData
  return processUserData(userData)
}
```

**Correct (only starts the read when needed):** The fragment omits the application-specific fetch and processing functions.

```typescript example=fragment
/** Skip optional work before starting its remote read. */
async function processUser(userId: string, skipProcessing: boolean) {
  if (skipProcessing) {
    return { skipped: true }
  }

  const userData = await fetchUserData(userId)
  return processUserData(userData)
}
```

The fragment omits `fetchUserData` and `processUserData`. Authenticate and
authorize the request before any protected read. An early return must preserve
the required permission checks, audit effects and error contract. Do not move a
protected resource lookup ahead of authorization just to avoid a later request.

This helps when the skipped branch occurs often or the omitted operation is
expensive. Measure the actual path before changing its order.

For an asynchronous flag combined with a cheap synchronous guard, see
[Check Cheap Conditions Before Async Flags](async-cheap-condition-before-await.md).
