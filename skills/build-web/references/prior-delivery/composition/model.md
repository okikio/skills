# Define the framework-neutral composition contract

Semantic regions, state ownership, API shape, framework selection and final checks.

Read the [guide index](../composition.md) to select adjacent decisions. The
[shared quality contract](../../../../../guides/software-quality.md) owns common engineering obligations.
Use the target project's current instructions and selected tools.

Select the actual renderer
through [renderer guidance](../../renderers.md). Do not transfer one framework's
render cycle, context or cleanup rules to another framework.


## Compose Framework Primitives, Not Renderer-shaped APIs

Design the component API around **semantic regions and state ownership scopes**, then
implement those regions with the primitive that belongs to the framework.

A compositional API should answer four questions before choosing syntax:

1. What stable regions does this component expose?
2. Which regions are static structure and which are interactive?
3. Where does state live, and how do children read or update it?
4. What browser semantics must the rendered output preserve?

Do not copy a React compound-component pattern into Solid or Astro unchanged.
React, Solid, and Astro all use JSX-like syntax, but their runtime models are
not the same:

- React re-renders component functions and uses memoization, context, children,
  and stable component identity to control work.
- Solid runs component functions once, then updates fine-grained reactive reads
  through signals, memos, stores, and control-flow components.
- Astro renders server-first HTML and projects content through slots. Hydrated
  React or Solid islands should be kept as narrow as possible.

The shared rule is **composition over configuration**. The implementation must
stay native to the renderer.

Composition examples should be detailed enough to reveal ownership and lifecycle.
Do not compress a complex pattern into a tiny component tree when the important
part is where state lives, how descendants consume it, how async states recover,
or how cleanup happens. Prefer chaptered examples or staged diagrams when the
pattern crosses framework, server/client, or ownership scopes.

## Incorrect: renderer-shaped configuration API

```tsx
<ProductCard
  product={product}
  as="article"
  compact
  featured
  interactive
  showMedia
  showBadge
  showActions
  showFooter
  renderMedia={() => <ProductImage product={product} />}
  renderActions={() => <AddToCart product={product} />}
  renderFooter={() => <ShippingEstimate product={product} />}
/>
```

This API mixes layout regions, state mode, HTML element choice, interactivity,
and renderer callbacks into one component. Every new region becomes another prop
or render callback. Independent mode flags multiply possible combinations, including combinations the implementation may not support.

## Correct: named regions plus explicit state ownership scope

Start with a renderer-neutral composition contract:

```tsx
<ProductCard.Root>
  <ProductCard.Media />
  <ProductCard.Body>
    <ProductCard.Title />
    <ProductCard.Price />
  </ProductCard.Body>
  <ProductCard.Actions>
    <AddToCart />
  </ProductCard.Actions>
</ProductCard.Root>
```

Then implement that contract differently per framework.


## Cross-framework decision table

| Need | React | Solid | Astro |
| --- | --- | --- | --- |
| Static named regions | Children or named subcomponents | Children or named subcomponents | Default and named slots |
| Shared interactive state | Context provider + hooks | Context provider + signals/accessors | Hydrated island containing React/Solid provider |
| Polymorphic root element | `as`/`asChild` pattern if project supports it | Solid 1 `Dynamic`; Solid 2 `dynamic()` | Pick the element in `.astro`; avoid client hydration |
| Dynamic list region | `.map()` with stable keys | Major-specific item or position identity | Render server-side list, or island if interactive |
| Conditional region | conditional JSX | `<Show>`, `<Switch>`, `<Match>` | slot presence, frontmatter branch, or island |
| Derived values | render calculation or `useMemo` | direct derived signal or `createMemo` | frontmatter calculation or island state |
| Child inspection | Avoid unless necessary; use `React.Children` carefully | `children()` when normalizing/reusing children | `Astro.slots.has()` or `<slot />` |

## Final checklist

Before adding a prop, render callback, or boolean mode, ask:

- Is this actually a named region the caller should compose?
- Is this a structural variant that deserves an explicit wrapper component?
- Is this state shared by multiple descendants or siblings?
- Does this need client-side state, or can Astro render it statically?
- In Solid, am I preserving signals as accessors and using control-flow
  components for dynamic regions?
- In React, am I preserving stable component identity and avoiding effects for
  derived state?
- Does the rendered output still preserve native button, link, form, focus, and
  accessibility semantics?

## When not to use this pattern

Do not make every primitive a compound component. A simple `Button`, `Input`,
`Icon`, or `Text` component can use normal props. Use this rule when the
component has multiple meaningful regions, multiple variants, or shared state
that crosses visual regions.

References:

- https://react.dev/reference/react/Children
- https://react.dev/reference/react/memo
- https://react.dev/reference/react/useMemo
- https://react.dev/reference/react/useCallback
- https://docs.solidjs.com/concepts/components/basics
- https://docs.solidjs.com/concepts/components/props
- https://docs.solidjs.com/reference/component-apis/children
- https://docs.solidjs.com/concepts/control-flow/dynamic
- https://docs.solidjs.com/concepts/control-flow/list-rendering
- https://docs.solidjs.com/reference/components/show
- https://docs.astro.build/en/basics/astro-components/
- https://docs.astro.build/en/guides/framework-components/
- https://docs.astro.build/en/reference/directives-reference/
