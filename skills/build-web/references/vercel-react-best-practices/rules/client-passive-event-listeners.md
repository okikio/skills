---
title: Use Passive Event Listeners for Scrolling Performance
impact: MEDIUM
impactDescription: states that an observation listener will not cancel native scrolling
tags: client, event-listeners, scrolling, performance, touch, wheel
---

## Mark observation-only scroll listeners as passive

A passive listener promises not to cancel the event's default action. Use that
option for touch or wheel observation when the application does not call
`preventDefault()`. Browser defaults vary by event and target, so state the
intended policy explicitly.

This counterexample registers a wheel observer without expressing that promise:

```ts example=counterexample
document.addEventListener('wheel', recordWheel)
```

The hook below borrows two application callbacks. It owns only its listeners and
removes them through an AbortController when dependencies change or the component
unmounts. The touch list can be empty, so it checks the first touch before use.

```tsx
import { useEffect } from 'react'

/** Observe touch X and wheel Y values without cancelling scrolling. */
function useScrollTelemetry(
  onTouch: (clientX: number) => void,
  onWheel: (deltaY: number, deltaMode: number) => void,
) {
  useEffect(() => {
    const controller = new AbortController()
    /** Forward the first touch's viewport X coordinate when a touch exists. */
    const touch = (event: TouchEvent) => {
      const first = event.touches[0]
      if (first) onTouch(first.clientX)
    }
    /** Forward the raw Y delta; its unit is defined by WheelEvent.deltaMode. */
    const wheel = (event: WheelEvent) => onWheel(event.deltaY, event.deltaMode)
    const options = { passive: true, signal: controller.signal }
    document.addEventListener('touchstart', touch, options)
    document.addEventListener('wheel', wheel, options)
    return () => controller.abort()
  }, [onTouch, onWheel])
}
```

The callbacks must stay cheap. Passive listeners can still occupy the main
thread; the option does not eliminate rendering or scheduling delays. If the
consumer needs comparable wheel distances, use the supplied `deltaMode` and normalize
under an explicit device policy instead of treating every delta as pixels.

Use a non-passive listener only when the selected gesture actually needs to
cancel native behavior. Test its keyboard and touch alternatives, listener
cleanup and real scrolling. Read [shared subscriptions](client-event-listeners.md)
when several consumers observe the same event source.

Source: [DOM event listener options](https://dom.spec.whatwg.org/#dom-addeventlisteneroptions-passive).
