# Composition rule categories

These categories organize the adapted composition rules. The filename prefix
is the category identifier. Imported impact labels describe qualitative
importance and do not replace the task's actual risks or evidence.

| Category | Prefix | Decision |
| --- | --- | --- |
| Component architecture | `architecture` | Define supported compositions and semantic regions without unrelated mode flags. |
| State ownership | `state` | Place shared state above its consumers and expose narrow commands and metadata. |
| Composition patterns | `patterns` | Choose children, explicit variants and render callbacks from the data each region needs. |
| React 19 APIs | `react19` | Use ref and context APIs supported by the installed React version and consumers. |

Read the [composition model](../../prior-delivery/composition/model.md) before
choosing syntax. Read [the task index](../../resources.md) for the individual
rule. React, Solid and Astro can share design goals while retaining different
execution and cleanup behavior.
