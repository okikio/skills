---
title: Minimize Serialization at RSC Boundaries
impact: HIGH
impactDescription: reduces data transfer size
tags: server, rsc, serialization, props
---

## Send the fields the client is allowed to use

React Server Components serialize supported values across the client handoff.
Private fields can leak even when the client never displays them. Build a
validated public projection before serialization and measure the response when
payload size matters. Read [redundant props](server-dedup-props.md) for identity
and transform tradeoffs.

The server module fragment assumes `fetchProfile` has already checked viewer
authority. `Profile` is the separately defined Client Component below; imports
are omitted because the application's public module paths are project-owned.

```tsx example=fragment
/** Loads an authorized record and sends only the display field this view needs. */
async function Page() {
  const profile = await fetchProfile();
  return <Profile name={profile.name} />;
}
```

Place the directive at the beginning of the separate client module. A directive
in the middle of a mixed server/client example does not create a module split.

```tsx
"use client";

/** Displays the public profile name without receiving the private record. */
export function Profile({ name }: {
  /** Display name approved for this viewer and surface. */
  name: string;
}) {
  return <p>{name}</p>;
}
```

If the view needs no client behavior, keep it on the server instead. Check the
serialized payload, not only rendered text, when verifying that private fields
are absent.

Reference: [React use client](https://react.dev/reference/rsc/use-client).
