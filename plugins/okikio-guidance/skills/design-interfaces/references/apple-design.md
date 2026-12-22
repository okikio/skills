# Apple-inspired interaction design

These are maintained web design notes adapted from imported material about
*Designing Fluid Interfaces* (WWDC 2018) and *The Details of UI Typography*
(WWDC 2020). The examples and numeric values are starting points to test, not
current Apple API contracts or claims about shipped Apple values. The source
license remains in [sources/apple-design/LICENSE](sources/apple-design/LICENSE).

Read [design judgment](judgment.md) for hierarchy and purpose,
[shared motion](https://github.com/okikio/skills/blob/16eb1682f173b6d20372c62172146684357eda70/standard/skills/build-web/references/motion.md) for implementation and
cleanup, and [touch interactions](https://github.com/okikio/skills/blob/16eb1682f173b6d20372c62172146684357eda70/standard/skills/build-web/references/touch-interactions.md)
for gesture ownership. A visual technique does not replace native control
semantics, keyboard behavior or a product's established design.

A direct interaction has a continuous explanation: an action produces feedback,
the visible object follows the input, and the result remains understandable if
the user cancels or changes direction. Motion should support that explanation.

## Respond at the point of interaction

Show pressed feedback while a native button is active. Commit its action through
normal button activation so keyboard users, cancellation and assistive
technology retain the same behavior. Do not move a destructive command from
`click` to `pointerdown` to make it feel faster.

```css
/* Color feedback remains available when movement is reduced. */
.button:active {
  background: var(--button-pressed);
}

@media (prefers-reduced-motion: no-preference) {
  .button:active {
    transform: scale(0.97);
  }
}
```

The theme owns the normal and pressed color tokens and their contrast. Treat
0.97 as an example scale, not a required design constant. Audit artificial
waits, debounce rules and asynchronous transitions on the actual input path.
A delay needed to avoid duplicate work should have a clear owner and purpose.

## Track a gesture and its cancellation together

Preserve the offset where the user grabbed an object. Capture the active
pointer when the gesture requires continued tracking outside the element, and
release it on completion or cancellation. Track the pointer identifier so a
second pointer cannot take over the first gesture.

A gesture owner needs more than a `pointermove` handler:

- Define which movements belong to scrolling and which belong to the control.
  Set `touch-action` for that decision before the gesture begins.
- Record position and time samples if release velocity matters. Ignore invalid
  or zero time intervals and use consistent units.
- Handle `pointercancel`, lost capture, unmount and navigation. Restore a valid
  state and release any listeners, timers or animation frames.
- Keep a keyboard or single-pointer alternative for dragging when the task
  permits one. A decorative drag must not prevent the primary action.

A movement threshold can distinguish a tap from a drag. Choose it for the
actual control, pointer types and scrolling behavior; 10 px is an experiment,
not a universal threshold. Avoid double-tap gestures unless their benefit
justifies delaying or disambiguating a single tap.

## Interrupt from the visible state

When a user reverses a movement, continue from what is currently displayed.
Starting at an old logical target causes a jump. Keep the model, visible
position and animation controls under one owner so cancellation does not leave
them disagreeing.

CSS transitions can reverse toward a new state. Keyframes and WAAPI need an
explicit cancellation or retargeting policy. A physics spring can preserve
velocity through a changing target when its API supports that behavior. Test
re-grabbing, fast reversals and cancellation rather than choosing an animation
API by reputation.

For two-dimensional movement, keep both coordinates and velocity components
consistent. Independent X and Y springs are useful when their targets or
velocities differ. They still share the gesture's start, cancellation and
completion ownership.

## Choose spring parameters for their actual API

A damping ratio describes the behavior of a physical spring: 1 is critically
damped, values below 1 can overshoot, and values above 1 settle without
oscillation. That ratio is different from a library's damping coefficient.
Do not pass `damping: 1` to Motion and assume it means a damping ratio of 1.

Use a discrete transition for a simple hover or color change. Use a physics
spring when momentum, retargeting or a drag handoff is part of the interaction.
A duration-based spring is useful for coordinated visual timing, but it does
not necessarily preserve the input velocity. In Motion, duration-based spring
settings ignore velocity; use its physics settings when velocity matters.

The following Motion fragment omits the owned `position`, `target`,
`releaseVelocity` and DOM node. Position is in pixels and velocity is in pixels
per second. The numbers are sample tuning values, not critical-damping claims.
The gesture owner must stop this animation before taking back direct control.

```ts example=fragment
import { animate } from "motion";

// The gesture owner keeps these controls until completion or cancellation.
const movement = animate(position, target, {
  type: "spring",
  stiffness: 300,
  damping: 32,
  velocity: releaseVelocity,
  onUpdate: (value) => {
    node.style.transform = `translateY(${value}px)`;
  },
});
```

For an API that expects normalized velocity, divide velocity by the remaining
distance only after guarding a zero or near-zero distance. Motion's velocity
option uses the animated value's units per second. Check the installed
[Motion transition contract](https://motion.dev/docs/react-transitions)
before translating a platform example.

## Project a release before choosing its destination

For a flickable sheet or card, choose a valid destination from the release
position and velocity together. Nearest-to-release snapping can ignore the
user's direction. Projection should still obey allowed positions and the
product's commit threshold; velocity sign alone does not decide every action.

This exponential-decay heuristic returns a signed distance in pixels. Its decay
factor is defined per millisecond, which explains the conversion from pixels
per second. It models a particular decay curve, not a platform guarantee.

```ts
/** Estimate the remaining distance for a per-millisecond exponential decay. */
function project(velocity: number, decay = 0.998): number {
  if (!Number.isFinite(velocity) || !Number.isFinite(decay) || decay <= 0 || decay >= 1) {
    throw new RangeError("Use finite velocity and a decay between zero and one.");
  }
  return (velocity / 1000) * decay / (1 - decay);
}
```

Add that distance to the current position, choose a permitted snap target,
and hand the release velocity to the animation owner. Test stationary,
positive, negative and fast releases near each limit. Constant-deceleration
projection uses a different model; do not mix its formula with this factor.

## Resist overscroll without changing the logical limit

A visual overscroll can indicate that the user reached an edge. Keep the
committed value inside its allowed range and apply resistance only to the
visual offset. Use the actual viewport or control extent for the model.

```ts
/** Compress a signed visual overshoot while preserving its direction. */
function rubberband(distance: number, extent: number, resistance = 0.55): number {
  if (!Number.isFinite(distance) || !Number.isFinite(extent) || extent <= 0 ||
      !Number.isFinite(resistance) || resistance < 0) {
    throw new RangeError("Use finite distance, positive extent and nonnegative resistance.");
  }
  return (distance * extent * resistance) /
    (extent + resistance * Math.abs(distance));
}
```

Zero resistance produces no visual overshoot. A positive value limits the
response as distance grows. Test both directions and release behavior, and
retain a clear non-motion indication when reduced motion is enabled.

## Keep movement spatially understandable

A reversible panel usually enters and exits along the same path. Anchor a
popover's transform origin near its trigger when that helps explain their
relationship. Viewport collision handling can move the popover, so use its
actual rendered placement rather than a fixed origin copied from a mockup.

Intermediate movement should point toward the result. A card expanding into
details can preserve position and identity; unrelated motion across the screen
can make that connection harder to follow. Symmetry is a design choice, not a
reason to force identical timing on opening and closing.

Use `requestAnimationFrame` for browser-synchronized updates. Prefer transform
and opacity where they express the movement, then profile the actual element
and device. Large layers, filters and compositing can still be expensive.
Apply `will-change` only for a measured benefit and remove it after the work.

## Use material and depth to explain hierarchy

A translucent surface can suggest content beneath a floating layer. Solid
surfaces remain appropriate for legibility, performance and the product style.
Do not replace a usable navigation bar with translucency merely to resemble a
platform screenshot.

When translucency is useful, test the foreground over the busiest expected
background. Contrast depends on the composited result. Stacking translucent
surfaces or animating a blur can make both contrast and rendering cost harder
to predict. Provide a solid base and an optional enhancement.

```css
.toolbar {
  color: #111;
  background: #fff;
  border-block-end: 1px solid #767676;
}

@supports (backdrop-filter: blur(12px)) {
  @media (prefers-reduced-transparency: no-preference) {
    .toolbar {
      background: rgb(255 255 255 / 0.92);
      backdrop-filter: blur(12px);
    }
  }
}
```

These colors illustrate a solid fallback; a product implementation should use
its existing semantic tokens and verify the final contrast. A modal requires
correct focus and background interaction behavior as well as visual depth.
A non-modal panel should preserve access to the surrounding task.

## Preserve feedback across preferences and capabilities

Use reduced motion to remove large translation, elastic overshoot and parallax.
Keep useful static state changes; a short fade is optional, not mandatory.
When the preference changes during an animation, stop or finish the owned work
and restore the correct state, focus and cleanup. A CSS rule does not cancel a
running JavaScript animation.

Provide solid surfaces as the base when transparency support or preferences
are unavailable. Check higher-contrast and forced-color modes on the actual
controls. Avoid a global `transform: none !important`: transforms can also
position a panel, so removing them can break the layout.

Optional sound and haptics need a clear cause, appropriate timing and a user
preference. Browser and device support varies; they cannot be the only signal
for success, failure or a required action. Do not promise frame-perfect
synchronization among independent hardware systems.

## Build typography as a readable system

Choose family, size, weight, line height and spacing together. Tracking and
optical sizing depend on the font and script; negative tracking is not a rule
for every heading. Use the existing design's type system and inspect actual
content, including long labels, numbers and translated text.

```css
:root {
  font: 100%/1.5 system-ui, sans-serif;
}

.display {
  font-size: clamp(2rem, 5vw, 4rem);
  line-height: 1.1;
  font-optical-sizing: auto;
}
```

These are starting values for a specimen, not universal reading settings.
Test zoom and text-size changes with the surrounding controls, spacing and
wrapping. Font optical sizing only has an effect when the selected font
supports it. A system font is a useful default when the product has no chosen
family; it does not justify replacing an established brand font.

## Review the whole task

Use these questions to connect visual craft to the user's goal:

| Concern | Review question |
| --- | --- |
| Purpose | Does the screen help the user complete a concrete task? |
| Agency | Can the user cancel, undo or recover at the appropriate points? |
| Responsibility | Does the design expose consequences and preserve privacy? |
| Familiarity | Do labels, placement and behavior support a predictable model? |
| Flexibility | Does the task work across supported devices, inputs and abilities? |
| Simplicity | Is the common path clear, with detail available when needed? |
| Craft | Do content, layout, timing and state transitions agree? |
| Delight | Does the finished interaction support the intended feeling without distraction? |

Prototype the interaction with real content, then test cancellation, reversal,
keyboard use and recovery with the same care as its successful path. Inspect
motion frame by frame when a transition feels wrong. Keep the decision record
focused on what changed for the user and the evidence that supports it.
