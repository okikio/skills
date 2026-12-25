---
title: Lift State into Provider Components
impact: HIGH
impactDescription: enables state sharing outside component boundaries
tags: composition, state, context, providers
---

## Lift state to the nearest shared owner

When a preview and submit action need a draft, place its provider above all
three regions. Visual nesting does not determine state ownership. Read the
[context contract](state-context-interface.md) and
[state adapter](state-decouple-implementation.md) before wiring the example.


**Incorrect (state trapped inside component):**

```tsx example=counterexample
function ForwardMessageComposer() {
  const [state, setState] = useState(initialState)
  const forwardMessage = useForwardMessage()

  return (
    <Composer.Frame>
      <Composer.Input />
      <Composer.Footer />
    </Composer.Frame>
  )
}

// Problem: How does this button access composer state?
function ForwardMessageDialog() {
  return (
    <Dialog>
      <ForwardMessageComposer />
      <MessagePreview /> {/* Needs composer state */}
      <DialogActions>
        <CancelButton />
        <ForwardButton /> {/* Needs to call submit */}
      </DialogActions>
    </Dialog>
  )
}
```

**Incorrect (useEffect to sync state up):**

```tsx example=counterexample
function ForwardMessageDialog() {
  const [input, setInput] = useState('')
  return (
    <Dialog>
      <ForwardMessageComposer onInputChange={setInput} />
      <MessagePreview input={input} />
    </Dialog>
  )
}

function ForwardMessageComposer({ onInputChange }) {
  const [state, setState] = useState(initialState)
  useEffect(() => {
    onInputChange(state.input) // Sync on every change 😬
  }, [state.input])
}
```

**Incorrect (reading state from ref on submit):**

```tsx example=counterexample
function ForwardMessageDialog() {
  const stateRef = useRef(null)
  return (
    <Dialog>
      <ForwardMessageComposer stateRef={stateRef} />
      <ForwardButton onPress={() => submit(stateRef.current)} />
    </Dialog>
  )
}
```

The fragment assumes a complete `ForwardProvider`, the shared `Composer` and a
validated `Preview` renderer from the application. Their implementations are
omitted. The same owner handles submission from either the form or an external
button, including duplicate activation and failure recovery.

```tsx example=fragment
/** Shows the draft outside the form while reading the same provider state. */
function MessagePreview() {
  const { state } = useComposer();
  return <Preview message={state.input} attachments={state.attachments} />;
}

/** Routes the external action to the same submission owner as the native form. */
function ForwardButton() {
  const { state, actions } = useComposer();
  return <button type="button" disabled={state.pending} onClick={actions.submit}>Forward</button>;
}

/** Keeps the editor, preview and external action under one draft lifetime. */
function ForwardPanel() {
  return (
    <ForwardProvider>
      <section aria-label="Forward message">
        <Composer.Frame><Composer.Input /></Composer.Frame>
        <MessagePreview />
        <ForwardButton />
      </section>
    </ForwardProvider>
  );
}
```

A modal variant must also use the installed dialog's title, focus, dismissal and
pending-close contracts. Lifting state does not supply those browser behaviors.
Use the [accessibility owner](https://github.com/okikio/skills/blob/c9e7840b1eb3fc38715a244ae98eac5a4880d0c5/standard/skills/accessibility/SKILL.md) when composing
an overlay rather than treating a generic `Dialog` tag as a complete dialog.
