# Keep reactive values and identity intact

Use this reference for props, derivation, composition, list identity, or a stale
read. Select [Solid 1](solid-1.md) or [Solid 2](solid-2.md) before using API
syntax. For external resources and proof of updates, continue to
[verification](verification.md). Application cache and session ownership belongs
to [application integrations](https://github.com/okikio/skills/blob/73258d72bdfd625b8644dc724db73f8ca5e6317c/standard/skills/build-web-apps/references/solid.md).

## Identify the read that must subscribe

A Solid component establishes a reactive graph when it is instantiated. State
updates notify computations that read that state in a tracked scope. They do
not rerun the component body as a React render would.

An accessor is a function that reads a current value. A reactive owner controls
the lifetime of computations and cleanup. Tracking and ownership are different:
an event callback can read current state without subscribing, and restoring an
owner does not by itself make a callback reactive.

Trace each changing input to the computation or JSX expression that consumes
it. Keep pure calculations in an accessor or memo. Use an effect when the
consumer is an external system such as a canvas, subscription, or DOM API.
Do not copy derived state into another signal merely to make it update.

This component illustrates the shared prop-access rule in **Solid 1 and Solid
2**. Compile it with the selected major's JSX integration:

```tsx
/** Displays the current subtotal without taking a setup-time prop snapshot. */
function Total(props: {
  /** Unit price in the application's minor currency unit. */
  price: number;
  /** Number of units selected by the parent. */
  quantity: number;
}) {
  return <output>{props.price * props.quantity}</output>;
}
```

Reading those props once into plain locals during setup would capture a
snapshot. When a reusable primitive needs a live value, accept an accessor and
read it in its tracked computation. When a caller deliberately supplies an
initial snapshot, name and document that contract.

Read all reactive inputs required by an async computation before its first
`await`. A later read does not become a dependency merely because the function
started in a tracked scope. Capture the source key first and keep cancellation
and stale-result handling explicit.

## Compose without hiding state or lifetime

Use props for inputs, local signals for local state, and context for values or
actions shared by descendants. Context should expose live accessors or stores,
not values captured during provider setup. Create request-sensitive state per
request or per appropriate owner; immutable module constants do not need a
new owner for every render.

Use stores for structured partial updates and signals for atomic replacement.
Avoid broad store reads when only one field controls the work. Select prop
defaults, splitting, and store setters from the major-specific reference.

Render `props.children` directly for a simple region. Use `children()` when
repeated inspection or normalization requires it. Resolving children can create
their reactive owners; keep conditional creation inside the intended branch.
Show named regions, actions, pending state, recovery, and disposal in complex
composition examples instead of hiding them behind unrelated boolean flags.

Preserve native links, buttons, forms, labels, and event semantics. Reusable
wrappers must forward the required accessibility, styling, and ref contracts.
Choose portals and dynamic roots for a concrete composition need. A portal
changes DOM placement; it does not supply modal focus, dismissal, or scroll
policy on its own.

## Choose identity by the state that must survive

| Required identity | Solid 1 | Solid 2 | Behavior to test |
| --- | --- | --- | --- |
| A row follows the same item when it moves | `<For>` | Keyed `<For>` | Sort, filter, insertion, removal, and focus |
| A position owns state while its value changes | `<Index>` | `<For keyed={false}>` | Replace values at a position and change the list length |
| Conditional content follows truthiness | `<Show>` | `<Show>` | Toggle the condition and dispose its resources |
| Conditional content must recreate for a different truthy value | `<Show keyed>` | `<Show keyed>` | Change identity without passing through false |

Position identity can be intentional even when the length changes. Do not
describe `<Index>` as requiring a fixed count or forbidding all local state.
It is unsuitable when state must follow an item to another position. Keyed
`<For>` uses item identity; a new object with the same database ID is still a
different object. Choose reconciliation or a verified keyed primitive when
fresh records must preserve item identity by a field.

Do not replace dynamic control flow with `.map()` without checking its creation
and disposal behavior. Test the row's visible state, focused input, and retained
resources, not just the order of text.

## Sources and freshness

Reviewed 2026-12-07 against official
[Solid 2 reactivity](https://docs.solidjs.com/concepts/reactivity/),
[components](https://docs.solidjs.com/concepts/components-and-jsx/), and
[list guidance](https://docs.solidjs.com/guides/lists/), with
[Solid 1 Index semantics](https://v1.solidjs.com/reference/components/index-component).
The version pages own exact imports and lifecycle APIs.
