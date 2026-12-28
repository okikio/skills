# Verify React lifecycle and async behavior

Effects, transitions, Suspense, focus, server/client contracts, styling, memoization and behavior tests.

Read the [guide index](../react.md) to select adjacent decisions. The
[shared quality contract](../../../../../guides/software-quality.md) owns common engineering obligations.
Use the target project's current instructions and selected tools.

Read the [React model and priority order](components.md) first. Apply
[universal web semantics](../web.md) and select the actual framework version
before using a React-specific API or server/client pattern.

## Use effects only for external systems

The [lint rules for components](../../../../../references/tools/lint.md#components-and-pages)
find an effect that belongs in an event handler, and an effect without its cleanup.

Effects are for synchronization with systems outside React:

- DOM APIs not expressible in JSX.
- Subscriptions.
- Event listeners.
- Timers.
- Observers.
- Third-party widgets.
- Network connections owned by the component lifecycle.

Every effect should answer:

1. What external system is being synchronized?
2. What starts the synchronization?
3. What stops it?
4. Which dependencies intentionally retrigger it?

```tsx
useEffect(() => {
  const controller = new AbortController()

  window.addEventListener("resize", handleResize, { signal: controller.signal })

  return () => controller.abort()
}, [])
```

Avoid effect chains that copy state from one place to another when render calculation, event handlers, or derived values would be clearer.

## Model async UI, transitions, and scheduling

Async UI should distinguish pending work from completed state.

Use transitions for non-urgent UI updates that should not block urgent input. Do not use transitions for controlled text input updates.

```tsx
/** Keeps text entry urgent while rendering results through a transition. */
function ProductSearch() {
  const id = useId();
  const [query, setQuery] = useState("")
  const [resultsQuery, setResultsQuery] = useState("")
  const [isPending, startTransition] = useTransition()

  return (
    <>
      <label htmlFor={id}>Search products</label>
      <input
        id={id}
        type="search"
        value={query}
        onChange={(event) => {
          const next = event.currentTarget.value
          setQuery(next)
          startTransition(() => setResultsQuery(next))
        }}
      />
      {isPending && <p role="status">Updating results…</p>}
      <Results query={resultsQuery} />
    </>
  )
}
```

Guard against stale async results overwriting newer user intent. The fragment
assumes query state, setters and an abort-aware `fetchResults` adapter from the
application; imports and response-schema validation are omitted.

```tsx example=fragment
useEffect(() => {
  const controller = new AbortController()

  fetchResults(query, { signal: controller.signal })
    .then((results) => {
      if (!controller.signal.aborted) setResults(results)
    })
    .catch((error) => {
      if (!controller.signal.aborted) setError(error)
    })

  return () => controller.abort()
}, [query])
```

## Place Suspense and error mappers around recoverable regions

Use Suspense for meaningful loading regions, not as a blanket replacement for the entire app when stable layout can remain visible.

```tsx
<DashboardShell>
  <Suspense fallback={<PanelSkeleton label="Loading invoices" />}>
    <InvoicePanel />
  </Suspense>
</DashboardShell>
```

Use error mappers around product recovery regions. The fallback should explain what failed and offer a reset, retry, or navigation path when possible.

Avoid full-page fallbacks that hide navigation or stable context unnecessarily.

## Use portals without losing focus or accessibility

Portals are appropriate for overlays, modals, popovers, tooltips, and layered UI that needs to escape clipping or stacking context.

When using portals, ensure:

- The logical owner still controls open state.
- Focus is moved and restored correctly.
- Background content is inert or otherwise inaccessible when modal behavior requires it.
- Escape, outside click, and route changes have defined behavior.
- Stacking and scroll locking are deliberate.
- The portal content has the right accessible name and description.

```tsx
<Dialog.Root open={open} onOpenChange={setOpen}>
  <Dialog.Trigger>Open settings</Dialog.Trigger>
  <Dialog.Portal>
    <Dialog.Content aria-labelledby="settings-title">
      <h2 id="settings-title">Settings</h2>
      <button type="button" onClick={() => setOpen(false)}>Close</button>
    </Dialog.Content>
  </Dialog.Portal>
</Dialog.Root>
```

## Keep server and client handoffs explicit

For frameworks with server components or route loaders, keep browser-only code out of server-only modules.

Ensure:

- Server-rendered markup matches initial client markup.
- Browser APIs are read in client-safe code.
- Client components are as narrow as possible.
- Serializable props cross server-client handoffs.
- Secrets, tokens, and privileged data never enter client bundles.
- Random IDs, dates, locale output, media query values, and viewport values cannot create accidental hydration mismatch.

Hydration warnings need a concrete root cause and a narrow fix.

## Style React components through state and semantics

Expose `className`, style, refs, data attributes, and accessibility props when wrapper components need to be reusable.

Keep visual state tied to real state:

```tsx
<button
  type="button"
  aria-pressed={selected}
  data-state={selected ? "selected" : "idle"}
  className={cn("view-button", selected && "view-button--selected")}
>
  List view
</button>
```

Avoid class strings so complex that state relationships become unreadable. Use a project variant helper when it clarifies the state map.

## Use memoization as a tool, not a default

Use `memo`, `useMemo`, and `useCallback` when they protect a measured cost, stabilize identity for a memoized child, or prevent unnecessary expensive work.

Avoid using memoization to hide impure render logic or unstable component API design.

```tsx
const visibleItems = useMemo(
  () => expensiveFilter(items, query),
  [items, query],
)
```

Review performance by looking for:

- Large subtrees rerendering from small state changes.
- Context values recreated on every render when consumers are expensive.
- Expensive derivations recomputed per keystroke.
- Unstable callbacks passed into memoized children.
- Client components or hydrated islands that could be server-rendered or static.

## Test React through user behavior

Test:

- Composed component APIs with real children.
- Provider state and missing-provider errors.
- Forms and validation.
- List identity after reorder.
- Portals and focus restoration.
- Suspense, error, empty, pending, and success states.
- Server-client handoffs when applicable.
- Accessible names and keyboard behavior.

Prefer DOM-facing tests over implementation snapshots.

## Review what you wrote

Before considering React UI complete, ask:

- Does the component render the correct native element for each interaction?
- Is state owned by the right parent, URL, server cache, form, or provider?
- Did composition replace boolean structural modes?
- Are effects only synchronizing external systems?
- Are async states visible and recoverable?
- Are keys, refs, IDs, and focus stable?
- Are server/client handoffs explicit and safe?
- Is memoization justified by cost or identity?

For every important finding, show the concrete React fix.

## React anti-patterns to avoid

Avoid:

- Boolean prop modes for structural variation.
- Nested component definitions that remount children.
- Derived state written through effects.
- Effects used for event handling.
- Missing cleanup for listeners, observers, timers, and subscriptions.
- Index keys for reorderable lists.
- Context values recreated carelessly for expensive consumers.
- Controlled inputs tied to expensive synchronous work.
- Browser APIs in server render.
- Full-page Suspense hiding stable UI unnecessarily.
- Portals without focus or dismissal behavior.
- `div` buttons and click-only navigation.
