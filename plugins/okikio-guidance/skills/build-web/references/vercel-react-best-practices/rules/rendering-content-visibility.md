---
title: CSS content-visibility for Long Lists
impact: HIGH
impactDescription: faster initial render
tags: rendering, css, content-visibility, long-lists
---

## CSS content-visibility for Long Lists

Apply `content-visibility: auto` to defer off-screen rendering.

**CSS:**

```css
.message-item {
  content-visibility: auto;
  contain-intrinsic-size: 0 80px;
}
```

**Example:**

```tsx
/** Renders message rows while CSS may skip offscreen layout and paint. */
function MessageList({ messages }: {
  /** Validated messages with stable IDs; data loading remains caller-owned. */
  messages: Message[];
}) {
  return (
    <div className="overflow-y-auto h-screen">
      {messages.map(msg => (
        <div key={msg.id} className="message-item">
          <Avatar user={msg.author} />
          <div>{msg.content}</div>
        </div>
      ))}
    </div>
  )
}
```

The saving depends on viewport, row dimensions and browser behavior. The DOM
and application data remain present; this is not virtualization. Measure the
actual initial render and scrolling flow. Verify focus, find-in-page, accessible
reading and changing row heights. Do not defer above-the-fold critical content.
Read [data-view ownership](https://github.com/okikio/skills/blob/c9e7840b1eb3fc38715a244ae98eac5a4880d0c5/standard/skills/build-web-apps/references/data-views.md)
before combining this with a virtualizer or chat scroller.
