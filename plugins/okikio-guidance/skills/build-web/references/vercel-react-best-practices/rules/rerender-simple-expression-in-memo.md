---
title: Calculate Simple Values Directly
impact: LOW-MEDIUM
impactDescription: wasted computation on every render
tags: rerender, useMemo, optimization
---

## Calculate Simple Values Directly

When an expression is simple (few logical or arithmetical operators) and has a primitive result type (boolean, number, string), do not wrap it in `useMemo`.
Calling `useMemo` and comparing hook dependencies may consume more resources than the expression itself.

**Incorrect:**

```tsx example=counterexample
function Header({ user, notifications }: Props) {
  const isLoading = useMemo(() => {
    return user.isLoading || notifications.isLoading
  }, [user.isLoading, notifications.isLoading])

  if (isLoading) return <Skeleton />
  // return some markup
}
```

**Correct:** This fragment omits the application's `Skeleton` and
`AccountLinks` components. The owner passes primitive loading flags.

```tsx example=fragment
/** Show navigation once its account and notification data are ready. */
function Header({ accountPending, notificationsPending }: {
  /** Whether account navigation data is pending. */
  accountPending: boolean;
  /** Whether the notification summary is pending. */
  notificationsPending: boolean;
}) {
  const pending = accountPending || notificationsPending;
  return pending ? <Skeleton /> : <AccountLinks />;
}
```

Memoization is useful for a measured expensive calculation or a consumer that
benefits from stable object identity. A cheap boolean expression needs neither.
