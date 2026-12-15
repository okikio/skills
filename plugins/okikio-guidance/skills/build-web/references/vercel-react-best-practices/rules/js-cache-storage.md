---
title: Cache Storage API Calls
impact: LOW-MEDIUM
impactDescription: reduces expensive I/O
tags: javascript, localStorage, storage, caching, performance
---

## Give cached browser preferences one owner

Browser storage is synchronous and can throw. Repeated reads may justify a small
in-memory owner, but caching introduces invalidation and disposal work. Prefer
the project's existing preference utility. Read
[hydration snapshots](rendering-hydration-no-flicker.md) before exposing browser
storage to a server-rendered component.

This browser-only factory caches one validated theme key. All same-document
writes go through it. Another document's storage event, including a clear, retires
the snapshot. The caller disposes the listener with the page or application owner.

```ts
/** Supported stored theme values; an absent or invalid value uses light. */
type Theme = "light" | "dark";

/** Owns one browser theme snapshot and its cross-document invalidation listener. */
function createThemeStore() {
  let cached: Theme | undefined;
  const controller = new AbortController();

  /** Reads once until invalidated; unavailable storage falls back to light. */
  function read(): Theme {
    if (cached !== undefined) return cached;
    try {
      cached = localStorage.getItem("theme") === "dark" ? "dark" : "light";
    } catch {
      cached = "light";
    }
    return cached;
  }

  /** Updates this document immediately and reports whether persistence succeeded. */
  function write(theme: Theme): boolean {
    cached = theme;
    try {
      localStorage.setItem("theme", theme);
      return true;
    } catch {
      return false;
    }
  }

  window.addEventListener("storage", (event) => {
    if (event.key === null || event.key === "theme") cached = undefined;
  }, { signal: controller.signal });

  return {
    /** Reads the current validated snapshot; this owner does not notify React. */
    read,
    /** Changes the preference and returns the storage outcome. */
    write,
    /** Releases the cross-document listener; no calls are valid after disposal. */
    dispose: () => controller.abort(),
  };
}
```

A UI subscription adapter still needs to notify consumers when this state changes.
Do not add this factory alongside another theme owner. If independent code writes
the same key in the same document, it must explicitly invalidate or notify the
owner because the storage event does not fire in the writing document.

Cookies have different lifetime and authority rules. A storage event does not
report server-set cookies. Use the auth owner's verified session state; a cached
cookie substring is not proof of authentication. If a presentation-only cookie
needs parsing, preserve everything after its first equals sign and handle
encoding through an established parser.

References: [Storage events](https://developer.mozilla.org/en-US/docs/Web/API/Window/storage_event),
[localStorage](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage).
