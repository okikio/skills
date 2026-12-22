# Compose Astro slots and narrow islands

Server-first regions, slots, named content and selective client hydration.

Read the [guide index](../composition.md) to select adjacent decisions. The
[shared quality contract](../../../../../guides/software-quality.md) owns common engineering obligations.
Use the target project's current instructions and selected tools.

Read the [composition contract](model.md) first and select the actual renderer
through [renderer guidance](../../renderers.md). Do not transfer one framework's
render cycle, context or cleanup rules to another framework.

## Astro: slots, server-first regions, and narrow islands

Astro composition should be slot-first. Astro components define the structural
regions, then callers fill those regions with static HTML, Astro components, or
small hydrated islands.

```astro
---
// card.astro
/** Presentation option for static card regions. */
interface Props {
  /** Visual emphasis; the default uses the normal card treatment. */
  variant?: "default" | "featured"
}

const { variant = "default" } = Astro.props
---

<article class:list={["product-card", `product-card--${variant}`]}>
  {Astro.slots.has("media") && (
    <div class="product-card__media">
      <slot name="media" />
    </div>
  )}

  <div class="product-card__body">
    <slot />
  </div>

  {Astro.slots.has("actions") && (
    <footer class="product-card__actions">
      <slot name="actions" />
    </footer>
  )}
</article>
```

Usage:

```astro
---
import ProductCard from "./card.astro"
import AddToCartIsland from "./cart.tsx"
---

<ProductCard variant="featured">
  <img slot="media" src={product.image.src} alt={product.image.alt} />

  <h2>{product.name}</h2>
  <p>{product.description}</p>

  <AddToCartIsland slot="actions" productId={product.id} client:visible />
</ProductCard>
```

### Astro rules

1. **Prefer `.astro` components and slots for static structure.** Do not hydrate
   a React or Solid component just to render a styled card, heading, or link.
2. **Use named slots for named regions.** Use the default slot for primary body
   content. Use `Astro.slots.has()` when wrappers should render only when a
   region exists.
3. **Push hydration down to the smallest interactive island.** A card can remain
   server-rendered while the add-to-cart action is a hydrated React or Solid
   child.
4. **Do not force provider/context composition across `.astro` slots.** If a
   region needs shared interactive state, make that whole interactive region a
   React or Solid island and place the provider inside that island.
5. **When passing named slots from Astro into React or Solid framework
   components, treat those slots as top-level props.** Keep names simple and
   prefer camelCase-compatible names.
6. **Preserve the browser contract with static HTML whenever possible.** Links
   should be anchors, forms should be forms, and actions that do not need client
   state should not become islands.

