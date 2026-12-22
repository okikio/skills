# Compose native web structure and interaction

Default stance, priorities, API examples, HTML semantics, keyboard and focus.

Read the [guide index](../web.md) to select adjacent decisions. The
[shared quality contract](../../../../../guides/software-quality.md) owns common engineering obligations.
Use the target project's current instructions and selected tools.

Read [native structure and priority order](structure.md) first. Select
[the renderer owner](../../renderers.md) when framework lifecycle, hydration or
reactivity matters; universal HTML guidance does not replace that contract.


## Web Interface Guidelines

Use these instructions for any user-facing browser interface, regardless of whether the implementation uses Astro, React, Solid, or plain HTML.

Use this file as the universal layer. When writing or reviewing framework-specific code, apply this file first, then apply the Astro, React, or Solid instruction file.

Do not apply this file to backend-only code, commit messages, changelog entries, or source-level TSDoc unless the task is specifically about browser-facing behavior.

### Default stance

Build the smallest durable interface that preserves semantics, accessibility, performance, and clear state ownership.

Prefer:

- Semantic HTML before custom component abstractions.
- Native browser behavior before JavaScript reimplementation.
- Composition before boolean prop configuration.
- Explicit variants before hidden conditional modes.
- Progressive enhancement before client-only rendering.
- Real loading, empty, error, pending, and success states before happy-path UI.
- URL state for shareable navigation state.
- Clear focus behavior for every interaction that opens, closes, hides, disables, or moves content.

Avoid abstractions that hide structure, state ownership, accessibility semantics, or framework APIs.

For complex interface workflows, document or model the full user-visible
lifecycle instead of reducing it to a happy-path component tree. Good UI
architecture shows who owns state, which region can be loading or stale, how
errors recover, where focus moves, and what happens during cleanup or navigation.

### Work in priority order

When writing or reviewing an interface, reason in this order:

1. User task completion and correctness.
2. Native semantics and accessibility.
3. Keyboard, focus, and interaction behavior.
4. Composition API and state ownership.
5. Loading, empty, error, pending, and success states.
6. Server, client, hydration, and navigation states.
7. Layout resilience, styling, theming, and visual states.
8. Performance, bundle cost, and browser work.
9. Tests, examples, and maintainability.

This order matters. A polished component that breaks form submission, focus order, or browser navigation is not ready.

### Design composition before props

Design component APIs around semantic regions and state ownership scopes.

Ask these questions before adding props:

1. What stable regions does this component expose?
2. Which regions are static structure and which are interactive?
3. Where does state live, and who needs to read or update it?
4. Which native element or browser behavior must be preserved?
5. Which framework primitive should express this in the current renderer?

Avoid boolean props for structural variation.

```tsx
// Avoid: one component owns too many hidden modes.
<SearchPanel
  compact
  showFilters
  showSort
  showFooter
  renderResult={(result) => <ResultCard result={result} />}
/>
```

Prefer named regions and explicit composition.

```tsx
<SearchPanel.Provider query={query} onQueryChange={setQuery}>
  <SearchPanel.Root>
    <SearchPanel.Header>
      <SearchField />
      <SearchSort />
    </SearchPanel.Header>

    <SearchPanel.Filters>
      <CategoryFilter />
      <PriceFilter />
    </SearchPanel.Filters>

    <SearchPanel.Results>
      <ResultList />
    </SearchPanel.Results>
  </SearchPanel.Root>
</SearchPanel.Provider>
```

The exact syntax should be native to the framework:

- In React, use children, compound components, and context when descendants share state.
- In Solid, use children, context, signals, accessors, stores, and Solid control flow.
- In Astro, use default and named slots. Hydrate only the interactive island that needs browser state.

### Use examples to prove the API

Every reusable interface pattern should include at least one usage example that proves the API works in context.

For stateful or async interface patterns, prefer examples that show the lifecycle
through named regions rather than a compressed one-line composition. Include
loading, stale, empty, error, retry, success, and cleanup paths when those states
are part of the contract.

The example should show:

- The parent that owns state.
- The regions the caller composes.
- The child components that consume state or actions.
- The native elements produced for links, buttons, forms, lists, and headings.
- The loading, empty, and error path when data is involved.

Avoid examples that only show the happy path.

```tsx
// Better example: state, regions, and async states are visible.
<SearchExperience.Provider source={searchSource}>
  <SearchExperience.Root>
    <SearchExperience.Form />
    <SearchExperience.Status />
    <SearchExperience.Results empty={<EmptyResults />} error={<SearchError />} />
  </SearchExperience.Root>
</SearchExperience.Provider>
```

### Preserve native HTML first

Choose the correct native element before adding ARIA or JavaScript.

Use:

- `<button type="button">` for actions.
- `<a href="...">` for navigation.
- `<form>` for submission workflows.
- `<label>` associated with form controls.
- `<fieldset>` and `<legend>` for grouped controls.
- Proper heading order for document structure.
- `<ul>`, `<ol>`, and `<li>` for real lists.
- `<dialog>` only when the native dialog behavior fits the product and is implemented accessibly.

Avoid:

```html
<div role="button" tabindex="0" onclick="save()">Save</div>
<div onclick="location.href = '/settings'">Settings</div>
```

Prefer:

```html
<button type="button">Save</button>
<a href="/settings">Settings</a>
```

Use ARIA to clarify semantics that cannot be expressed natively. Do not use ARIA to disguise the wrong element.

### Make keyboard and focus behavior explicit

Any interactive component must work with keyboard, pointer, touch, screen readers, browser zoom, and reduced motion.

For overlays, dialogs, menus, popovers, comboboxes, tabs, and custom controls, ensure:

- Opening moves focus intentionally when the pattern requires it.
- Closing restores focus to a useful trigger or next task location.
- Escape behavior is predictable for dismissible surfaces.
- Tab order follows the visual and task order.
- Disabled, hidden, and inert content cannot be focused accidentally.
- Focus indicators are visible and not removed by CSS.
- Keyboard activation does not duplicate native button or link behavior.

Example modal review target:

```tsx
<Modal open={open} onOpenChange={setOpen}>
  <Modal.Title>Delete project?</Modal.Title>
  <Modal.Description>This action cannot be undone.</Modal.Description>
  <Modal.Actions>
    <button type="button" onClick={() => setOpen(false)}>Cancel</button>
    <button type="submit">Delete project</button>
  </Modal.Actions>
</Modal>
```

Review the example by asking:

- Does opening the modal set focus inside the modal?
- Does closing restore focus to the trigger?
- Is the title connected to the dialog name?
- Is the destructive action distinguishable from the cancel action?
- Does Escape close only when dismissal is allowed?

