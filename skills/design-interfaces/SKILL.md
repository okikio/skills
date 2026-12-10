---
name: design-interfaces
description: Design or review the visual hierarchy, layout, typography, density, surfaces, interaction states, and motion purpose of websites and product interfaces. Use for a new interface, redesign, design critique, dashboard, landing page, component polish, or an interface that feels unclear or generic. Compose with build-sites or build-web-apps for implementation and with build-web for shared browser contracts. Do not activate for a backend change or a frontend logic fix that leaves the design unchanged.
---

# Design interfaces

Design makes the user's next action and the system's current state legible.
Visual choices should follow the audience, task frequency, content, brand, and
interaction cost. Distinctiveness is useful when it serves that brief.

## Select the complete task

Read [applying standards](guides/applying-standards.md) to select companions and
apply conventions by purpose. If installed, `deliver-software` owns code,
tests, naming, documentation, and delivery. This skill owns visual judgment;
`build-sites` owns publishing and `build-web-apps` owns application state.
Use `build-web` when the task changes or verifies semantics, renderer, motion
execution, keyboard/focus behavior, or browser resources. Verification planning
also needs that owner even when the visible design is only a proposal. A visual review does not authorize implementation.

## Establish the brief

For an existing interface, inspect the rendered surface, representative content,
tokens, components, and the states affected by the request. Use screenshots when
available. If rendering is unavailable, distinguish code findings from visual
findings. For a new interface, infer a provisional brief from the request and
state material assumptions; do not invent a brand or business metric.

Identify the primary user action, information hierarchy, repeated interactions,
required states, responsive constraints, and existing visual language. Preserve
the user's chosen direction unless changing it is within scope.

## Make and test a design decision

1. Describe the direction in concrete terms: type hierarchy, content density,
   spacing rhythm, color roles, surfaces, and interaction feedback.
2. Explain how those choices make the task easier. A dense admin table and a
   campaign page can require different answers to the same layout question.
3. Work through realistic long content, empty/loading/error/success states,
   selected/disabled/focus states, and narrow layouts where applicable.
4. Use motion to explain continuity, origin, or feedback. Judge timing by travel,
   frequency, interruption, and user cost; no universal duration proves quality.
5. Verify rendered hierarchy, reflow, keyboard/focus, contrast, reduced motion,
   and interruption at the level affected by the change. A screenshot proves
   appearance at that state, not accessibility or lifecycle correctness.

## Read only the detail needed

- [judgment.md](references/judgment.md): choosing and reviewing hierarchy,
  density, typography, surfaces, state feedback, and motion without applying a
  stylistic checklist mechanically.
- [PRD guide](guides/prd-guide.md): when the user problem, audience, product
  scope, or success criterion needs a durable specification.
- [engineering standards](guides/engineering-standards.md): deeper code or
  documentation conventions when implementing and the delivery owner is absent.

Report a design finding as observed state, user consequence, concrete change,
and verification. Report an unrendered proposal as a proposal. Do not invent a
visual defect from a component name or claim a measured performance gain from
the CSS property chosen.
