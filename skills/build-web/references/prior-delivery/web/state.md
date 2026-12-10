# Design web state and form workflows

Forms, data states, server/client hydration and shareable URL state.

Read the [guide index](../web.md) to select adjacent decisions. The
[shared quality contract](../../../../../guides/software-quality.md) owns common engineering obligations.
Use the target project's current instructions and selected tools.

Read [native structure and priority order](structure.md) first. Select
[the renderer owner](../../renderers.md) when framework lifecycle, hydration or
reactivity matters; universal HTML guidance does not replace that contract.

## Design forms as workflows

Forms are not only inputs. They are submission workflows with validation, pending state, recovery, and browser behavior.

When writing a form, ensure:

- Every field has a label or accessible name.
- Related fields use `fieldset` and `legend` where appropriate.
- Inputs have stable `name`, `id`, and `autocomplete` values.
- Submit buttons have an explicit `type`.
- Validation errors are connected to fields, not only shown in a toast.
- Pending state prevents accidental double-submit when needed.
- Failed submission preserves user input unless clearing is safer.
- Success state is visible or navigation is explicit.
- Browser autofill, password managers, and Enter submission are not broken.

Avoid:

```tsx
<form onSubmit={submit}>
  <input placeholder="Email" />
  {error && <Toast>{error}</Toast>}
  <button>Submit</button>
</form>
```

Prefer:

```tsx
<form onSubmit={submit} noValidate>
  <label for="email">Email</label>
  <input
    id="email"
    name="email"
    type="email"
    autocomplete="email"
    aria-invalid={emailError ? "true" : undefined}
    aria-describedby={emailError ? "email-error" : undefined}
  />
  {emailError && <p id="email-error">{emailError}</p>}
  <button type="submit" disabled={isSubmitting}>Create account</button>
</form>
```

Use client-side validation to improve feedback, not to replace server validation.

## Model data states before rendering data

For every data-driven interface, design these states before writing the visual layout:

- Initial state.
- Loading state.
- Empty state.
- Partial state.
- Error state.
- Retry state.
- Refreshing or stale state.
- Success state after mutation.

Avoid hiding stable UI behind full-page spinners when only one region is loading.

```tsx
<SearchResults>
  <SearchResults.Summary />
  <SearchResults.List />
  <SearchResults.Empty />
  <SearchResults.Error />
  <SearchResults.RefreshIndicator />
</SearchResults>
```

Make error messages actionable. Say what failed, what is preserved, and what the user can do next.

## Keep server, client, and hydration scopes safe

Do not let browser-only behavior leak into server-rendered output.

Avoid reading these during server render unless the framework provides a safe abstraction:

- `window`
- `document`
- `localStorage`
- `sessionStorage`
- `matchMedia`
- viewport size
- layout measurements
- random values that affect rendered markup
- time and locale output that can differ between server and client

Use a stable server value first, then enhance on the client.

This counterexample reads browser state during a render that may execute on
the server:

```ts example=counterexample
const isDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
```

Start with the same theme snapshot on the server and the first client render.
This JSX fragment omits the framework document owner and validated
`serverTheme` value; any client refinement belongs to that owner's lifecycle.

```tsx example=fragment
<html data-theme={serverTheme} />
```

Hydration mismatches are bugs unless there is a narrow, documented reason.

## Put navigation state in the URL when it should be shareable

Use URL state for filters, tabs, pages, search queries, selected entities, sort order, and any state the user expects to share, bookmark, refresh, or restore.

Use local component state for ephemeral UI such as open menus, temporary drafts, hover state, and focus state.

Example:

```txt
/products?q=paperback&sort=newest&page=2
```

This is better than hiding the query, sort, and page inside local state when the page itself represents search results.

