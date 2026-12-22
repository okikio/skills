---
title: Create Explicit Component Variants
impact: MEDIUM
impactDescription: self-documenting code, no hidden conditionals
tags: composition, variants, architecture
---

## Give different workflows explicit component entrypoints

A named variant helps the reader identify the provider, visible controls and
actions. Read [structural flags](architecture-avoid-boolean-props.md) and
[state adapters](state-decouple-implementation.md) before adding a variant.
Prefer a small set of meaningful workflows over one component per tiny style.


**Incorrect (one component, many modes):**

```tsx example=counterexample
// What does this component actually render?
<Composer
  isThread
  isEditing={false}
  channelId='abc'
  showAttachments
  showFormatting={false}
/>
```

The fragment assumes application `ThreadProvider`, `EditProvider` and actions,
plus the shared Composer regions. Those implementations and imports are omitted.
Each provider implements the same UI contract and owns its workflow's failures.

```tsx example=fragment
/** Owns the thread workflow, including its optional parent-channel copy. */
function Thread({ channelId }: {
  /** Authorized thread parent used by both the provider and copy control. */
  channelId: string;
}) {
  return (
    <ThreadProvider channelId={channelId}>
      <Composer.Frame>
        <Composer.Input />
        <CopyToChannel channelId={channelId} />
        <Composer.Footer><Composer.Submit /></Composer.Footer>
      </Composer.Frame>
    </ThreadProvider>
  );
}

/** Composes editing with explicit save and cancel actions. */
function Edit({ messageId }: {
  /** Existing message identity; the provider rechecks edit authority. */
  messageId: string;
}) {
  return (
    <EditProvider messageId={messageId}>
      <Composer.Frame>
        <Composer.Input />
        <Composer.Footer><CancelEdit /><SaveEdit /></Composer.Footer>
      </Composer.Frame>
    </EditProvider>
  );
}
```

Use a route or product decision to select the appropriate variant. Explicit
components reduce hidden structural choices; they do not prove that impossible
states have been excluded. Test the state transitions and provider contracts.
