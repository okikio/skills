---
title: Avoid Layout Thrashing
impact: MEDIUM
impactDescription: reduces repeated synchronous layout work when reads follow writes
tags: javascript, dom, css, performance, reflow, layout-thrashing
---

## Keep layout reads and style writes in deliberate phases

A geometry read after a layout-affecting DOM or style change can force the
browser to calculate layout synchronously. Repeating that sequence in a loop
can make a frame expensive. A style read does not always force layout; the
property, document state and browser determine the work.

This counterexample asks for geometry between successive size changes:

```ts example=counterexample
function resize(element: HTMLElement) {
  element.style.width = '100px'
  const width = element.offsetWidth
  element.style.height = '200px'
  const height = element.offsetHeight
  return { width, height }
}
```

When the caller needs the final geometry, apply related writes together and
measure afterward. This can still force layout once; it does not promise a
layout-free update.

```ts
/** Apply the example dimensions, then return their resulting border-box geometry. */
function resize(element: HTMLElement): DOMRect {
  element.style.width = '100px'
  element.style.height = '200px'
  return element.getBoundingClientRect()
}
```

When measurements describe the old state, collect them before the writes. For
several elements, collect all required old measurements before changing any of
them. Do not move a read across a write if that changes which state it measures.

Use a CSS class when the state can be expressed declaratively. The class owns
these example dimensions and colors:

```css
.highlighted-box {
  width: 100px;
  height: 200px;
  background-color: blue;
  border: 1px solid black;
}
```

This React component selects the class during rendering. It needs no effect or
geometry read for that state change:

```tsx
/** Show the selected visual state without an imperative measurement effect. */
function Box({ highlighted }: {
  /** Apply the application's highlighted-box presentation while true. */
  highlighted: boolean
}) {
  return <div className={highlighted ? 'highlighted-box' : undefined}>Content</div>
}
```

Classes can make ownership clearer, but a class change can still invalidate
layout. A requestAnimationFrame callback also does not make a write followed by
a geometry read free. Inspect the actual browser trace before claiming fewer
layout passes or a faster interaction. A DOM emulator cannot establish layout
cost. See [Chrome's forced-reflow guidance](https://developer.chrome.com/docs/performance/insights/forced-reflow).
