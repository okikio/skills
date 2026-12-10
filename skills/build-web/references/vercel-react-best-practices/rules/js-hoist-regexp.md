---
title: Hoist RegExp Creation
impact: LOW-MEDIUM
impactDescription: avoids recreation
tags: javascript, regexp, optimization, memoization
---

## Reuse regex patterns without sharing mutable match state

A fixed non-stateful pattern can live at module scope. A query-dependent pattern
may use `useMemo` when profiling shows construction matters. Escape literal
search text before placing it in a regex; an unescaped user query changes the
pattern's meaning. Read the project's browser policy before using `RegExp.escape`.

This example uses the native `RegExp.escape` API. Use a maintained compatible
polyfill when the supported targets lack it, rather than a partial escape helper.

```tsx
import { useMemo } from "react";

/** Highlights literal query matches while preserving the original text and casing. */
function Highlighter({ text, query }: {
  /** Plain text to display; React escapes it as text. */
  text: string;
  /** Literal search text; an empty query leaves the text unchanged. */
  query: string;
}) {
  const pattern = useMemo(
    () => query ? new RegExp(`(${RegExp.escape(query)})`, "gi") : null,
    [query],
  );
  if (!pattern) return <>{text}</>;
  return <>{text.split(pattern).map((part, index) =>
    index % 2 === 1 ? <mark key={index}>{part}</mark> : part
  )}</>;
}
```

Global and sticky regexes carry mutable `lastIndex` for methods such as `test`.
Do not share such a regex across independent tests without an explicit reset.
For a repeated Boolean test, omit the global/sticky flag when it is unnecessary.

```ts
const pattern = /foo/g;
pattern.test("foo"); // true; lastIndex becomes 3.
pattern.test("foo"); // false; lastIndex resets to 0.
```

Reference: [RegExp.escape](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/RegExp/escape).
