---
title: Early Length Check for Array Comparisons
impact: MEDIUM-HIGH
impactDescription: skips sorting when unequal lengths already determine the result
tags: javascript, arrays, performance, optimization, comparison
---

## Check lengths before comparing array contents

For an order-independent comparison that preserves duplicate counts, different
lengths already prove a difference. Equal lengths still require content checks.
This rule does not describe set equality, where duplicates may be irrelevant.

The counterexample both mutates the inputs and loses element boundaries by
joining them. `['a,b', 'c']` and `['a', 'b,c']` produce the same joined string:

```ts example=counterexample
function differs(left: string[], right: string[]) {
  return left.sort().join() !== right.sort().join()
}
```

The corrected comparison returns before sorting when lengths differ. Otherwise,
it sorts copies and compares each string without inventing a delimiter format.

```ts
/** Compare string multisets exactly; order is ignored, duplicates are retained. */
function differs(left: readonly string[], right: readonly string[]): boolean {
  if (left.length !== right.length) return true
  const a = left.toSorted()
  const b = right.toSorted()
  for (let index = 0; index < a.length; index++) {
    if (a[index] !== b[index]) return true
  }
  return false
}
```

The input arrays remain unchanged. The equal-length path still allocates two
copies and pays the selected engine's sorting cost; measure a real workload
before claiming an application speedup. See [immutable sorting](js-tosorted-immutable.md)
for runtime support and a fallback.

Test reordered equal values, duplicate counts, unequal lengths, empty input,
commas inside values and frozen input arrays. A length-only assertion would miss
the delimiter collision that motivated this correction.
