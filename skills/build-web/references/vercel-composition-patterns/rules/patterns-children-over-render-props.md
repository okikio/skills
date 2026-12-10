---
title: Prefer Composing Children Over Render Props
impact: MEDIUM
impactDescription: cleaner composition, better readability
tags: composition, children, render-props
---

## Compose static regions with children

Use children when the caller supplies structure. Use a render callback when the
owner must provide data back to that structure, such as a virtualizer's visible
item and measurement ref. Read [compound regions](architecture-compound-components.md)
for shared-state composition. Neither API is universally incorrect.


**Incorrect (render props):**

```tsx example=counterexample
function Composer({
  renderHeader,
  renderFooter,
  renderActions,
}: {
  renderHeader?: () => React.ReactNode
  renderFooter?: () => React.ReactNode
  renderActions?: () => React.ReactNode
}) {
  return (
    <form>
      {renderHeader?.()}
      <Input />
      {renderFooter ? renderFooter() : <DefaultFooter />}
      {renderActions?.()}
    </form>
  )
}

// Usage is awkward and inflexible
return (
  <Composer
    renderHeader={() => <CustomHeader />}
    renderFooter={() => (
      <>
        <Formatting />
        <Emojis />
      </>
    )}
    renderActions={() => <SubmitButton />}
  />
)
```

The static footer needs no callback protocol. It only groups the controls the
caller selects, and it leaves their state with the surrounding provider.

```tsx
/** Groups selected action controls without hiding them behind render callbacks. */
function Footer({ children }: {
  /** Existing controls in the order required by this workflow. */
  children: React.ReactNode;
}) {
  return <footer className="composer-actions">{children}</footer>;
}
```

The following call-site fragment omits application imports and the list's
implementation. The list supplies each item to the renderer, so a callback
expresses a real data dependency.

```tsx example=fragment
<List items={items} renderItem={(item) => <ProductRow product={item} />} />
```

Document callback timing, item identity and cleanup if a library can retain or
reinvoke that renderer. Do not use a callback solely to hide static JSX.
