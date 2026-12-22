---
title: Dynamic Imports for Heavy Components
impact: CRITICAL
impactDescription: directly affects TTI and LCP
tags: bundle, dynamic-import, code-splitting, next-dynamic
---

## Load optional heavy components on demand

Use the installed framework's lazy component mechanism for a feature absent from
the initial view. Preserve accessible loading and failure states. Read
[intent preloading](bundle-preload.md) if opening the feature still feels slow.
Do not quote a package's bundle size without measuring the current build.

This Next.js client-module fragment assumes a same-package `editor.tsx` export
with a `value` prop. Its imports and implementation are omitted. Another
workspace package must be reached through its public export or subpath.

```tsx example=fragment
"use client";

import dynamic from "next/dynamic";
import { useState } from "react";

/** Browser-only editor; loading remains visible to assistive technology. */
const Editor = dynamic(
  () => import("./editor.tsx").then((module) => module.Editor),
  { ssr: false, loading: () => <p role="status">Loading editor…</p> },
);

/** Defers the editor until the user requests editing. */
function CodePanel({ code }: {
  /** Source text already safe to disclose to the current viewer. */
  code: string;
}) {
  const [open, setOpen] = useState(false);
  return open
    ? <Editor value={code} />
    : <button type="button" onClick={() => setOpen(true)}>Edit code</button>;
}
```

Place a suitable framework error boundary around the feature so a rejected
chunk load has a recovery path. Use `ssr: false` only when browser-only behavior
requires it; it is not allowed directly in a Server Component. Inspect the
production chunks and first-open interaction before claiming an improvement.

Reference: [Next.js lazy loading](https://nextjs.org/docs/app/guides/lazy-loading).
