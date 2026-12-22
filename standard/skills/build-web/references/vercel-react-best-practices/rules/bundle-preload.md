---
title: Preload Based on User Intent
impact: MEDIUM
impactDescription: reduces perceived latency
tags: bundle, preload, user-intent, hover
---

## Preload on a useful signal of intent

Hover or focus can give an optional module time to load before activation.
Avoid loading large modules merely because the page mounted. Read
[conditional loading](bundle-conditional.md) for ownership and failure behavior.
Measure whether preloading helps the intended route without wasting requests.

The same-package module in this fragment exports an editor but performs no
resource setup on import. The actual click path loads it through the feature's
normal loading/error UI; a failed speculative preload does not replace that UI.

```tsx example=fragment
/** Starts a speculative module load; activation owns any visible failure. */
function preload() {
  void import("./editor.tsx").catch(() => {
    // A missed preload is harmless; the activation path reports load failure.
  });
}

/** Warms the editor on focus or pointer intent while preserving native activation. */
function EditorButton({ open }: {
  /** Opens the editor through its loading and error owner. */
  open: () => void;
}) {
  return (
    <button type="button" onMouseEnter={preload} onFocus={preload} onClick={open}>
      Open editor
    </button>
  );
}
```

Use the public workspace subpath for a module in another package. Importing is
not initialization: workers, subscriptions and observers need explicit startup
and teardown under the feature owner. A runtime browser guard does not establish
server bundle exclusion. Confirm the built import graph and target browser flow.
