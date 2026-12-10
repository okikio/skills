---
title: Hydrate the Same Initial Preference Snapshot
impact: MEDIUM
impactDescription: avoids visual flicker and hydration errors
tags: rendering, ssr, hydration, localStorage, flicker
---

## Hydrate the same initial preference snapshot

The first client render must match the server HTML. Read
[hydration escape hatches](rendering-hydration-suppress-warning.md) before
suppressing a mismatch. Editing React-owned markup before hydration does not
make a mismatch correct.

When a preference must affect server-rendered content, obtain a validated server
snapshot, serialize that same value to the client, and initialize from it. The
fragment below omits the framework's cookie parser and serialization transport.
The server supplies `initialTheme` as either `light` or `dark`; the browser uses
the identical value during hydration.

```tsx example=fragment
import { useState, type ReactNode } from "react";

/** Uses one server/client snapshot, then lets this mounted owner change theme. */
function Theme({ initialTheme, children }: {
  /** Validated server preference serialized unchanged for the first client render. */
  initialTheme: "light" | "dark";
  /** Content whose initial markup does not read browser-only storage. */
  children: ReactNode;
}) {
  const [theme, setTheme] = useState(initialTheme);
  return (
    <div data-theme={theme}>
      <button type="button" onClick={() => setTheme(theme === "light" ? "dark" : "light")}>
        Use {theme === "light" ? "dark" : "light"} theme
      </button>
      {children}
    </div>
  );
}
```

Persist the user's choice through the application's preference owner if it
should survive reloads. Account for personalized HTML in the route's cache
policy. This example teaches hydration identity, not a complete theme system.

A client-only preference can load after hydration with an intentional fallback.
For a no-flash document theme, use the framework or installed theme primitive's
bootstrap contract, including CSP, allowed values and its narrowly scoped DOM
ownership. Verify raw HTML, first paint and hydration together. Never derive
server authorization from local storage or a theme bootstrap script.

Reference: [React hydrateRoot](https://react.dev/reference/react-dom/client/hydrateRoot).
