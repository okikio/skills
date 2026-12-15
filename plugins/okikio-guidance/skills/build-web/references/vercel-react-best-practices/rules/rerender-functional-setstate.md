---
title: Use Functional setState Updates
impact: MEDIUM
impactDescription: prevents stale closures and unnecessary callback recreations
tags: react, hooks, useState, useCallback, callbacks, closures
---

## Use Functional setState Updates

When updating state based on the current state value, use the functional update form of setState instead of directly referencing the state variable. This lets React apply queued updates to the current pending state. Callback identity is a separate concern.

**Incorrect (requires state as dependency):**

```tsx example=counterexample
function TodoList() {
  const [items, setItems] = useState(initialItems)

  // Callback must depend on items, recreated on every items change
  const addItems = useCallback((newItems: Item[]) => {
    setItems([...items, ...newItems])
  }, [items])  // ❌ items dependency causes recreations

  // Risk of stale closure if dependency is forgotten
  const removeItem = useCallback((id: string) => {
    setItems(items.filter(item => item.id !== id))
  }, [])  // ❌ Missing items dependency - will use stale items!

  return <ItemsEditor items={items} onAdd={addItems} onRemove={removeItem} />
}
```

The first callback is recreated every time `items` changes, which can cause child components to re-render unnecessarily. The second callback has a stale closure bug: it will always reference the initial `items` value.

**Correct (derive the next list from the state React supplies):** The fragment omits `Item`, `initialItems`, `ItemsEditor` and React imports. Each item has a stable `id`; the editor supplies the added items.

```tsx example=fragment
/** Own the list and apply queued edits to its current state. */
function TodoList() {
  const [items, setItems] = useState(initialItems)

  // Append to the pending state, so queued additions are not lost.
  const addItems = useCallback((newItems: Item[]) => {
    setItems(curr => [...curr, ...newItems])
  }, []);

  // Remove by identity without capturing an earlier list.
  const removeItem = useCallback((id: string) => {
    setItems(curr => curr.filter(item => item.id !== id))
  }, []);

  return <ItemsEditor items={items} onAdd={addItems} onRemove={removeItem} />
}
```

Functional updates remove the captured list from these callbacks. They do not
make other captured values current, remove the need for dependencies, or
prevent memory leaks. Keep updater functions pure; React may call them more
than once during development checks.

A direct update is still appropriate when the next value comes entirely from
an argument, such as `setName(nextName)`. Use `useCallback` only when stable
callback identity helps an actual consumer or measured rendering cost.

Reference: [React updating state from previous state](https://react.dev/reference/react/useState#updating-state-based-on-the-previous-state).
