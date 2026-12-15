---
title: Defer Non-Critical Work with requestIdleCallback
impact: MEDIUM
impactDescription: keeps UI responsive during background tasks
tags: javascript, performance, idle, scheduling, analytics
---

## Schedule short optional work with cancellation

`requestIdleCallback` schedules work during an idle period when supported. Its
callback still runs on the main thread. Keep each piece small, and do not defer
a user-visible commit or required persistence to an idle opportunity. Read the
[resource lifetime owner](../../motion.md) when work survives a UI update.

This browser utility schedules one short synchronous task and returns its
cancellation function. The fallback is a timer, not an idle deadline. The task
owns its errors; use the application's reporting policy inside it.

```ts
/** Schedules one short optional task and lets its owner cancel before execution. */
function scheduleIdle(task: () => void): () => void {
  if (typeof window.requestIdleCallback === "function") {
    const id = window.requestIdleCallback(() => task(), { timeout: 2000 });
    return () => window.cancelIdleCallback(id);
  }
  const id = window.setTimeout(task, 1);
  return () => window.clearTimeout(id);
}
```

Call cancellation on route departure, unmount or replacement when the work is
no longer useful. It cannot interrupt a task that has already started. Retain
the `window` receiver when calling browser methods.

The timeout queues the callback after the threshold if no idle opportunity was
available; it does not guarantee completion within two seconds. Long synchronous
work still blocks. For a large collection, process bounded chunks and yield,
checking cancellation and the current idle budget between items. Expensive
individual items may need a worker rather than an idle callback.

References: [requestIdleCallback](https://developer.mozilla.org/en-US/docs/Web/API/Window/requestIdleCallback),
[cooperative scheduling specification](https://www.w3.org/TR/requestidlecallback/).
