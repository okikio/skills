# Apply React interface guidance

Use these chapters when React owns the client runtime. Preserve native HTML and follow the installed React and framework versions; Solid and Astro retain their own execution models.

[Software quality](../../../../guides/software-quality.md) owns shared obligations. This task index
selects the detailed owner; read the relevant chapter before changing its
contract. Preserve current project choices and verify version-sensitive APIs.

| Decision | Read |
| --- | --- |
| Mental model, priority order, composition, compound state, stable identity and React 19 selection. | [Design React component ownership and identity](react/components.md) |
| Pure rendering, state owners, events, forms, keys, IDs and refs. | [Own React state and user interactions](react/state.md) |
| Effects, transitions, Suspense, focus, server/client contracts, styling, memoization and behavior tests. | [Verify React lifecycle and async behavior](react/lifecycle.md) |

## Read adjacent owners when the contract crosses them

Read the [React model and priority order](react/components.md) first. Apply
[universal web semantics](web.md) and select the actual framework version
before using a React-specific API or server/client pattern.
