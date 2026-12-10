# Compose React regions with explicit state

Compound components, context, native semantics and stable component identity.

Read the [guide index](../composition.md) to select adjacent decisions. The
[shared quality contract](../../../../../guides/software-quality.md) owns common engineering obligations.
Use the target project's current instructions and selected tools.

Read the [composition contract](model.md) first and select the actual renderer
through [renderer guidance](../../renderers.md). Do not transfer one framework's
render cycle, context or cleanup rules to another framework.

## React: compound components, context, and stable identity

Use React compound components when subcomponents need shared state or actions.
Keep the provider API explicit. Components that need the shared state do
not need to be visually nested inside the root frame, but they do need to be
inside the provider.
The fragment assumes validated `Product` and `ProductVariant` catalog types.
Selection is initialized once per product identity. The usage keys the provider
by product ID so switching products resets that local choice; a refresh of the
same product preserves it. Validate removed or unavailable variants before purchase.

```tsx example=fragment
import { createContext, use, useMemo, useState, type ReactNode } from "react";

/** State and operations shared by regions of one product card. */
interface CardContext {
  /** Validated product currently displayed by this provider. */
  product: Product;
  /** Variant chosen within this product, or null when no choice exists. */
  selectedId: string | null;
  /** Replaces the selected variant; the purchase flow validates availability. */
  select: (id: string) => void;
}

/** Each provider supplies its own value; no user selection lives in this module. */
const Context = createContext<CardContext | null>(null);

/** Reads the nearest product card or reports a missing composition owner. */
function useCard() {
  const card = use(Context);
  if (!card) throw new Error("ProductCard regions require ProductCard.Provider");
  return card;
}

/** Owns variant selection for one product identity. */
function Provider({ product, children }: {
  /** Validated product; key the provider by product ID when identity changes. */
  product: Product;
  /** Regions that share the product and selection state. */
  children: ReactNode;
}) {
  const [selectedId, select] = useState<string | null>(product.defaultVariantId);
  const value = useMemo(() => ({ product, selectedId, select }), [product, selectedId]);
  return <Context value={value}>{children}</Context>;
}

/** Gives composed card content a native article region. */
function Root({ children }: {
  /** Static and interactive regions supplied by the caller. */
  children: ReactNode;
}) {
  return <article className="product-card">{children}</article>;
}

/** Shows the current product name from its provider. */
function Title() {
  const { product } = useCard();
  return <h2>{product.name}</h2>;
}

/** Selects one variant and exposes the selected state to assistive technology. */
function Variant({ variant }: {
  /** Catalog variant with stable identity and authored display name. */
  variant: ProductVariant;
}) {
  const { selectedId, select } = useCard();
  return (
    <button type="button" aria-pressed={selectedId === variant.id}
      onClick={() => select(variant.id)}>
      {variant.name}
    </button>
  );
}

/** Groups caller-owned actions without taking over submission behavior. */
function Actions({ children }: {
  /** Action controls for the selected product and variant. */
  children: ReactNode;
}) {
  return <footer className="product-card__actions">{children}</footer>;
}

/** React 19 card regions sharing one explicitly mounted selection owner. */
export const ProductCard = { Provider, Root, Title, Variant, Actions };
```

Usage:

```tsx
<ProductCard.Provider key={product.id} product={product}>
  <ProductCard.Root>
    <ProductCard.Title />
    {product.variants.map((variant) => (
      <ProductCard.Variant key={variant.id} variant={variant} />
    ))}
    <ProductCard.Actions>
      <AddToCart productId={product.id} />
    </ProductCard.Actions>
  </ProductCard.Root>
</ProductCard.Provider>
```

### React rules

1. **Do not define compound subcomponents inside another component.** React sees
   a new component type on each render and remounts it, losing state, focus, and
   effects.
2. **Use context for shared component state, but keep the context value stable
   when children are memoized or expensive.** Use `useMemo` when the provider
   value would otherwise create a new object on every render.
3. **Do not store derived state in effects.** Compute cheap derived values during
   render and use `useMemo` only for expensive pure derivations.
4. **Do not overuse `React.Children` introspection.** It can be useful for
   narrow transforms, but it does not see the rendered output of child
   components and can make composition fragile.
5. **Use render props only when the parent must provide data back to the child.**
   For layout regions, prefer normal children or compound subcomponents.
6. **Preserve rendered semantics.** A navigational child should render an anchor;
   an action child should render a button. Use project composition primitives,
   such as `asChild`, only when they preserve the correct rendered element.
7. **In React 19+, prefer `ref` as a normal prop and `<Context value={...}>` for
   providers.** Keep older React compatibility in a separate rule when needed.

