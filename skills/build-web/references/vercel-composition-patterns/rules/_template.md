---
title: Author a Composition Rule
impact: MEDIUM
impactDescription: makes ownership and component contracts reviewable
tags: authoring, composition, documentation
---

## Author a Composition Rule

Start with the task the composition supports and the state that must stay
consistent. Read the [composition model](../../prior-delivery/composition/model.md)
then the renderer-specific chapter. State whether the example uses React,
Solid or Astro, and identify version-sensitive APIs.

A useful rule explains these decisions in order:

1. The actual failure, such as duplicated state or an ambiguous combination of flags.
2. The owner of state, commands, context and cleanup.
3. The smallest contract consumers need, with comments on every exposed field.
4. The named regions that compose the user flow.
5. Native HTML, keyboard, focus and failure behavior.
6. The validation that shows the composition works across its consumers.

Show a positive example that follows the collection's naming, imports and
comment standards. Explain omitted application context before a fragment.
Label an intentional negative example with `example=counterexample`; do not
leave invalid JSX in an otherwise positive example.

Keep external API names intact and link primary documentation for APIs the
rule relies on. Qualitative impact describes the decision; it is not a measured
performance claim. Run the documentation checks and the relevant type and
behavior checks before adding the rule to the resource index.
