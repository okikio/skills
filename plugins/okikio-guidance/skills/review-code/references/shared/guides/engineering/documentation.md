# Formatting and useful documentation

Structural formatting, public and internal comments, mental models and visuals.

Read the [guide index](../engineering-standards.md) to select adjacent decisions. The
[shared quality contract](../software-quality.md) owns common engineering obligations.
Use the target project's current instructions and selected tools.

Read [review and authority](review.md) before an engineering change. Then load
only the owners affected by the task.

## Formatting should reveal structure without adding noise

Compact does not mean one line at any cost.

The default is:

> Keep a call or short literal flat when it is easy to scan. Expand it when the vertical structure explains meaningful groups, comments, or comparisons.

Prefer:

```ts
await capture({ route, context, writer, signal });
const range = { start, end };
const kinds = ['video', 'audio', 'subtitle'] as const;
```

Expand when structure matters:

```ts
await capture({
  route,
  browser: { context, page, lease },
  archive: { writer, directory },
  analysis: { extractors, pool },
  signal,
});
```

### Local callbacks and nested functions

A tiny callback can stay where it is used.

A substantial nested function should normally become a named module-level operation when it owns:

- a state transition;
- a cleanup rule;
- a parser invariant;
- a retry policy;
- a performance-sensitive loop;
- a reusable concept;
- an independently testable unit.

Do not hide the most important function in a module inside another function merely to keep it private.

### Functional and mechanical changes stay separate

Do not mix a behavioral change with repository-wide:

- formatter churn;
- import sorting;
- whitespace cleanup;
- line-ending changes;
- generated-file refreshes unrelated to the task;
- renamed files that do not support the requested change.

Format directly changed code as required. Inspect the diff and revert unrelated mechanical changes.

Never broad-format authored Markdown unless formatting is the requested task.

## TSDoc documents public and important private behavior

Documentation depth follows semantic depth, not export visibility.

[TSDoc and comments](../../references/comments.md#what-needs-documentation) says which exported symbols need TSDoc, and when a `description` takes its place.

Important non-exported symbols also need documentation when they own non-obvious behavior:

```text
functions
classes
constants
schemas
types
interfaces
fields
state machines
parsers and scanners
lookup tables
resource owners
retry/cleanup logic
performance-sensitive loops
```

A private helper can contain the invariant that prevents data corruption. Leaving it undocumented because it is private makes the module harder to maintain, not cleaner.

### A useful TSDoc narrative

Start with the person or caller who needs the symbol, as [Connect the dots](../../references/comments.md#connect-the-dots) shows. A substantial reusable API should then answer the relevant parts of this story:

1. What does this symbol mean?
2. Why does it exist?
3. Where does it fit in the larger flow?
4. What do the important options change?
5. What does a normal caller do?
6. Which edge case changes how it must be used?
7. Who owns live resources?
8. What does cancellation stop?
9. What must be closed or disposed?
10. What grows and what limits it?
11. What can fail or remain unsupported?
12. Which invariant must future changes preserve?

Do not turn those questions into twelve boilerplate headings. Use a smooth narrative and add a heading only when the subject materially changes.

### Comments explain rules, not syntax

Weak:

```ts example=counterexample
// Write the bytes.
await writer.write(write);
```

Useful:

```ts
// Keep the explicit position because the muxer can rewrite earlier container metadata during finalization.
await writer.write(write);
```

The comment tells a maintainer what must remain true.

## Plain technical English is the normal writing style

Use direct, concrete technical English.

Formal ASD-STE100 applies only when the current task explicitly requests it.

The general writing principles still remain useful:

- define unfamiliar terms;
- use one noun for one concept;
- prefer active voice;
- state concrete effects instead of vague quality claims;
- keep sentences focused;
- avoid em dashes;
- explain background before relying on project-specific terminology.

Do not apply a mechanical word-count rule or sentence-length rule to normal documentation unless the requested style requires it.

## Documentation should build a mental model

For concept and architecture material, introduce the capability and the
problem it solves. Explain its high-level behavior, then follow one complete
example. Add options, alternatives, failure behavior, resource lifetime and
limits before the detailed implementation that depends on those concepts.

Prefer transitions over headings while the topic continues.

Distinguish:

```text
verified implementation
upstream documented behavior
inference
proposal
future work
```

A package called `convert` can still contain only request validation today. Documentation must say that if it is true.

## Choose visuals from the reader's question

Do not teach every concept with the same box-and-arrow grammar.

Examples:

| Reader question | Useful representation |
| --- | --- |
| What happens over time? | sequence diagram or lifecycle walkthrough |
| Who owns each stage? | swimlane |
| Which transitions are legal? | state machine |
| How do conditions combine? | decision table |
| Which modules depend on which? | dependency/component map |
| How does data change? | data-flow diagram |
| How do exact values compare? | table or quantitative chart |
| How does quantity move? | Sankey when width meaningfully encodes flow |

Use the least complicated representation that preserves the truth the reader needs.

Use prose or an ordered list for a simple sequence. Prefer rendered diagrams
when branching, state or ownership is easier to follow visually. Keep text
diagrams for code comments, terminals and hosts that cannot render the chosen
diagram format.

