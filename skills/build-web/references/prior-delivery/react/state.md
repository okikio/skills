# Own React state and user interactions

Pure rendering, state owners, events, forms, keys, IDs and refs.

Read the [guide index](../react.md) to select adjacent decisions. The
[shared quality contract](../../../../../guides/software-quality.md) owns common engineering obligations.
Use the target project's current instructions and selected tools.

Read the [React model and priority order](components.md) first. Apply
[universal web semantics](../web.md) and select the actual framework version
before using a React-specific API or server/client pattern.

## Keep render pure and derived state out of effects

Compute values during render when they are cheap and pure.

Avoid:

```tsx example=counterexample
/** Derives the current cart total from validated line amounts. */
function CartSummary({ items }: {
  /** Lines whose price already includes quantity, in the cart's currency units. */
  items: CartItem[];
}) {
  const [total, setTotal] = useState(0)

  useEffect(() => {
    setTotal(items.reduce((sum, item) => sum + item.price, 0))
  }, [items])

  return <p>{total}</p>
}
```

Prefer:

```tsx
/** Derives the current cart total from validated line amounts. */
function CartSummary({ items }: {
  /** Lines whose price already includes quantity, in the cart's currency units. */
  items: CartItem[];
}) {
  const total = items.reduce((sum, item) => sum + item.price, 0)
  return <p>{total}</p>
}
```

Use `useMemo` only when the derivation is expensive or the stable identity matters for downstream memoization.

## Choose the right state owner

Before adding state, identify what kind of state it is:

- Local UI state: open menus, selected local tab, draft input.
- URL state: query, filters, sorting, pagination, selected route entity.
- Server state: fetched data, cache, invalidation, background refresh.
- Form state: field values, validation, submission, optimistic mutation.
- External state: browser API, subscription, socket, store, media query.
- Transition state: non-urgent UI updates.
- Context state: state shared by a component family.

Keep state as close as possible to its real owner, but lift it when siblings or descendants need to coordinate.

Avoid copying props into state unless there is an explicit reset or draft workflow.

## Handle events with native semantics

Use native event behavior wherever possible.

Ensure:

- Actions are buttons.
- Navigation is anchors or router links that preserve anchor behavior.
- Form submit uses form semantics.
- Event handlers use `event.currentTarget` when reading from the bound element.
- Prevent default only when replacing native behavior intentionally.
- Async handlers guard stale state when user intent can change before the promise resolves.

This fragment uses React state and a ref for duplicate-activation protection.
The caller's save adapter validates and persists the change; its import is omitted.

```tsx example=fragment
/** Runs one local save at a time and gives a failed save a visible recovery path. */
function SaveButton({ onSave }: {
  /** Resolves after persistence succeeds; rejects when the caller should retry. */
  onSave: () => Promise<void>;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const active = useRef(false);

  /** Observes the save result; the server remains responsible for idempotency. */
  async function save() {
    if (active.current) return;
    active.current = true;
    setPending(true);
    setError(null);
    try {
      await onSave();
    } catch {
      setError("The changes could not be saved. Try again.");
    } finally {
      active.current = false;
      setPending(false);
    }
  }

  return (
    <>
      <button type="button" disabled={pending} onClick={save}>
        {pending ? "Saving…" : "Save"}
      </button>
      {error && <p role="alert">{error}</p>}
    </>
  );
}
```

## Design forms with pending, validation, and recovery

Use native forms first. Add React state where the workflow needs live validation, dependent UI, optimistic mutation, or pending display.

When using React 19 form features, ensure Actions, pending state, optimistic state, and server functions preserve progressive behavior where the framework supports it.

```tsx
/** Uses the form action owner for validation, persistence and recovery. */
function ProfileForm({ action }: {
  /** Existing React form Action; rejects or returns errors through its form owner. */
  action: (formData: FormData) => Promise<void>;
}) {
  const id = useId();
  return (
    <form action={action}>
      <label htmlFor={id}>Display name</label>
      <input id={id} name="displayName" autoComplete="name" />
      <SubmitButton />
    </form>
  )
}
```

When using controlled fields, keep per-keystroke work cheap.

```tsx
/** Keeps an independently labeled search input responsive per keystroke. */
function SearchField() {
  const id = useId();
  const [query, setQuery] = useState("")

  return (
    <label>
      Search
    <input
      id={id}
      type="search"
      name="q"
      value={query}
      onChange={(event) => setQuery(event.currentTarget.value)}
    />
    </label>
  )
}
```

Review forms for:

- Double-submit protection.
- Accessible field errors.
- Stable IDs.
- Autofill compatibility.
- Preserved input on failure.
- Clear success and retry behavior.

## Preserve list identity with keys

Keys must represent stable item identity, not array position, when order can change.

Avoid:

```tsx example=counterexample
{items.map((item, index) => (
  <CartRow key={index} item={item} />
))}
```

Prefer:

```tsx
{items.map((item) => (
  <CartRow key={item.id} item={item} />
))}
```

Review lists by testing insert, remove, sort, filter, reorder, and pagination. Focus, input state, animation state, and optimistic updates should stay attached to the right item.

## Use IDs and refs for identity, not state escape hatches

Use stable IDs for labels, descriptions, controls, and error messages. Use framework or project helpers when server rendering requires stable IDs.

Use refs for DOM integration:

- Focus management.
- Measurement after layout.
- Imperative browser APIs.
- Third-party widgets.

Avoid refs for reading component state on submit when state should be lifted or stored in the form.

```tsx
/** Demonstrates an explicit focus action without using refs as form state. */
function FocusableInput() {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null)

  return (
    <>
      <label htmlFor={id}>Search</label>
      <input id={id} ref={inputRef} />
      <button type="button" onClick={() => inputRef.current?.focus()}>
        Focus input
      </button>
    </>
  )
}
```

