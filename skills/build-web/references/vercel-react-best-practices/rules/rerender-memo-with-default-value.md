---

title: Keep Compared Default Values Stable
impact: MEDIUM
impactDescription: restores memoization by using a constant for default value
tags: rerender, memo, optimization

---

## Keep non-primitive defaults stable when consumers compare identity

A default array, object or function is created when a component actually runs.
It does not by itself invalidate that component's outer `memo` comparison:
React compares the incoming props before evaluating the default parameter.
A fresh default can instead invalidate a downstream memoized child or an Effect
dependency. Read [memoized components](rerender-memo.md) before adding memoization.

This fragment assumes a memoized `TagList` child. Its implementation is omitted.
An immutable module constant gives the absent-tags case stable identity when
the parent rerenders for another reason.

```tsx example=fragment
/** Shared empty input; neither this component nor its child may mutate it. */
const emptyTags: readonly string[] = [];

/** Supplies a stable empty tag list while forwarding explicit caller-owned lists. */
function Profile({ name, tags = emptyTags }: {
  /** Public display name shown above the tags. */
  name: string;
  /** Optional immutable tags; omission uses the shared empty list. */
  tags?: readonly string[];
}) {
  return <section><h2>{name}</h2><TagList tags={tags} /></section>;
}
```

Do not add a no-op event callback when the absence of an action should make a
control unavailable. Prefer an optional prop or explicit disabled state. A
stable default helps only when some real consumer relies on identity.

Reference: [React memo](https://react.dev/reference/react/memo).
