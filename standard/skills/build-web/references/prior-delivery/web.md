# Preserve the web interface contract

Begin with native HTML, clear composition and the user action. Read the chapter for interaction state or presentation when the task affects those owners.

[Software quality](../../../../guides/software-quality.md) owns shared obligations. This task index
selects the detailed owner; read the relevant chapter before changing its
contract. Preserve current project choices and verify version-sensitive APIs.

| Decision | Read |
| --- | --- |
| Default stance, priorities, API examples, HTML semantics, keyboard and focus. | [Compose native web structure and interaction](web/structure.md) |
| Forms, data states, server/client hydration and shareable URL state. | [Design web state and form workflows](web/state.md) |
| Layouts, motion, media, performance, copy, localization, comments, behavior tests and review. | [Make presentation reflect the real state](web/presentation.md) |

## Read adjacent owners when the contract crosses them

Read [native structure and priority order](web/structure.md) first. Select
[the renderer owner](../renderers.md) when framework lifecycle, hydration or
reactivity matters; universal HTML guidance does not replace that contract.
