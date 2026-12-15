---
title: Use Hydration Suppression Only for Documented Differences
impact: LOW-MEDIUM
impactDescription: avoids noisy hydration warnings for known differences
tags: rendering, hydration, ssr, nextjs
---

## Treat hydration suppression as a narrow escape hatch

Prefer an identical server/client snapshot for timestamps, locale labels and
preferences. Use stable IDs such as `useId` for component associations; random
render-time IDs are not a reason to suppress hydration errors. Read
[initial snapshot agreement](rendering-hydration-no-flicker.md) first.

Pass the displayed label with the underlying timestamp so hydration reads the
same values. This component does not reformat using a different browser locale.

```tsx
/** Displays a server-selected timestamp label without changing it during hydration. */
function Timestamp({ iso, label }: {
  /** Valid ISO timestamp used by machines and assistive tooling. */
  iso: string;
  /** Display text serialized with the same value for server and first client render. */
  label: string;
}) {
  return <time dateTime={iso}>{label}</time>;
}
```

`suppressHydrationWarning` is an escape hatch for a deliberately unavoidable
one-level difference. It silences a warning; it does not fix structural mismatch
or guarantee that React patches the mismatched text. Keep it on the exact node
owned by a documented bootstrap or third-party integration, and test that
integration's first paint, hydration and later updates. Do not apply it to a
whole page to hide unknown failures.

Reference: [React hydration differences](https://react.dev/reference/react-dom/client/hydrateRoot#suppressing-unavoidable-hydration-mismatch-errors).
