# Make presentation reflect the real state

Layouts, motion, media, performance, copy, localization, comments, behavior tests and review.

Read the [guide index](../web.md) to select adjacent decisions. The
[shared quality contract](../../../../../guides/software-quality.md) owns common engineering obligations.
Use the target project's current instructions and selected tools.

Read [native structure and priority order](structure.md) first. Select
[the renderer owner](../../renderers.md) when framework lifecycle, hydration or
reactivity matters; universal HTML guidance does not replace that contract.

## Build resilient layouts

Write layout CSS that can survive real content:

- Long names.
- Missing media.
- Translated text.
- User font scaling.
- Narrow viewports.
- Touch targets.
- Dynamic content insertion.
- Error banners and loading placeholders.

Prefer intrinsic and modern layout primitives:

- Flexbox for one-dimensional layout.
- Grid for two-dimensional layout.
- Container queries when component layout depends on container size.
- Logical properties for writing-mode and localization resilience.
- CSS variables for theme tokens and dynamic values.

Avoid layout that only works for the mock data.

```css
.card-title {
  overflow-wrap: anywhere;
}

.card-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(18rem, 100%), 1fr));
  gap: var(--space-4);
}
```

## Make visual state reflect real state

Every visual state should map to product or interaction state:

- Hover.
- Focus visible.
- Active.
- Selected.
- Expanded.
- Pressed.
- Current.
- Invalid.
- Disabled.
- Pending.
- Loading.
- Success.
- Error.

Do not show a visual state without the matching semantic or interaction state.

```tsx
<button
  type="button"
  aria-pressed={isSelected}
  data-state={isSelected ? "selected" : "idle"}
>
  Grid view
</button>
```

## Use motion as interaction feedback, not decoration by default

Animation must preserve usability.

Ensure:

- Reduced-motion preferences are respected.
- Motion has a functional purpose, such as continuity, spatial orientation, feedback, or affordance.
- Enter and exit states handle interruption.
- Animated hidden content is not focusable.
- Drag, touch, wheel, and pointer interactions preserve native behavior unless overridden intentionally.
- Layout animation does not fight browser scroll or focus.

Example:

```css
@media (prefers-reduced-motion: no-preference) {
  .toast[data-state="open"] {
    animation: slide-in 160ms ease-out;
  }
}
```

## Treat images, media, and icons as content

For images and media:

- Use meaningful `alt` text for content images.
- Use empty `alt=""` for decorative images.
- Include dimensions or layout constraints to avoid layout shift.
- Prefer responsive image formats and source sizes.
- Do not lazy load critical above-the-fold images blindly.
- Add captions where the image needs explanation.

For icons:

- Hide decorative icons from assistive technology.
- Give icon-only buttons an accessible name.

```tsx
<button type="button" aria-label="Open settings">
  <SettingsIcon aria-hidden="true" />
</button>
```

## Keep performance tied to user experience

Optimize the work that changes user experience first.

Watch for:

- Excessive client JavaScript.
- Hydrating static content.
- Large dependency imports for simple UI.
- Re-rendering or recomputing large regions for small changes.
- Layout thrashing from repeated measure and mutate cycles.
- Unbounded observers, timers, animation loops, and event listeners.
- Images without sizing, compression, or responsive variants.

Performance improvements should preserve semantics and accessibility.

## Write interface copy that guides action

Use concise copy that explains state and next steps.

Prefer:

- Button labels that name the action.
- Empty states that explain how to proceed.
- Errors that identify what failed and whether user input was preserved.
- Loading text that describes what is loading.

Avoid generic text like `Submit`, `Error`, or `Something went wrong` when the product can be more specific.

```tsx
<p role="alert">We could not save your billing address. Your changes are still here. Try again.</p>
```

## Design for localization from the start

Avoid hard-coding assumptions that fail in other languages or regions.

Ensure:

- Text can expand without breaking layout.
- Dates, numbers, currencies, and relative times use locale-aware formatting.
- Directionality is considered for icons, spacing, and layout.
- Sort order and casing are locale-aware where product-relevant.
- Copy is not assembled from fragments that cannot be translated naturally.

Avoid:

```tsx
<p>{count} result(s) found</p>
```

Prefer a project i18n helper that handles plurals.

## Comments and docs

Add comments only when they explain intent, constraints, or non-obvious behavior.

Use comments for:

- Focus management decisions.
- Browser API timing.
- Hydration or SSR constraints.
- Accessibility tradeoffs.
- Performance-sensitive measurements.
- Non-obvious framework API decisions.

Avoid comments that repeat the code.

## Test through user behavior

For browser-facing UI, test the DOM behavior the user depends on.

Cover:

- Accessible names and roles.
- Keyboard navigation.
- Focus movement and restoration.
- Form validation and submission.
- Loading, empty, error, and success states.
- URL state and navigation.
- Responsive layout at meaningful breakpoints.
- SSR and hydration when the framework uses them.

Prefer tests that interact through labels, roles, and visible text.

## Review what you wrote

When reviewing an interface, report findings by severity:

- `[BLOCKER]`: prevents task completion, breaks accessibility, risks data loss, creates severe hydration/runtime failure, or exposes sensitive data.
- `[IMPORTANT]`: likely user-facing bug, maintainability issue, performance problem, state ownership issue, or missing meaningful state.
- `[NIT]`: clarity, naming, small style consistency, or optional cleanup.

For every finding, include:

1. The user-visible or maintainer-visible risk.
2. The exact file, component, or pattern.
3. The concrete fix.
4. A short example when the fix is not obvious.

Do not only say that something is wrong. Show how to make it right.

## Common anti-patterns to avoid

Avoid these patterns by default:

- Boolean prop proliferation for structural variation.
- Render props for static layout regions.
- Clickable `div`s where links or buttons belong.
- Toast-only validation errors.
- Full-page spinners for small loading regions.
- Client-only rendering for static or content-heavy pages.
- Browser APIs in server render.
- Missing focus restoration after overlays.
- Hidden content that remains focusable.
- Missing empty and error states.
- URL state trapped in local state when it should be shareable.
- Styling that only works for mock content.
- Animation that ignores reduced motion.
- Over-abstracted component APIs that hide the rendered HTML.
