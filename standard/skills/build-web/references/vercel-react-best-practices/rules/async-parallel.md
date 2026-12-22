---
title: Promise.all() for Independent Operations
impact: CRITICAL
impactDescription: overlaps independent latency
tags: async, parallelization, promises, waterfalls
---

## Promise.all() for Independent Operations

When async operations have no interdependencies, `Promise.all()` can overlap their wait time. It still makes the same requests. Respect rate limits, memory limits and authorization dependencies; use a bounded worker pool for an unbounded collection.

**Incorrect (sequential execution, three independent waits):**

```typescript example=counterexample
const user = await fetchUser()
const posts = await fetchPosts()
const comments = await fetchComments()
```

**Correct (concurrent execution, the same three requests):**

```typescript
const [user, posts, comments] = await Promise.all([
  fetchUser(),
  fetchPosts(),
  fetchComments()
])
```

A rejected promise rejects the aggregate; it does not cancel its siblings. Use
the adapters' abort contract when canceled work should stop. Keep every promise
observed, and use `allSettled` only when partial results are part of the contract.
