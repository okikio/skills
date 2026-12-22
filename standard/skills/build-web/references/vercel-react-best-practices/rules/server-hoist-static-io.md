---
title: Reuse Immutable Assets with Lazy Loading
impact: HIGH
impactDescription: avoids repeated file/network I/O per request
tags: server, io, performance, next.js, route-handlers, og-image
---

## Reuse immutable assets without import-time work

When every request needs the same small asset, share a bounded lazy load within
the server instance. Keep module imports safe: importing a renderer should not
start network or file work. Read [request isolation](server-no-shared-module-state.md)
before sharing any data; authenticated or tenant-specific values need another
owner and key policy.

This Node route-module example reads one bundled font on first use. The build
must include the file at the shown location. It is a fragment: the consuming
image renderer and its route are omitted because deployment asset resolution
belongs to the installed adapter.

```ts example=fragment
import { readFile } from "node:fs/promises";

/** One immutable asset per server instance; a failed read is retryable. */
let font: Promise<Buffer> | undefined;

/** Loads the bundled font on demand and shares concurrent reads in this instance. */
export function loadFont(): Promise<Buffer> {
  if (!font) {
    font = readFile(new URL("./assets/inter.ttf", import.meta.url)).catch((error) => {
      font = undefined;
      throw error;
    });
  }
  return font;
}
```

The caller awaits `loadFont()` and handles a read failure through its route's
error policy. A cold instance reads again. Multiple instances have separate
memory; this cache does not provide distributed invalidation or durability.
Do not retain a rejected promise forever unless failure is intentionally final.

For a network asset, verify the HTTP status and validate the bytes before caching.
For structured configuration, parse the external value with the owning schema.
Keep an image URL or supported encoded image input distinct from font bytes;
an arbitrary `ArrayBuffer` is not a normal HTML `img` source.

Use an explicit application setup phase when readiness requires the asset before
serving requests. Use a bounded cache or another storage owner when assets vary,
change at runtime or are too large to retain. Confirm the adapter's bundled-file
paths and runtime permissions in the production output.

References: [Node file APIs](https://nodejs.org/api/fs.html),
[Next.js ImageResponse](https://nextjs.org/docs/app/api-reference/functions/image-response).
