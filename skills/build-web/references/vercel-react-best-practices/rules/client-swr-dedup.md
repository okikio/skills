---
title: Use SWR for Automatic Deduplication
impact: MEDIUM-HIGH
impactDescription: automatic deduplication
tags: client, swr, deduplication, data-fetching
---

## Share requests through the installed SWR cache

SWR can deduplicate equivalent requests within its cache and deduplication
window. Reuse the project's query owner rather than adding a second cache.
Read [request identity](server-cache-react.md) and the application data contract
before choosing keys. Authenticated keys and cache lifetime must account for
session or tenant changes.

This fragment omits the application's `fetchUsers` validator and `Users` renderer.
The fetcher checks HTTP status and parses the response with the owning schema.

```tsx example=fragment
import useSWR from "swr";

/** Shares the public directory query and renders distinct pending/error states. */
function UserList() {
  const { data, error, isLoading } = useSWR("/api/public/users", fetchUsers);
  if (isLoading) return <p role="status">Loading users…</p>;
  if (error) return <p role="alert">Users could not be loaded.</p>;
  return <Users items={data ?? []} />;
}
```

For data that is immutable for the cache lifetime, the official entrypoint is
`import useSWRImmutable from "swr/immutable"`. Do not label a private wrapper as
an official API. Invalidate or replace the key when the supposedly immutable
source changes.

The mutation fragment assumes `updateUser` is the application's authorized
server adapter. It reports failure locally and awaits `trigger`; a real form
also needs field errors and cache reconciliation.

```tsx example=fragment
import useSWRMutation from "swr/mutation";
import { useState } from "react";

/** Runs the update mutation and reports failures without an unhandled promise. */
function UpdateButton() {
  const { trigger, isMutating } = useSWRMutation("/api/user", updateUser);
  const [error, setError] = useState<string | null>(null);

  /** Clears a previous failure and observes the trigger's rejection. */
  async function update() {
    setError(null);
    try {
      await trigger();
    } catch {
      setError("The update failed. Try again.");
    }
  }

  return (
    <>
      <button type="button" disabled={isMutating} onClick={update}>Update</button>
      {error && <p role="alert">{error}</p>}
    </>
  );
}
```

References: [SWR](https://swr.vercel.app),
[mutation](https://swr.vercel.app/docs/mutation),
[immutable data](https://swr.vercel.app/docs/revalidation#disable-automatic-revalidations).
