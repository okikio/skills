# Compose native framework primitives

Choose semantic regions and state ownership before syntax. React, Solid and Astro share some JSX-like forms but retain different runtime and lifecycle contracts.

[Software quality](../../../../guides/software-quality.md) owns shared obligations. This task index
selects the detailed owner; read the relevant chapter before changing its
contract. Preserve current project choices and verify version-sensitive APIs.

| Decision | Read |
| --- | --- |
| Semantic regions, state ownership, API shape, framework selection and final checks. | [Define the framework-neutral composition contract](composition/model.md) |
| Compound components, context, native semantics and stable component identity. | [Compose React regions with explicit state](composition/react.md) |
| The existing Solid 1-style compound example with signals, accessors, control flow and Dynamic. | [Compose Solid regions through accessors](composition/solid.md) |
| Server-first regions, slots, named content and selective client hydration. | [Compose Astro slots and narrow islands](composition/astro.md) |

## Read adjacent owners when the contract crosses them

Read the [composition contract](composition/model.md) first and select the actual renderer
through [renderer guidance](../renderers.md). Do not transfer one framework's
render cycle, context or cleanup rules to another framework.

The retained Solid composition example uses Solid 1 conventions. Start with the
[Solid major selector](../solid/README.md) for Solid 2 or a migration task.
