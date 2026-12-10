# Design React component ownership and identity

Mental model, priority order, composition, compound state, stable identity and React 19 selection.

Read the [guide index](../react.md) to select adjacent decisions. The
[shared quality contract](../../../../../guides/software-quality.md) owns common engineering obligations.
Use the target project's current instructions and selected tools.

Apply [universal web semantics](../web.md) and select the actual framework version
before using a React-specific API or server/client pattern.


## React Interface Instructions

Use React for stateful interface regions, component libraries, application workflows, and interactive islands where React owns the client runtime.

Apply the universal web interface guidelines first. Use this file for React, Next.js, Remix, React Router, or React-compatible JSX UI code.

Do not apply React render-cycle rules to Solid components or Astro-only `.astro` markup.

### Mental model

React renders component functions from props, state, and context. Each render is a snapshot. Event handlers, effects, memoized values, and async callbacks close over the render that created them.

Write React so that:

- Render stays pure, cheap, and deterministic.
- State ownership is explicit.
- Composition is visible in JSX.
- Effects synchronize with external systems, not normal derivation.
- Components preserve native HTML semantics.
- Server and client handoffs are intentional.

Default to React 19 patterns for new code unless the project is pinned to React 18 or earlier.

### Work in priority order

When writing or reviewing React, reason in this order:

1. Preserve native web semantics through component abstractions.
2. Keep render pure, cheap, and deterministic.
3. Keep state ownership clear: local, URL, server, form, external store, transition, or context state.
4. Use composition instead of boolean configuration.
5. Keep effects limited to external synchronization.
6. Model async work, pending state, error recovery, and Suspense regions deliberately.
7. Preserve identity for lists, keys, IDs, refs, focus, and retained state.
8. Keep server rendering, hydration, and client handoffs stable.
9. Use memoization only when it protects real work or stable identity.

### Design component APIs around composition

Prefer small, explicit component APIs:

- Use `children` for layout composition.
- Use named compound components for stable regions.
- Use explicit variant components for meaningfully different workflows.
- Use discriminated unions for mutually exclusive prop modes.
- Use booleans only for real binary state, not structural customization.
- Keep the rendered native element clear from the API.

Avoid:

```tsx example=counterexample
<Composer
  isThread
  isEditing={false}
  showFormatting
  showAttachments
  renderFooter={() => <ThreadFooter />}
/>
```

Prefer:

```tsx
<ThreadComposer.Provider channelId={channelId}>
  <Composer.Frame>
    <Composer.Input />
    <AlsoSendToChannelField channelId={channelId} />
    <Composer.Footer>
      <Composer.Formatting />
      <Composer.Attachments />
      <Composer.Submit />
    </Composer.Footer>
  </Composer.Frame>
</ThreadComposer.Provider>
```

Use render props only when the parent must provide data back to the child.

```tsx
// Acceptable: the parent owns item iteration and gives item data to the child.
<List items={items} renderItem={(item) => <ProductRow product={item} />} />
```

For static regions, use children or named compound components instead.

### Use compound components when descendants share state

Use compound components when a family of components shares state, actions, IDs, refs, or metadata.

Keep the provider API explicit. Components that need shared state do not need to be visually nested inside the root frame, but they must be inside the provider.

This provider adapts an existing query/form owner. The caller supplies pending,
error and submit behavior; the provider owns only shared IDs and composition.
It does not invent a request implementation or leave pending state stuck true.

```tsx
import { createContext, use, useId, useMemo, type ReactNode } from "react";

/** State supplied by the application's search owner. */
interface SearchState {
  /** Current editable search text. */
  query: string;
  /** Whether the owner is processing a submitted search. */
  pending: boolean;
  /** Safe failure message, or null when there is no current error. */
  error: string | null;
}

/** Commands implemented by the search owner, including its error policy. */
interface SearchActions {
  /** Updates editable query state without starting work during render. */
  update: (query: string) => void;
  /** Starts the search; the owner observes failures and clears pending state. */
  submit: () => void;
}

/** Shared IDs and contracts used by regions inside one provider. */
interface SearchContext {
  /** Current state from the one query/form owner. */
  state: SearchState;
  /** Commands routed back to that same owner. */
  actions: SearchActions;
  /** Stable label/control association unique to this provider instance. */
  inputId: string;
  /** Stable error association unique to this provider instance. */
  errorId: string;
}

/** Context contains no state shared between unrelated search instances. */
const Context = createContext<SearchContext | null>(null);

/** Reads the nearest search provider and reports an incorrectly composed region. */
function useSearch() {
  const value = use(Context);
  if (!value) throw new Error("Search regions require Search.Provider");
  return value;
}

/** Connects composable regions to the caller's existing search owner. */
function Provider({ state, actions, children }: {
  /** Live query, pending and error values from the caller. */
  state: SearchState;
  /** Stable commands when their identity matters to consumers. */
  actions: SearchActions;
  /** Regions that share these values and IDs. */
  children: ReactNode;
}) {
  const id = useId();
  const value = useMemo(() => ({ state, actions, inputId: id, errorId: `${id}-error` }), [state, actions, id]);
  return <Context value={value}>{children}</Context>;
}

/** Renders the labeled search control and its associated current error. */
function Input() {
  const { state, actions, inputId, errorId } = useSearch();
  return (
    <>
      <label htmlFor={inputId}>Search</label>
      <input
        id={inputId}
        name="q"
        type="search"
        value={state.query}
        aria-invalid={Boolean(state.error)}
        aria-describedby={state.error ? errorId : undefined}
        onChange={(event) => actions.update(event.currentTarget.value)}
      />
      {state.error && <p id={errorId} role="alert">{state.error}</p>}
    </>
  );
}

/** Named regions for one controlled search owner. */
export const Search = { Provider, Input };
```

Review this pattern by checking:

- The context value exposes state, actions, and meta rather than implementation details.
- Consumers read the context through a typed helper with a clear missing-provider error.
- Provider values are memoized when consumers are memoized or expensive.
- State ownership is not hidden inside a leaf component that siblings need to coordinate with.

### Keep component identity stable

Do not define component functions inside another component unless you intentionally want a new component type on every render.

Avoid:

```tsx example=counterexample
function Page() {
  function Toolbar() {
    return <button type="button">Refresh</button>
  }

  return <Toolbar />
}
```

Prefer:

```tsx
/** Places the page refresh action at a stable component identity. */
function Toolbar() {
  return <button type="button">Refresh</button>
}

/** Composes the toolbar without recreating its component type. */
function Page() {
  return <Toolbar />
}
```

Nested component definitions can remount stateful children, lose focus, recreate effects, and make memoization ineffective.

### Use React 19 intentionally

For React 19 and newer:

- Accept `ref` as a normal prop in function components.
- Use `<Context value={value}>` provider syntax for new code.
- Use `use(Context)` where the project has adopted React 19 patterns.
- Keep compatibility wrappers only when the project still supports React 18.

```tsx
/** Forwards native input attributes and the React 19 ref prop unchanged. */
function TextField({ ref, ...props }: React.ComponentProps<"input">) {
  return <input ref={ref} {...props} />
}
```

Do not mix React 19-only APIs into code that must run on React 18.

