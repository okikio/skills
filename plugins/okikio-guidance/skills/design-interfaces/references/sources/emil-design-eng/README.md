# Design engineering: interaction and motion

Maintained notes derived from the imported Emil Kowalski design engineering reference. The examples are design starting points within the existing product and runtime, not universal requirements. See [LICENSE](LICENSE).

Read [motion decisions](README.md) for purpose, timing and springs. Use
[component motion](components.md) for entry, transforms and clipping, and
[interaction and verification](interaction.md) for gestures, lifecycle,
accessibility and performance. The [web motion owner](https://github.com/okikio/skills/blob/c9e7840b1eb3fc38715a244ae98eac5a4880d0c5/standard/skills/build-web/references/motion.md)
controls runtime integration. These adapted notes retain the [MIT license](LICENSE).

## Core Philosophy

### Taste is trained, not innate

Build design judgment through comparison, observation and practice. Study interfaces that serve a similar task, identify what helps the user, and test those choices in the current product.

When building UI, don't just make it work. Study why the best interfaces feel the way they do. Reverse engineer animations. Inspect interactions. Be curious.

### Unseen details compound

Most details users never consciously notice. That is the point. When a feature functions exactly as someone assumes it should, they proceed without giving it a second thought. That is the goal.

> "All those unseen details combine to produce something that's just stunning, like a thousand barely audible voices all singing in tune." - Paul Graham

Every decision below exists because the aggregate of invisible correctness creates interfaces people love without knowing why.

### Make the whole experience coherent

Clear defaults, responsive controls and coherent visual details make a product easier to understand. Treat appearance as part of the user task, and verify it alongside behavior.

## The Animation Decision Framework

Before writing any animation code, answer these questions in order:

### 1. Should this animate at all?

**Ask:** How often will users see this animation?

| Frequency                                                   | Decision                     |
| ----------------------------------------------------------- | ---------------------------- |
| 100+ times/day (keyboard shortcuts, command palette toggle) | Prefer immediate updates; avoid repeated delay          |
| Tens of times/day (hover effects, list navigation)          | Remove or drastically reduce |
| Occasional (modals, drawers, toasts)                        | Standard animation           |
| Rare/first-time (onboarding, feedback forms, celebrations)  | Can add delight              |

**Keep keyboard actions immediate and focus visible.** Frequent keyboard workflows usually benefit from little or no motion. Brief state feedback can remain useful if it does not defer input or obscure the result.

Frequency, task urgency, accessibility preferences, and explanatory value determine whether motion helps; input method alone does not decide it.

### 2. What is the purpose?

Every animation must have a clear answer to "why does this animate?"

Valid purposes:

- **Spatial consistency**: toast enters and exits from the same direction, making swipe-to-dismiss feel intuitive
- **State indication**: a morphing feedback button shows the state change
- **Explanation**: a marketing animation that shows how a feature works
- **Feedback**: a button scales down on press, confirming the interface heard the user
- **Continuity**: preserve the relationship between states when a transition helps explain it

If the purpose is just "it looks cool" and the user will see it often, don't animate.

### 3. What easing should it use?

| Change | Starting curve | Reason to adjust |
| --- | --- | --- |
| A panel enters | Ease out | Show feedback early; tune travel and duration together. |
| An element moves between positions | Ease in and out | Keep acceleration and deceleration continuous. |
| Color or hover feedback | Ease | Preserve immediate, visible feedback. |
| Continuous progress | Linear | Use only when a constant rate represents the state. |

Use a curve that fits the interaction. These custom curves offer stronger acceleration than some CSS defaults; existing design tokens may already provide an appropriate curve.

```css
:root {
  /* Strong ease-out for short UI feedback. */
  --ease-out: cubic-bezier(0.23, 1, 0.32, 1);

/* Strong ease-in-out for on-screen movement */
--ease-in-out: cubic-bezier(0.77, 0, 0.175, 1);

/* iOS-like drawer curve (from Ionic Framework) */
--ease-drawer: cubic-bezier(0.32, 0.72, 0, 1);
}
```

**Avoid delaying visible feedback on entry.** It starts slow, which makes the interface feel sluggish and unresponsive. A dropdown with `ease-in` at 300ms _feels_ slower than `ease-out` at the same 300ms, because ease-in delays the initial movement; the exact moment the user is watching most closely.

**Easing curve resources:** Compare existing tokens with [easing.dev](https://easing.dev/) or [easings.co](https://easings.co/) to find stronger custom variants of standard easings.

### 4. How fast should it be?

| Element                  | Duration      |
| ------------------------ | ------------- |
| Button press feedback    | 100-160ms     |
| Tooltips, small popovers | 125-200ms     |
| Dropdowns, selects       | 150-250ms     |
| Modals, drawers          | 200-500ms     |
| Marketing/explanatory    | Can be longer |

**Starting point: keep routine UI feedback short, often below 300ms.** Larger spatial transitions can justify longer times, as the table shows. A 180ms dropdown feels more responsive than a 400ms one. Do not change spinner speed as a substitute for reducing actual latency or providing clear progress.

### Perceived performance

Speed in animation is not just about feeling snappy; it directly affects how users perceive your app's performance:

- Spinner rate can change the perceived character of waiting; test it rather than assuming a guaranteed perception benefit.
- A **180ms select** animation feels more responsive than a **400ms** one
- **Instant tooltips** after the first one is open (skip delay + skip animation) make the whole toolbar feel faster

The perception of speed matters as much as actual speed. Easing amplifies this: `ease-out` at 200ms _feels_ faster than `ease-in` at 200ms because the user sees immediate movement.

## Spring Animations

Physics springs settle according to stiffness, damping, mass and velocity. Duration-based spring APIs use a different contract and may start from rest. Read the installed library's [transition options](https://motion.dev/docs/react-transitions) before relying on velocity continuity.

### When to use springs

- Drag interactions with momentum
- Elements that should feel "alive" (like Apple's Dynamic Island)
- Gestures that can be interrupted mid-animation
- Decorative mouse-tracking interactions

### Spring-based mouse interactions

For decorative tilt, a spring can soften pointer changes. Functional dragging and precise controls should preserve direct tracking. The sketch below illustrates the smoothing intent; wire a changing Motion value using the installed version's API rather than passing a one-time numeric snapshot.

This React component fragment assumes a current Motion dependency. The caller
owns the pointer Motion value; the hook owns the derived values. Use the returned
value only for decoration, and select a static treatment for reduced motion.

```tsx example=fragment
import { useSpring, useTransform, type MotionValue } from "motion/react";

/** Derives decorative tilt from a live pointer position in pixels. */
function useTilt(pointer: MotionValue<number>) {
  const rotation = useTransform(() => pointer.get() * 0.1);
  return useSpring(rotation, { stiffness: 100, damping: 10 });
}
```

This works because the animation is **decorative**; it doesn't serve a function. If this were a functional graph in a banking app, no animation would be better. Know when decoration helps and when it hinders.

### Spring configuration

**Duration/bounce parameterization (library-specific):**

```js
const transition = { type: "spring", duration: 0.5, bounce: 0.2 };
```

**Traditional physics (more control):**

```js
const transition = { type: "spring", mass: 1, stiffness: 100, damping: 10 };
```

Keep bounce subtle (0.1-0.3) when used. Avoid bounce in most UI contexts. Use it for drag-to-dismiss and playful interactions.

### Interruptibility advantage

A spring implementation can preserve velocity when retargeted. CSS transitions retarget values; keyframes and WAAPI require deliberate interruption handling. Test the chosen implementation rather than assuming every spring preserves velocity. This makes springs ideal for gestures users might change mid-motion. When you click an expanded item and quickly press Escape, a spring-based animation smoothly reverses from its current position.
