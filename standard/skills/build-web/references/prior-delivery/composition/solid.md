# Compose Solid regions through accessors

A Solid 1 compound example with signals, accessors and owner-scoped regions.

Read the [guide index](../composition.md) to select adjacent decisions. The
[shared quality contract](../../../../../guides/software-quality.md) owns common engineering obligations.
Use the target project's current instructions and selected tools.

Read the [composition contract](model.md) first and select the actual renderer
through [renderer guidance](../../renderers.md). Do not transfer one framework's
render cycle, context or cleanup rules to another framework.

This retained worked example uses Solid 1 conventions. Read the
[Solid major selector](../../solid/README.md) before applying it. Use the Solid 2
route for that major's context, store, async and lifecycle contracts.

## Solid regions keep reactive access live

Solid composition looks like React at the JSX surface, but the reactivity model
is different. A Solid component function runs once. Reactive reads inside JSX,
`createMemo`, `createEffect`, resources, stores, and control-flow components are
what update later.

The context contract should expose signals as **accessors** and actions as
functions. Do not convert signals into stale values while composing children.
The fragment assumes validated `Product` and `ProductVariant` types from the
application catalog. A provider owns one product identity. Recreate it when that
identity changes; a refreshed record for the same product keeps its selection.
If variants disappear, define whether the UI clears selection or asks the user
to choose again before submitting.

```tsx example=fragment
import {
  For, Show, createContext, createMemo, createSignal, splitProps, useContext,
  type Accessor, type JSX, type Setter,
} from "solid-js";

/** Live product and selection state shared by this card's regions. */
interface CardContext {
  /** Current validated product; the owning card keeps its product identity. */
  product: Accessor<Product>;
  /** Selected variant ID, initially the product default. */
  selectedId: Accessor<string | null>;
  /** Changes selection within this product's available variants. */
  select: Setter<string | null>;
  /** Matching variant, or undefined when no variant is selected. */
  selected: Accessor<ProductVariant | undefined>;
}

/** Context is local to each provider; no product state is stored at module scope. */
const Context = createContext<CardContext>();

/** Reads the nearest card owner and rejects a region rendered without it. */
function useCard() {
  const card = useContext(Context);
  if (!card) throw new Error("ProductCard regions require ProductCard.Provider");
  return card;
}

/** Owns selection for one product identity until the provider is disposed. */
function Provider(props: {
  /** Validated product; remount this provider when switching to another product. */
  product: Product;
  /** Regions that share this provider's selection and live product. */
  children: JSX.Element;
}) {
  const [selectedId, select] = createSignal<string | null>(props.product.defaultVariantId);
  /** Preserves reactive reads when the current product record refreshes. */
  const product = () => props.product;
  const selected = createMemo(() =>
    product().variants.find((variant) => variant.id === selectedId())
  );
  return (
    <Context.Provider value={{ product, selectedId, select, selected }}>
      {props.children}
    </Context.Provider>
  );
}

/** Gives the card an article region and forwards native article attributes. */
function Root(props: JSX.IntrinsicElements["article"]) {
  const [local, rest] = splitProps(props, ["children", "class"]);
  return (
    <article class={["product-card", local.class].filter(Boolean).join(" ")} {...rest}>
      {local.children}
    </article>
  );
}

/** Displays the current product name through a tracked context accessor. */
function Title() {
  const card = useCard();
  return <h2>{card.product().name}</h2>;
}

/** Keeps each variant's button identity while its product list changes. */
function Variants() {
  const card = useCard();
  return (
    <Show when={card.product().variants.length > 0}>
      <ul>
        <For each={card.product().variants}>
          {(variant) => (
            <li>
              <button
                type="button"
                aria-pressed={card.selectedId() === variant.id}
                onClick={() => card.select(variant.id)}
              >
                {variant.name}
              </button>
            </li>
          )}
        </For>
      </ul>
    </Show>
  );
}

/** Renders caller-supplied actions without resolving children ahead of their owner. */
function Actions(props: {
  /** Action controls that consume this product's current selection. */
  children: JSX.Element;
}) {
  return <footer class="product-card__actions">{props.children}</footer>;
}

/** Composable card regions; each stateful region requires the matching provider. */
export const ProductCard = { Provider, Root, Title, Variants, Actions };
```

Usage:

```tsx
<ProductCard.Provider product={product}>
  <ProductCard.Root>
    <ProductCard.Title />
    <ProductCard.Variants />
    <ProductCard.Actions>
      <AddToCart productId={product.id} />
    </ProductCard.Actions>
  </ProductCard.Root>
</ProductCard.Provider>
```

### Solid rules

1. **Keep signals as accessors.** Store and pass `Accessor<T>` values when the
   child should remain reactive. Read them with `value()` inside JSX, memos, or
   effects. Do not snapshot them into plain values during setup.
2. **Do not destructure reactive props into plain locals.** Use `props.foo`, an
   accessor like `() => props.foo`, or `splitProps` when separating local props
   from rest props.
3. **Use `createMemo` for expensive or shared derived values.** Do not use
   effects to write derived state that can be computed from signals.
4. **Use `<For>` for dynamic keyed collections.** Use `<Index>` when state belongs to a position. Its length may change; do
   not use it when state must follow an item through reordering.
5. **Use `<Show>` for conditional regions.** Use `keyed` intentionally when the
   child block should recreate on value changes, not only truthiness changes.
6. **Use `children()` when you need to inspect, normalize, or reuse children.**
   Normal `props.children` is fine when simply rendering children once.
7. **Choose a dynamic root only when the API needs one.** This card keeps an
   article root so native attributes remain sound. A polymorphic wrapper needs
   the selected component's props and ref types, not a generic `as` value paired
   with article-only attributes. Solid 1 provides `Dynamic` for that integration.
8. **Keep owner and lifetime scopes explicit.** Context lookup and cleanup
   are tied to Solid’s owner tree. Do not retain UI beyond the owner that created
   the signals, context, or resources it depends on.
9. **Prefer `class` and `classList` for Solid-native class composition.** Use a
   project class helper only when variant merging or Tailwind conflict handling
   actually matters.
10. **Do not apply React memo rules blindly.** Stable JSX identity and signal
    granularity matter more than `memo`, `useMemo`, or `useCallback`, which are
    React tools, not Solid tools.

