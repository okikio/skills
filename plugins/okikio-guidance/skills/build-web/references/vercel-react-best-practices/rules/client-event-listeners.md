---
title: Deduplicate Global Event Listeners
impact: LOW
impactDescription: shares one subscription per source key and cache owner
tags: client, swr, event-listeners, subscription
---

## Share an external subscription through its existing owner

If several components consume the same external state, reuse the application's
subscription owner. In a project that already uses SWR, `useSWRSubscription`
shares a subscription for the same key within its cache scope. Do not add a
second state library solely to remove a small number of harmless listeners.

A module-level callback set is not an equivalent ownership model. In this
counterexample, two consumers registering the same callback share one set entry;
unmounting either consumer removes the callback for both:

```ts example=counterexample
const callbacks = new Set<() => void>()
function register(callback: () => void) {
  callbacks.add(callback)
  return () => callbacks.delete(callback)
}
```

The following hook exposes the browser's online hint as shared data. It creates
one online/offline listener pair for the selected SWR cache and key. SWR owns the
subscription lifetime; aborting the local controller removes both listeners.
There is no separate global callback registry to keep in sync.

```tsx
'use client'

import useSWRSubscription from 'swr/subscription'

/** Observe the browser's connection hint; data is undefined before subscription. */
function useOnline() {
  return useSWRSubscription<boolean>('browser:online', (_key, { next }) => {
    const controller = new AbortController()
    /** Publish the current hint; it does not prove an endpoint is reachable. */
    const publish = () => next(null, navigator.onLine)
    window.addEventListener('online', publish, { signal: controller.signal })
    window.addEventListener('offline', publish, { signal: controller.signal })
    publish()
    return () => controller.abort()
  })
}

/** Display the shared hint while keeping the initial unknown state explicit. */
function Connection() {
  const { data: online } = useOnline()
  if (online === undefined) return <p>Checking connection</p>
  return <p>{online ? 'Browser reports a connection' : 'Browser reports offline'}</p>
}
```

Mount consumers under the intended cache owner and use a key unique to this
source. Separate providers can create separate subscriptions; the example does
not promise one listener pair across an entire page. Subscription setup runs on
the client, and the initial unknown state must remain consistent with server
rendering.

Keyboard shortcuts are imperative interactions. Keep them with the selected
keyboard owner, including focus, editable targets, modifier policy and cleanup.
Do not convert every keypress into render state and assume every callback runs;
updates can be batched. If a callback registry is necessary, each registration
needs its own identity and disposal, even when two callbacks are identical.

Verify multiple consumers, provider scope, callback replacement where relevant,
last-consumer cleanup and React development remounts. Keep connection hints
separate from actual request success. Source: [SWR subscription lifecycle and deduplication](https://swr.vercel.app/docs/subscription).
