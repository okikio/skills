---
title: Defer State Reads to Usage Point
impact: MEDIUM
impactDescription: avoids unnecessary subscriptions
tags: rerender, searchParams, localStorage, optimization
---

## Defer State Reads to Usage Point

Don't subscribe to dynamic state (searchParams, localStorage) if you only read it inside callbacks.

**Incorrect (subscribes to all searchParams changes):**

```tsx example=counterexample
function ShareButton({ chatId }: { chatId: string }) {
  const searchParams = useSearchParams()

  const handleShare = () => {
    const ref = searchParams.get('ref')
    shareChat(chatId, { ref })
  }

  return <button onClick={handleShare}>Share</button>
}
```

**Read on demand when the URL does not affect rendered output:** This fragment
omits `shareChat`, a synchronous command that owns any asynchronous work and
failure reporting. It must validate the untrusted referral value and enforce
sharing permissions. It must not forward arbitrary URL parameters or secrets.

```tsx example=fragment
/** Share the selected chat using the referral value at activation time. */
function ShareButton({ chatId }: {
  /** Chat identifier whose sharing permissions are checked by the command. */
  chatId: string;
}) {
  /** Read current navigation state only when the user activates sharing. */
  const share = () => {
    const params = new URLSearchParams(window.location.search);
    const ref = params.get("ref");
    shareChat(chatId, { ref });
  };

  return <button type="button" onClick={share}>Share</button>;
}
```

Keep a subscription when query changes alter labels, disabled state or other
rendered behavior. This pattern does not apply to a cached router location that
intentionally differs from the browser URL during navigation.
