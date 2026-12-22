---
title: Animate SVG Wrapper Instead of SVG Element
impact: LOW
impactDescription: enables hardware acceleration
tags: rendering, svg, css, animation, performance
---

## Compare SVG and wrapper animation in the real browser

An HTML wrapper can simplify transform origin, sizing or compositing for an SVG.
It does not guarantee GPU acceleration. Profile the rendered effect before
changing its structure. Read [motion ownership](../../motion.md) for cleanup,
reduced motion and animation policy.

The status text remains present when motion is disabled. The SVG is decorative
because the text already describes the pending state.

```tsx
/** Announces pending work independently of the decorative rotating icon. */
function LoadingSpinner() {
  return (
    <span role="status" className="loading">
      <span className="loading-icon" aria-hidden="true">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
          <circle cx="12" cy="12" r="10" stroke="currentColor" strokeDasharray="48 15" />
        </svg>
      </span>
      Loading…
    </span>
  );
}
```

Apply rotation only when motion is allowed; the default icon stays visible.

```css
.loading { display: inline-flex; align-items: center; gap: 0.5rem; }
.loading-icon { display: inline-flex; }
@media (prefers-reduced-motion: no-preference) {
  .loading-icon { animation: spin 1s linear infinite; }
}
@keyframes spin { to { transform: rotate(360deg); } }
```

Check the spinner's contrast and the surrounding live-region policy. Repeated
nested status regions may announce too much; use the existing pending owner.
