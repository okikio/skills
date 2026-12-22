---
title: Calculate Derived State During Rendering
impact: MEDIUM
impactDescription: avoids redundant renders and state drift
tags: rerender, derived-state, useEffect, state
---

## Calculate Derived State During Rendering

If a value can be computed from current props/state, do not store it in state or update it in an effect. Derive it during render to avoid extra renders and state drift. Do not set state in effects solely in response to prop changes; prefer derived values or keyed resets instead.

**Incorrect (redundant state and effect):**

```tsx example=counterexample
function Form() {
  const [firstName, setFirstName] = useState('First')
  const [lastName, setLastName] = useState('Last')
  const [fullName, setFullName] = useState('')

  useEffect(() => {
    setFullName(firstName + ' ' + lastName)
  }, [firstName, lastName])

  return <p>{fullName}</p>
}
```

**Correct (derive the displayed name from its source fields):**

```tsx
import { useId, useState } from "react";

/** Edit two name fields and derive their display value in the same render. */
function NameEditor() {
  const id = useId();
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const fullName = [firstName.trim(), lastName.trim()].filter(Boolean).join(" ");

  return (
    <div>
      <label htmlFor={`${id}-first`}>First name</label>
      <input id={`${id}-first`} value={firstName} onChange={(event) => setFirstName(event.target.value)} />
      <label htmlFor={`${id}-last`}>Last name</label>
      <input id={`${id}-last`} value={lastName} onChange={(event) => setLastName(event.target.value)} />
      <p>{fullName || "Enter your name."}</p>
    </div>
  );
}
```

This example assumes a product with separate first and last name fields;
choose fields and name order for the actual audience.

Reference: [React derived state](https://react.dev/learn/you-might-not-need-an-effect).
