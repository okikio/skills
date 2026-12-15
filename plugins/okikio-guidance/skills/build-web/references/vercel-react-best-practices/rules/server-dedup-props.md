---
title: Avoid Duplicate Serialization in RSC Props
impact: LOW
impactDescription: reduces network payload by avoiding duplicate serialization
tags: server, rsc, serialization, props, client-components
---

## Avoid redundant client data without widening disclosure

Pass the smallest authorized projection needed by the client. Read
[serialization](server-serialization.md) before moving a transform across the
server/client handoff. The data the browser needs matters more than preserving
object identity for a possible serialization optimization.

If the client already needs the full list and sorting is cheap, send one list and
sort locally. If it only needs sorted or filtered items, send that projection.
Never send hidden records merely so the client can filter them out.

This Client Component fragment assumes a validated list of public display names.
The server passes that one list; transport and route imports are omitted.

```tsx example=fragment
"use client";

/** Presents a public list in display order without mutating the supplied array. */
function Names({ names }: {
  /** Public names the browser is allowed to receive, in source order. */
  names: readonly string[];
}) {
  const sorted = names.toSorted();
  return <ul>{sorted.map((name, index) => <li key={index}>{name}</li>)}</ul>;
}
```

This display-only list has no per-row state or actions; a real entity list needs
stable domain IDs. Use the project's supported nonmutating sort when `toSorted`
is outside the browser policy.

RSC serialization can reuse object references, while fresh arrays and objects
may add payload structure. Exact wire bytes depend on the renderer and data.
Inspect the emitted response before claiming a count or percentage. Avoid
creating redundant projections when the consumer needs neither; do not move an
expensive or confidential transform to the browser just to save one reference.
