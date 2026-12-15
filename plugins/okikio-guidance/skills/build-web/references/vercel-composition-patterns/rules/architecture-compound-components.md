---
title: Use Compound Components
impact: HIGH
impactDescription: enables flexible composition without prop drilling
tags: composition, compound-components, architecture
---

## Compose regions around shared state

Use compound components when descendants need the same state, actions, IDs or
refs. Plain children and props remain sufficient for static layout. Read the
[context contract](state-context-interface.md) before adapting the fragments below.


**Incorrect (monolithic component with render props):**

```tsx example=counterexample
function Composer({
  renderHeader,
  renderFooter,
  renderActions,
  showAttachments,
  showFormatting,
  showEmojis,
}: Props) {
  return (
    <form>
      {renderHeader?.()}
      <Input />
      {showAttachments && <Attachments />}
      {renderFooter ? (
        renderFooter()
      ) : (
        <Footer>
          {showFormatting && <Formatting />}
          {showEmojis && <Emojis />}
          {renderActions?.()}
        </Footer>
      )}
    </form>
  )
}
```

The positive fragment assumes `Context`, `ComposerValue`, `useComposer` and
`Input` from that context example. Their declarations and React imports are
omitted. The caller's state owner handles async work and errors.

```tsx example=fragment
/** Connects regions to one caller-owned draft and mutation lifecycle. */
function Provider({ children, ...value }: ComposerValue & {
  /** All regions that should share this composer instance. */
  children: React.ReactNode;
}) {
  return <Context value={value}>{children}</Context>;
}

/** Uses native form submission while routing the action to the shared owner. */
function Frame({ children }: {
  /** Input and action regions inside this native form. */
  children: React.ReactNode;
}) {
  const { actions } = useComposer();
  return <form onSubmit={(event) => {
    event.preventDefault();
    actions.submit();
  }}>{children}</form>;
}

/** Groups caller-selected controls without owning their state. */
function Footer({ children }: {
  /** Formatting, attachment or submission controls selected for this workflow. */
  children: React.ReactNode;
}) {
  return <footer>{children}</footer>;
}

/** Submits through the surrounding form and reflects the shared pending state. */
function Submit() {
  const { state } = useComposer();
  return <button type="submit" disabled={state.pending}>Send</button>;
}

/** Public regions share the provider contract while keeping layout explicit. */
export const Composer = { Provider, Frame, Input, Footer, Submit };
```

The call-site fragment assumes state, actions and metadata from an existing
owner. Additional formatting or attachment controls can be composed as children.

```tsx example=fragment
<Composer.Provider state={state} actions={actions} meta={meta}>
  <Composer.Frame>
    <Composer.Input />
    <Composer.Footer><Composer.Submit /></Composer.Footer>
  </Composer.Frame>
</Composer.Provider>
```

This keeps workflow choices visible in JSX. It does not eliminate all
conditionals or automatically prevent invalid states. Test the shared contract
and each supported composition, including missing providers and native submit.
