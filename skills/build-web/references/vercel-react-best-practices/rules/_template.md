---
title: Author a React Rule
impact: MEDIUM
impactDescription: makes a rule reviewable and verifiable
tags: authoring, documentation, examples
---

## Author a React Rule

Use a concrete behavior as the title. Explain the observed problem, the owner
of the state or resource, and the conditions under which the recommendation
applies. Read the [React component contract](../../prior-delivery/react/components.md)
and the relevant state or lifecycle chapter before writing an example.

Use this document structure. The outline is text to replace, not executable code.

```text
Problem and user-visible consequence.

Runtime, version and ownership assumptions.

A clearly labeled counterexample, only if it helps explain the failure.

A correct example with useful declaration and contract-field comments.

What the example omits, how cleanup and failures work, and when to choose another approach.

Primary source links and the behavior checks used to validate the example.
```

Add `example=counterexample` to an intentionally wrong code fence and explain
its defect in the preceding paragraph. Its syntax should still parse unless
the rule specifically teaches a syntax error. Use `example=fragment` only when
the surrounding prose identifies the omitted application context. Keep the
shown declarations documented and avoid fake executable placeholders.

Impact labels are qualitative triage. Report a numerical improvement only with
its workload, environment, comparison and actual measurement. Keep code names
concise, preserve external API names, and show the exact imports or clearly
state which installed public exports the reader must supply.

Run the documentation checks, then validate the behavior the rule depends on.
A parser proves syntax; it does not prove types, accessibility, request ordering,
resource cleanup or performance.
