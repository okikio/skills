---
title: Dependency-Based Parallelization
impact: CRITICAL
impactDescription: overlaps independent work after its actual prerequisites
tags: async, parallelization, dependencies, better-all
---

## Dependency-Based Parallelization

Start independent work together and attach each dependent operation to its actual prerequisite. Prefer native promises for a small graph. If the project already uses `better-all`, its task graph can express the same dependencies; verify its installed API before adopting it.

**Incorrect (profile waits for config unnecessarily):**

```typescript example=counterexample
const [user, config] = await Promise.all([
  fetchUser(),
  fetchConfig()
])
const profile = await fetchProfile(user.id)
```

**Correct (config and profile run in parallel):**

```typescript
import { all } from 'better-all'

const { user, config, profile } = await all({
  /** Current user required by the profile request. */
  async user() { return fetchUser() },
  /** Public configuration independent of the user request. */
  async config() { return fetchConfig() },
  /** Profile starts once the user is available, without waiting for config. */
  async profile() {
    return fetchProfile((await this.$.user).id)
  }
})
```

**Alternative without extra dependencies:**

Attach the dependent operation and aggregate rejection handlers before awaiting. `Promise.all()` observes the failures but does not cancel work that has already started.

```typescript
const userPromise = fetchUser()
const profilePromise = userPromise.then(user => fetchProfile(user.id))

const [user, config, profile] = await Promise.all([
  userPromise,
  fetchConfig(),
  profilePromise
])
```

Reference: [https://github.com/shuding/better-all](https://github.com/shuding/better-all)
