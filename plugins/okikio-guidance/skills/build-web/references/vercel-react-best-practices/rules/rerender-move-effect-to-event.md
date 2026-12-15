---
title: Put Interaction Logic in Event Handlers
impact: MEDIUM
impactDescription: avoids effect re-runs and duplicate side effects
tags: rerender, useEffect, events, side-effects, dependencies
---

## Put user-triggered work in the event path

A submit or click should invoke its action directly. Modeling the action as a
Boolean plus an Effect can replay it when unrelated dependencies change. Effects
remain appropriate for synchronizing a mounted owner with an external system.
Read [transition work](rendering-usetransition-loading.md) for pending rendering.

**Incorrect:** changing the theme can repeat a previously requested submission.
The missing adapters are illustrative application bindings.

```tsx example=counterexample
function Form() {
  const [submitted, setSubmitted] = useState(false);
  const theme = useContext(ThemeContext);
  useEffect(() => {
    if (submitted) {
      post("/api/register");
      showToast("Registered", theme);
    }
  }, [submitted, theme]);
  return <button onClick={() => setSubmitted(true)}>Submit</button>;
}
```

The corrected fragment assumes an authorized `register` adapter. It awaits the
result, observes failure and blocks duplicate local activation. The server still
owns validation, authorization and idempotency.

```tsx example=fragment
import { useRef, useState } from "react";

/** Invokes registration from the user's action and reports the actual outcome. */
function RegisterButton() {
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const active = useRef(false);

  /** Owns one local submission; the server adapter owns the durable mutation. */
  async function submit() {
    if (active.current) return;
    active.current = true;
    setPending(true);
    setMessage("");
    try {
      await register();
      setMessage("Registration complete.");
    } catch {
      setMessage("Registration failed. Try again.");
    } finally {
      active.current = false;
      setPending(false);
    }
  }

  return (
    <>
      <button type="button" disabled={pending} onClick={submit}>Register</button>
      <p role="status">{message}</p>
    </>
  );
}
```

Route departure does not undo a server mutation. Decide whether the action
continues and where its eventual result is shown. Use the existing form/mutation
owner when it already provides those behaviors.

Reference: [React event logic](https://react.dev/learn/removing-effect-dependencies#should-this-code-move-to-an-event-handler).
