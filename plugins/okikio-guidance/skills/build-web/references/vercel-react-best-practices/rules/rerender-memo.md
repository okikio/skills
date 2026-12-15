---
title: Extract to Memoized Components
impact: MEDIUM
impactDescription: enables early returns
tags: rerender, memo, useMemo, optimization
---

## Extract to Memoized Components

Extract expensive work into memoized components to enable early returns before computation.

**Incorrect (computes avatar even when loading):**

```tsx example=counterexample
function Profile({ user, loading }: Props) {
  const avatar = useMemo(() => {
    const id = computeAvatarId(user)
    return <Avatar id={id} />
  }, [user])

  if (loading) return <Skeleton />
  return <div>{avatar}</div>
}
```

**Correct (do not mount the expensive child while loading):** This fragment
omits the application `User`, `Avatar`, `Skeleton` and `computeAvatarId`.
The computation must be pure, and user data must be replaced rather than mutated
in place for reference-based memoization to be useful.

```tsx example=fragment
import { memo } from "react";

/** Compute the avatar only when this child renders with changed user data. */
const UserAvatar = memo(function UserAvatar({ user }: {
  /** Immutable user snapshot used by the avatar calculation. */
  user: User;
}) {
  const id = computeAvatarId(user);
  return <Avatar id={id} />;
});

/** Delay mounting the expensive avatar until profile data is ready. */
function Profile({ user, loading }: {
  /** Immutable profile snapshot available to the child when loading ends. */
  user: User;
  /** Whether the owner is still preparing the profile. */
  loading: boolean;
}) {
  if (loading) return <Skeleton />;
  return <UserAvatar user={user} />;
}
```

Extracting the child permits the early return without conditional Hooks.
`memo` is optional and should address a measured repeat cost. React Compiler
can provide automatic memoization when configured; do not assume every project
or component is compiled.

Reference: [React memo](https://react.dev/reference/react/memo).
