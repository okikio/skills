---
title: Use defer or async on Script Tags
impact: HIGH
impactDescription: eliminates render-blocking
tags: rendering, script, defer, async, performance
---

## Use defer or async on Script Tags

**Impact: HIGH (eliminates render-blocking)**

Parser-inserted external classic scripts without `defer` or `async` can block HTML parsing. Module scripts defer by default. Download scheduling and execution cost are separate: an async script can still interrupt the main thread.

- **`defer`**: Downloads in parallel, executes after HTML parsing completes, maintains execution order
- **`async`**: Downloads in parallel, executes immediately when ready, no guaranteed order

Use `defer` for scripts that depend on DOM or other scripts. Use `async` for independent scripts like analytics.

**Incorrect (blocks rendering):**

```tsx example=counterexample
/** Selects loading attributes for independent and DOM-dependent classic scripts. */
export default function Document() {
  return (
    <html lang="en">
      <head>
        <script src="https://example.com/analytics.js" />
        <script src="/scripts/utils.js" />
      </head>
      <body>{/* content */}</body>
    </html>
  )
}
```

**Correct (non-blocking):**

```tsx
/** Selects loading attributes for independent and DOM-dependent classic scripts. */
export default function Document() {
  return (
    <html lang="en">
      <head>
        {/* Independent script - use async */}
        <script src="https://example.com/analytics.js" async />
        {/* DOM-dependent script - use defer */}
        <script src="/scripts/utils.js" defer />
      </head>
      <body>{/* content */}</body>
    </html>
  )
}
```

In Next.js App Router, a truly site-wide `beforeInteractive` script belongs in
`app/layout.tsx`, not an ordinary page. Use `afterInteractive` or `lazyOnload`
for work that does not need to precede hydration. The URL below is an example
owned build asset; inspect the installed integration before adding it:

```tsx
import Script from 'next/script'

/** Places a site-wide prerequisite in the App Router root layout. */
export default function RootLayout({ children }: {
  /** Route content whose prerequisite script is required before hydration. */
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
      <Script src="/scripts/required-setup.js" strategy="beforeInteractive" />
    </html>
  )
}
```

Reference: [MDN - Script element](https://developer.mozilla.org/en-US/docs/Web/HTML/Element/script#defer)

Reference: [Next.js Script placement](https://nextjs.org/docs/messages/no-before-interactive-script-outside-document).
