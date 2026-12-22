---
title: Use Loop for Min/Max Instead of Sort
impact: LOW
impactDescription: one pass with no array copy or full ordering
tags: javascript, arrays, performance, sorting, algorithms
---

## Find an extreme with one pass

Use one pass when a caller needs only the oldest or newest item. Sorting produces
an ordering the caller does not need. State the empty-input and tie behavior
before replacing an existing implementation.

This counterexample copies and sorts all projects only to return the newest one:

```ts example=counterexample
function latest(projects: readonly ProjectType[]) {
  return [...projects].sort((a, b) => b.updatedAt - a.updatedAt)[0]
}
```

The following implementation keeps the first item on an equal timestamp and
returns `undefined` for empty input. The caller must supply finite timestamps;
this selection operation does not parse or validate external records.

```ts
/** Project identity and the already validated timestamp used for selection. */
type ProjectType = {
  /** Stable project identity retained in the selected original object. */
  id: string
  /** Finite update time in milliseconds since the Unix epoch. */
  updatedAt: number
}

/** Return the first newest project, or undefined when no project exists. */
function latest(projects: readonly ProjectType[]): ProjectType | undefined {
  let selected: ProjectType | undefined
  for (const project of projects) {
    if (selected === undefined || project.updatedAt > selected.updatedAt) {
      selected = project
    }
  }
  return selected
}

/** Original objects at each extreme; both values are undefined for empty input. */
type RangeType = {
  /** First project with the smallest timestamp, or undefined for empty input. */
  oldest: ProjectType | undefined
  /** First project with the largest timestamp, or undefined for empty input. */
  newest: ProjectType | undefined
}

/** Select both extremes in one pass without copying or mutating the input. */
function range(projects: readonly ProjectType[]): RangeType {
  let oldest: ProjectType | undefined
  let newest: ProjectType | undefined
  for (const project of projects) {
    if (oldest === undefined || project.updatedAt < oldest.updatedAt) oldest = project
    if (newest === undefined || project.updatedAt > newest.updatedAt) newest = project
  }
  return { oldest, newest }
}
```

Both operations visit each item once and retain a fixed number of references.
Test empty input, one item, ascending and descending timestamps, and ties.
Assert object identity as well as values so the refactor preserves its ownership
contract. If the old code selected the last tied item, migrate that behavior
explicitly instead of silently changing it.

For a small numeric array, `Math.min(...values)` and `Math.max(...values)` can be
clearer. Spreading a large array into function arguments can exceed an engine's
argument limit. There is no portable fixed count to copy into this guide; use
iteration for unbounded input. See the [ECMAScript Math.max contract](https://tc39.es/ecma262/multipage/numbers-and-dates.html#sec-math.max).
