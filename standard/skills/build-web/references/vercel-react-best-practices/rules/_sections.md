# React rule categories

These categories group the adapted rules by the decision they help inspect.
The filename prefix is the category identifier. Imported impact labels are
qualitative triage, not benchmark results or a universal priority order.
Choose a category from the observed user problem and actual profile.

| Category | Prefix | Decision |
| --- | --- | --- |
| Async scheduling | `async` | Remove unnecessary dependencies while preserving authorization, cancellation and error handling. |
| Bundle loading | `bundle` | Choose supported imports, optional chunks and loading triggers from measured delivery cost. |
| Server work | `server` | Own request data, serialization, caching and independent reads safely. |
| Client data | `client` | Own remote cache keys, subscriptions, persistence and browser events. |
| React updates | `rerender` | Preserve state identity and schedule or skip rendering when its actual consumers benefit. |
| Browser rendering | `rendering` | Keep hydration, resource loading, visibility, accessibility and motion behavior consistent. |
| JavaScript algorithms | `js` | Improve a measured hot path without changing duplicates, ordering, mutation or empty-input semantics. |
| Effect and startup ownership | `advanced` | Choose precise lifetimes for callbacks, subscriptions and application startup. |

Read [the task index](../../resources.md) for an individual rule and
[React guidance](../../prior-delivery/react.md) for the broader component,
state and lifecycle contract. A narrow optimization never replaces that
contract or its required behavior tests.
