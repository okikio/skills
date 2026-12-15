---
title: Defer Non-Critical Third-Party Libraries
impact: MEDIUM
impactDescription: loads after hydration
tags: bundle, third-party, analytics, defer
---

## Defer optional third-party UI through a client owner

Load analytics or optional widgets according to their real consent, startup and
failure requirements. Error reporting needed during startup may have a different
policy. Inspect the installed integration before replacing it. Read
[dynamic components](bundle-dynamic-imports.md) for loading behavior.

In Next.js, `ssr: false` belongs in a Client Component. This is the separate
client wrapper module; a Server Component layout can render the exported wrapper.
The consent owner decides when it mounts.

```tsx
"use client";

import dynamic from "next/dynamic";

/** Optional client analytics component; the surrounding owner controls consent. */
const Analytics = dynamic(
  () => import("@vercel/analytics/react").then((module) => module.Analytics),
  { ssr: false },
);

/** Mounts optional analytics through the installed client integration. */
export function AnalyticsClient() {
  return <Analytics />;
}
```

`ssr: false` prevents this component's server rendering. It does not promise a
particular post-hydration delay, consent state or zero main-thread cost. Verify
network activity, failure behavior and production chunk loading. Do not place
this option directly in an App Router Server Component layout.

Reference: [Next.js lazy loading](https://nextjs.org/docs/app/guides/lazy-loading).
