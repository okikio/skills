# Gesture ownership and motion verification

Read [motion decisions](README.md) for purpose, timing and springs. Use
[component motion](components.md) for entry, transforms and clipping, and
[interaction and verification](interaction.md) for gestures, lifecycle,
accessibility and performance. The [web motion owner](https://github.com/okikio/skills/blob/c9e7840b1eb3fc38715a244ae98eac5a4880d0c5/standard/skills/build-web/references/motion.md)
controls runtime integration. These adapted notes retain the [MIT license](LICENSE).

## Gesture and Drag Interactions

### Momentum-based dismissal

Don't require dragging past a threshold. Estimate velocity from recent pointer samples, with elapsed milliseconds greater than zero and a consistent px/ms unit. The imported example's 0.11 px/ms is a tunable threshold, not a universal constant. Require direction toward a valid dismissal target, and prevent a fast opposite-direction flick from dismissing.

This policy fragment assumes recent samples on one axis, with positive values
toward dismissal. The gesture owner handles capture, cancellation and cleanup.

```ts example=fragment
/** Decides a positive-direction dismissal from recent movement, in px and ms. */
function shouldDismiss(distance: number, elapsed: number) {
  if (!Number.isFinite(distance) || !Number.isFinite(elapsed) || elapsed <= 0) {
    return false;
  }
  const velocity = distance / elapsed;
  return distance >= 80 || (distance > 0 && velocity > 0.11);
}
```

### Damping at boundaries

When a user drags past the natural boundary (e.g., dragging a drawer up when already at top), apply damping. The more they drag, the less the element moves. Things in real life don't suddenly stop; they slow down first.

### Pointer capture for drag

Once dragging starts, set the element to capture all pointer events. This ensures dragging continues even if the pointer leaves the element bounds.

### Multi-touch protection

Ignore additional touch points after the initial drag begins. Without this, switching fingers mid-drag causes the element to jump to the new position.

The pointer owner keeps the active pointer ID, ignores a second contact, and
clears that ID on release, cancellation and disposal. Do not use one Boolean
without checking which pointer delivered the later events.

### Friction instead of hard stops

Instead of preventing upward drag entirely, allow it with increasing friction. It feels more natural than hitting an invisible wall.

## Performance Rules

### Prefer transform and opacity

These are good candidates for compositor motion; promotion is not guaranteed. Layout properties such as padding, margin, height, and width usually require layout work. For a necessary resize, limit scope and duration, batch measurement, and profile rather than banning the behavior.

### CSS variables are inheritable

An inherited CSS variable can widen style invalidation. Compare a local transform write when a frequently updated value only affects one element. Profile the actual tree; neither spelling proves a fixed cost.

```js
// Inherited input: may affect descendants that consume this variable.
element.style.setProperty('--swipe-amount', `${distance}px`);

// Local transform: a candidate when descendants need no shared value.
element.style.transform = `translateY(${distance}px)`;
```

### Choose the mechanism using the installed runtime

The imported notes made a version-specific claim about Motion 14.2 shorthand acceleration. That claim was not verified here and is not an upgrade instruction. Inspect the installed version, current implementation, and browser performance trace. Layout measurement, per-frame callbacks, transform templates, inertia, and derived Motion values can add main-thread work. A full transform string is not a universal acceleration guarantee either.

CSS transitions, CSS animations, and WAAPI can move eligible effects off the main thread. JS is useful for dynamic input and choreography. Whether an effect composites depends on the animated property, browser, element, and other work; test under realistic loading and interaction.

### Use WAAPI for programmatic CSS animations

The Web Animations API gives you JavaScript control with CSS performance. No additional library is required. Explicitly handle cancel/finish behavior and cleanup; compositing still depends on the effect and browser.

This browser function keeps the base element visible and returns a disposer.
The caller invokes it once for an entry and disposes it with the element owner.

```ts
/** Reveals an element while retaining a visible base state after finish/cancel. */
function reveal(element: HTMLElement): () => void {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return () => {};
  const animation = element.animate(
    [{ clipPath: "inset(0 0 100% 0)" }, { clipPath: "inset(0 0 0 0)" }],
    { duration: 300, easing: "ease-out" },
  );
  return () => animation.cancel();
}
```

## Accessibility

### prefers-reduced-motion

Animations can cause motion sickness. Use a static result or brief, nonessential opacity feedback. Preserve status, focus and completion without requiring the animation. An existing JS animation must also respond to a preference change through its owner.

```css
@media (prefers-reduced-motion: reduce) {
  .element {
    animation: none;
    transform: none;
    opacity: 1;
  }
}
```

```jsx
const shouldReduceMotion = useReducedMotion();
const closedX = shouldReduceMotion ? 0 : '-100%';
```

### Touch device hover states

```css
@media (hover: hover) and (pointer: fine) {
  .element:hover {
    transform: scale(1.05);
  }
}
```

Touch devices trigger hover on tap, causing false positives. Gate hover animations behind this media query.

## Lessons from Sonner

These principles are adapted from the imported Sonner component notes; they are useful review prompts rather than a requirement to reproduce its API:

1. **Make ownership easy to understand.** A shared toast entrypoint can reduce wiring, but its renderer, lifetime and server/client behavior still need one explicit owner.

2. **Good defaults matter more than options.** Ship beautiful out of the box. Most users never customize. The default easing, timing, and visual design should be excellent.

3. **Choose names for their reader.** A product name can be memorable; code symbols should still describe the behavior in their local context.

4. **Handle edge cases invisibly.** Pause toast timers when the tab is hidden. Fill gaps between stacked toasts with pseudo-elements to maintain hover state. Capture pointer events during drag. Users never notice these, and that is exactly right.

5. **Handle interruption.** Transitions often suit changing toast positions. If using keyframes or WAAPI, retarget from the displayed state and cancel stale completion work.

6. **Build a great documentation site.** Let people touch the product, play with it, and understand it before they use it. Interactive examples with ready-to-use code snippets lower the barrier to adoption.

### Cohesion matters

Sonner's animation feels satisfying partly because the whole experience is cohesive. The easing and duration fit the vibe of the library. It is slightly slower than typical UI animations and uses `ease` rather than `ease-out` to feel more elegant. The animation style matches the toast design, the page design, the name; everything is in harmony.

When choosing animation values, consider the personality of the component. A playful component can be bouncier. A professional dashboard should be crisp and fast. Match the motion to the mood.

### The opacity + height combination

When items enter and exit a list (like Family's drawer), the opacity change must work well with the height animation. This is often trial and error. There is no formula; you adjust until it feels right.

### Review your work the next day

Review animations with fresh eyes. You notice imperfections the next day that you missed during development. Play animations in slow motion or frame by frame to spot timing issues that are invisible at full speed.

### Asymmetric enter/exit timing

Pressing should be slow when it needs to be deliberate (hold-to-delete: 2s linear), but release should always be snappy (200ms ease-out). This pattern applies broadly: slow where the user is deciding, fast where the system is responding.

```css
/* Release: fast */
.overlay {
  transition: clip-path 200ms ease-out;
}

/* Press: slow and deliberate */
.button:active .overlay {
  transition: clip-path 2s linear;
}
```

## Stagger Animations

A short stagger can explain an ordered sequence. Keep the default state visible and interactive; apply decorative entry only when motion is allowed.

```css
.item { opacity: 1; }

@media (prefers-reduced-motion: no-preference) {
  .item { animation: fadeIn 300ms ease-out backwards; }
}

.item:nth-child(1) {
  animation-delay: 0ms;
}
.item:nth-child(2) {
  animation-delay: 50ms;
}
.item:nth-child(3) {
  animation-delay: 100ms;
}
.item:nth-child(4) {
  animation-delay: 150ms;
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(8px); }
  to { opacity: 1; transform: translateY(0); }
}
```

Keep stagger delays short (30-80ms between items). Long delays make the interface feel slow. Stagger is decorative; never block interaction while stagger animations are playing.

## Debugging Animations

### Slow motion testing

Play animations at reduced speed to spot issues invisible at full speed. Temporarily increase duration to 2-5x normal, or use browser DevTools animation inspector to slow playback.

Things to look for in slow motion:

- Do colors transition smoothly, or do you see two distinct states overlapping?
- Does the easing feel right, or does it start/stop abruptly?
- Is the transform-origin correct, or does the element scale from the wrong point?
- Are multiple animated properties (opacity, transform, color) in sync?

### Frame-by-frame inspection

Step through animations frame by frame in Chrome DevTools (Animations panel). This reveals timing issues between coordinated properties that you cannot see at full speed.

### Test on real devices

For touch interactions (drawers, swipe gestures), test on physical devices. Connect your phone via USB, visit your local dev server by IP address, and use Safari's remote devtools. The Xcode Simulator is an alternative but real hardware is better for gesture testing.

## Review Checklist

When reviewing UI code, check for:

| Issue                                      | Fix                                                              |
| ------------------------------------------ | ---------------------------------------------------------------- |
| `transition: all`                          | Specify exact properties: `transition: transform 200ms ease-out` |
| `scale(0)` entry animation                 | Start from `scale(0.95)` with `opacity: 0`                       |
| `ease-in` on UI element                    | Switch to `ease-out` or custom curve                             |
| `transform-origin: center` on popover      | Set to trigger location or use Base UI's `var(--transform-origin)` (modals are exempt; keep centered) |
| Repeated keyboard action feels delayed | Keep input immediate; reduce or remove decorative motion |
| Routine feedback feels slow | Try 150–250ms; longer spatial changes need a reason |
| Hover animation without media query        | Add `@media (hover: hover) and (pointer: fine)`                  |
| Keyframes on rapidly-triggered element     | Use CSS transitions for interruptibility                         |
| Motion drops frames under load | Inspect installed implementation and profile before changing API |
| Exit delays the next action | Shorten or remove the exit while preserving focus and cleanup. |
| A sequence needs explanatory order | Consider a short 30–80ms stagger without blocking access |
