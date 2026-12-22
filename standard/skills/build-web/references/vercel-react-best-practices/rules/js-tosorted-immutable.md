---
title: Use toSorted() Instead of sort() for Immutability
impact: MEDIUM-HIGH
impactDescription: prevents mutation bugs in React state
tags: javascript, arrays, immutability, react, state, mutation
---

## Sort a copy of React state or props

`sort()` changes its input array. React treats props and state as read-only
snapshots, so use `toSorted()` or copy the array before sorting. Memoization can
avoid repeated work but cannot make a mutating operation safe.

The counterexample changes the caller's `users` array during rendering:

```tsx example=counterexample
function UserList({ users }: { users: UserType[] }) {
  const sorted = users.sort((a, b) => a.name.localeCompare(b.name))
  return <ul>{sorted.map((user) => <li key={user.id}>{user.name}</li>)}</ul>
}
```

The corrected component sorts a new array. It uses stable user IDs for list
identity. The application supplies the locale so ordering has an explicit owner.

```tsx
/** Display data already accepted by the application's data owner. */
type UserType = {
  /** Stable identity used as the React key when display order changes. */
  id: string
  /** Display name sorted under the caller's selected locale. */
  name: string
}

/** Render names in locale order without changing the caller's array. */
function UserList({ users, locale }: {
  /** Borrowed records; the component must not mutate the array or its members. */
  users: readonly UserType[]
  /** Application-selected locale used for display ordering. */
  locale: string
}) {
  const sorted = users.toSorted((a, b) => a.name.localeCompare(b.name, locale))
  return <ul>{sorted.map((user) => <li key={user.id}>{user.name}</li>)}</ul>
}
```

`toSorted()` copies the array, not the objects inside it. Mutating a user object
would still change shared data. For server-rendered output, use compatible
locale data on both hosts or pass an established display order to the client.

Check the actual runtime's `toSorted` support. An older runtime can sort a copy
with the same comparator:

```ts
const sorted = [...users].sort((a, b) => a.name.localeCompare(b.name, locale))
```

Other copying array operations include `toReversed()`, `toSpliced()` and `with()`.
Choose them for their exact behavior and runtime support, not as a universal
immutability guarantee. Test the original array and object identities, reordering
and stable keys; use memoization only when measurement justifies it.

Sources: [React array updates](https://react.dev/learn/updating-arrays-in-state)
and [ECMAScript toSorted](https://tc39.es/ecma262/multipage/indexed-collections.html#sec-array.prototype.tosorted).
