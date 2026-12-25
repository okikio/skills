# Accessible interaction patterns

Use these examples for the specific interaction being changed. Read the
[accessibility entrypoint](../SKILL.md) for the audit workflow and
[web lifetimes](https://github.com/okikio/skills/blob/73258d72bdfd625b8644dc724db73f8ca5e6317c/standard/skills/build-web/references/renderers.md) when a renderer or
client router owns setup and disposal. The HTML and TypeScript below show
matching contracts; bind them after the DOM exists and dispose the binding
before its owner removes the elements.

## Modal focus trap

Prefer a native modal dialog when it fits the task. `showModal()` makes the
rest of the document inert; a visible close button and Escape provide exit.
Choose initial focus for the content and verify return focus after closing.
The example opens an informational dialog and focuses its close button.

```html
<button id="details-trigger" type="button">Show delivery details</button>
<dialog id="delivery-details" aria-labelledby="delivery-title">
  <h2 id="delivery-title">Delivery details</h2>
  <p>Orders leave the warehouse within two business days.</p>
  <form method="dialog">
    <button autofocus>Close delivery details</button>
  </form>
</dialog>
```

The binding borrows both elements. Call its returned disposer when the page or
component ends; repeated opening reuses the same listener.

```ts
/**
 * Connects an informational dialog to its trigger for one mounted owner.
 * The browser owns modal focus and Escape handling. Disposal closes the dialog
 * and removes the trigger listener; it does not remove either element.
 */
function bindDialog(trigger: HTMLButtonElement, dialog: HTMLDialogElement) {
  const controller = new AbortController();
  trigger.addEventListener("click", () => {
    if (!dialog.open) dialog.showModal();
  }, { signal: controller.signal });

  return () => {
    controller.abort();
    if (dialog.open) dialog.close();
  };
}
```

A custom dialog requires a complete focus, inertness and dismissal implementation.
Do not replace it with a selector that assumes the first and last descendants
are always visible, enabled and focusable. Test empty content, dynamic controls,
nested overlays, removed triggers and keyboard dismissal. Use the
[WAI modal pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/)
and [native dialog contract](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/dialog)
for the selected browser behavior.

## Skip link

A skip link moves past repeated navigation. Its destination accepts programmatic
focus without becoming a normal Tab stop. The link stays offscreen until focused.

```html
<body>
  <a href="#main-content" class="skip-link">Skip to main content</a>
  <header><!-- Site navigation belongs here. --></header>
  <main id="main-content" tabindex="-1">
    <h1>Delivery options</h1>
  </main>
</body>
```

These styles retain a visible focused link above the page content.

```css
.skip-link {
  position: absolute;
  inset-block-start: 0;
  inset-inline-start: 0;
  transform: translateY(-150%);
  background: #000;
  color: #fff;
  padding: 8px 16px;
  z-index: 100;
}

.skip-link:focus {
  transform: none;
}
```

## Error handling

For a failed submission, connect the error to its control and move focus once.
This single-field example focuses the invalid input. A longer form can instead
focus an error summary that links to each invalid field. Do not move focus to
both destinations in the same submit handler.

```html
<form id="profile" action="/profile" method="post" novalidate>
  <label for="profile-email">Email address</label>
  <input type="email" id="profile-email" name="email" autocomplete="email"
         required aria-describedby="profile-email-error">
  <p id="profile-email-error"></p>
  <button type="submit">Save email address</button>
</form>
```

The binding uses native validity to demonstrate client feedback. The endpoint
must still validate the submitted value and authorize the change. Bind it to
the matching form, input and error element shown above.

```ts
/**
 * Adds single-field submit feedback without replacing valid native submissions.
 * The owner must dispose the returned listener binding before removing the form.
 */
function bindEmail(
  form: HTMLFormElement,
  input: HTMLInputElement,
  error: HTMLElement,
) {
  const controller = new AbortController();
  form.addEventListener("submit", (event) => {
    if (input.validity.valid) return;
    event.preventDefault();
    input.setAttribute("aria-invalid", "true");
    error.textContent = "Enter an email address such as name@example.com.";
    input.focus();
  }, { signal: controller.signal });

  input.addEventListener("input", () => {
    // Clear feedback for the rejected value while the user corrects it.
    input.removeAttribute("aria-invalid");
    error.textContent = "";
  }, { signal: controller.signal });

  return () => controller.abort();
}
```

## Form labels

Associate the visible label with the control. Placeholder text disappears
while typing and does not replace a label. These are alternative field patterns;
use unique IDs when several instances appear on a page.

```html
<label for="email">Email address</label>
<input type="email" id="email" name="email" autocomplete="email" required>

<label>
  Backup email address
  <input type="email" name="backupEmail" autocomplete="email">
</label>

<label for="password">Password</label>
<input type="password" id="password" name="password"
       autocomplete="new-password" aria-describedby="password-requirements">
<p id="password-requirements">Use the password policy shown for this account.</p>
```

## Dragging movements

A drag interaction needs a single-pointer alternative unless an applicable
criterion exception applies. Keyboard access alone does not satisfy the
single-pointer alternative. The following markup illustrates reorder controls;
the application's reorder operation must update the list and announce the result.

```html
<ul class="sortable-list">
  <li>
    <span>Delivery address</span>
    <button type="button" disabled aria-label="Move delivery address up">↑</button>
    <button type="button" aria-label="Move delivery address down">↓</button>
  </li>
  <li>
    <span>Billing address</span>
    <button type="button" aria-label="Move billing address up">↑</button>
    <button type="button" disabled aria-label="Move billing address down">↓</button>
  </li>
</ul>
```

Keep focus on the moved control, update unavailable directions, and test both
tap and keyboard operation. Apply the same principle to map panning, sliders
and color controls. See
[Dragging Movements](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html).

## ARIA tabs

This markup shows the role and ID relationships for a manual-activation tab
set. It is a structural excerpt: the application still needs arrow-key focus,
Home/End behavior and activation that updates selection and panel visibility.
Choose an existing tested tab primitive when available.

```html
<div role="tablist" aria-label="Product information">
  <button type="button" role="tab" id="tab-description" aria-selected="true"
          aria-controls="panel-description">Description</button>
  <button type="button" role="tab" id="tab-reviews" aria-selected="false"
          aria-controls="panel-reviews" tabindex="-1">Reviews</button>
</div>
<div role="tabpanel" id="panel-description" aria-labelledby="tab-description"
     tabindex="0">
  <p>Product description.</p>
</div>
<div role="tabpanel" id="panel-reviews" aria-labelledby="tab-reviews"
     tabindex="0" hidden>
  <p>Customer reviews.</p>
</div>
```

Follow the [WAI tabs pattern](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/)
for manual versus automatic activation. Only the active tab is in the tab order.

## Live regions and notifications

Keep the live region mounted before updating its text. Use polite status for
ordinary results and an alert only when immediate interruption is justified.
These regions are alternatives selected by the message's urgency.

```html
<p id="save-status" role="status" aria-atomic="true"></p>
<p id="save-alert" role="alert" aria-atomic="true"></p>
```

The caller supplies the selected region. Repeated identical messages may need
a product-specific update strategy; a single animation frame does not guarantee
that every browser and assistive-technology pair announces them again.

```ts
/** Updates an existing live region as text without moving keyboard focus. */
function announce(region: HTMLElement, message: string) {
  region.textContent = message;
}
```

Verify announcements with the intended assistive technology. Do not duplicate
one message across several live regions or announce every keystroke.

## Screen reader commands

The table provides orientation, not a substitute for the installed reader's
command reference. VO means the configured VoiceOver modifier. NVDA browse-mode
letter commands move through matching elements; they do not open a list.

| Action | VoiceOver on macOS | NVDA on Windows |
| --- | --- | --- |
| Read or activate the focused element | VO + Space activates | Enter activates |
| Next heading | Use the rotor headings category | H in browse mode |
| Previous heading | Use the rotor headings category | Shift + H in browse mode |
| Browse links | Use the rotor links category | K or Shift + K in browse mode |

Check the current [VoiceOver guide](https://support.apple.com/guide/voiceover/welcome/mac)
and [NVDA user guide](https://www.nvaccess.org/files/nvda/documentation/userGuide.html)
for the selected keyboard layout and operating system.

The examples were adapted for this collection on 2026-12-08. Retain the
[upstream license](../LICENSE) when redistributing the adapted material.
