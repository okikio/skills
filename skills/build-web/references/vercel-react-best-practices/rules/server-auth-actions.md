---
title: Authenticate Server Actions Like API Routes
impact: CRITICAL
impactDescription: prevents unauthorized access to server mutations
tags: server, server-actions, authentication, security, authorization
---

## Authenticate Server Actions Like API Routes

**Impact: CRITICAL (prevents unauthorized access to server mutations)**

Server Actions (functions with `"use server"`) are exposed as public endpoints, just like API routes. Always verify authentication and authorization **inside** each Server Action; do not rely solely on middleware, layout guards, or page-level checks, as Server Actions can be invoked directly.

Next.js requires the action to enforce whether the current user may perform its mutation.

**Incorrect (no authentication check):**

```typescript example=counterexample
'use server'

export async function deleteUser(userId: string) {
  // Anyone can call this! No auth check
  await db.user.delete({ where: { id: userId } })
  return { success: true }
}
```

**Authenticate, validate and authorize inside the action:** This Next.js
fragment omits the project's session and database adapters. Resolve their real
public package exports; do not copy an arbitrary relative import or invent an
authentication helper. The session adapter verifies a current authenticated
session, and the database adapter applies the application's tenant and write
policy before updating the account.

```ts example=fragment
"use server";

import { z } from "zod";

/** Untrusted fields accepted by the profile-name operation. */
const ProfileSchema = z.object({
  /** Display name after surrounding whitespace is removed. */
  name: z.string().trim().min(1).max(100),
});

/** Change the signed-in account's display name after validating the input. */
export async function updateProfile(input: unknown) {
  const session = await verifySession();
  if (!session) throw new Error("Authentication required.");

  const profile = ProfileSchema.parse(input);
  await db.user.update({
    where: { id: session.user.id },
    data: { name: profile.name },
  });
  return { success: true };
}
```

The target account comes from the verified session. A command that updates
another account needs a separate explicit permission check and tenant scope.
Do not treat the ability to render a button as permission to execute its action.
Email changes require their own verification and session policy; this example
intentionally changes only a display name.

Handle expected validation and authorization failures through the project's
public error contract. Do not expose database errors or private account data.

Reference: [Next.js authentication](https://nextjs.org/docs/app/guides/authentication).
