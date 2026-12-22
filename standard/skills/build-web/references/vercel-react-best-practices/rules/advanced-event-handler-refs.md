---
title: Separate Subscription Identity from Event Behavior
impact: LOW
impactDescription: stable subscriptions
tags: advanced, hooks, refs, event-handlers, optimization
---

## Separate subscription identity from event behavior

A subscription often depends on a target or event type, while its callback
needs the latest committed props. Re-subscribing is correct when cheap. Use an
Effect Event when the installed React version supports it and the callback is
only called from the Effect's subscription. Read
[Effect Event dependencies](advanced-effect-event-deps.md) for the related rule.

The hook owns one browser listener for its mounted lifetime. The event name is
a real dependency; callback reads are non-reactive within the Effect Event.

```tsx
import { useEffect, useEffectEvent } from "react";

/** Subscribes to one window event and invokes the latest committed callback. */
function useWindowEvent<K extends keyof WindowEventMap>(
  event: K,
  handler: (value: WindowEventMap[K]) => void,
) {
  const onEvent = useEffectEvent(handler);
  useEffect(() => {
    /** Keeps this listener tied to the Effect instance that registered it. */
    const listener = (value: WindowEventMap[K]) => onEvent(value);
    window.addEventListener(event, listener);
    return () => window.removeEventListener(event, listener);
  }, [event]);
}
```

`useEffectEvent` does not promise a stable function identity. Do not put it in
the dependency array, pass it as an ordinary child event handler, or use it to
hide a dependency that should resubscribe. Use the compatible React hooks lint
rules. For older React, use the project's tested latest-callback utility or
accept a normal resubscription; ref timing must match the subscription contract.

Reference: [React useEffectEvent](https://react.dev/reference/react/useEffectEvent).
