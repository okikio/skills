---
title: Early Return from Functions
impact: LOW-MEDIUM
impactDescription: avoids unnecessary computation
tags: javascript, functions, optimization, early-return
---

## Return when the requested result is known

Return early when the contract needs only the first failure. A form that must
show every field error needs an accumulated result instead. Changing from the
last error to the first error is a behavior change, not a performance-only edit.

This counterexample continues through all users and replaces an earlier error
with a later one. It violates a first-error contract:

```ts example=counterexample
function validate(users: readonly UserType[]) {
  let error: string | undefined
  for (const user of users) {
    if (!user.email) error = 'Email required'
    if (!user.name) error = 'Name required'
  }
  return error === undefined ? { valid: true } : { valid: false, error }
}
```

The corrected example returns the first missing field in input order. Email
precedes name within one user. These local types describe an illustrative form;
checking required fields does not validate email syntax or untrusted transport.

```ts
/** Form fields whose presence is checked before this example submits a user. */
type UserType = {
  /** Email text; undefined and the empty string both mean missing. */
  email?: string
  /** Display name; undefined and the empty string both mean missing. */
  name?: string
}

/** Either all required fields are present or one first-error message is available. */
type ResultType = {
  /** Every user has the two required fields. */
  valid: true
} | {
  /** Submission must stop until the reported field is supplied. */
  valid: false
  /** First missing field in user order, with email checked before name. */
  error: string
}

/** Check required fields without visiting users after the first failure. */
function validate(users: readonly UserType[]): ResultType {
  for (const user of users) {
    if (!user.email) return { valid: false, error: 'Email required' }
    if (!user.name) return { valid: false, error: 'Name required' }
  }
  return { valid: true }
}
```

Test empty input, a missing email, a missing name and several users with different
failures. Preserve the caller's error-order contract before measuring the work
saved. Read [array comparison](js-length-check-first.md) when an early decision
also depends on input size.
