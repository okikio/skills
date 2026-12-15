---
title: Avoid Boolean Prop Proliferation
impact: CRITICAL
impactDescription: prevents unmaintainable component variants
tags: composition, props, architecture
---

## Use composition for structural variants

Independent Boolean flags create combinations callers and reviewers must
understand. Some combinations may be invalid. Keep real binary state, such as
`disabled`, Boolean; express different workflows through explicit compositions
or a discriminated contract. Read [explicit variants](patterns-explicit-variants.md)
and the [shared regions](architecture-compound-components.md).


**Incorrect (boolean props create exponential complexity):**

```tsx example=counterexample
function Composer({
  onSubmit,
  isThread,
  channelId,
  isDMThread,
  dmId,
  isEditing,
  isForwarding,
}: Props) {
  return (
    <form>
      <Header />
      <Input />
      {isDMThread ? (
        <AlsoSendToDMField id={dmId} />
      ) : isThread ? (
        <AlsoSendToChannelField id={channelId} />
      ) : null}
      {isEditing ? (
        <EditActions />
      ) : isForwarding ? (
        <ForwardActions />
      ) : (
        <DefaultActions />
      )}
      <Footer onSubmit={onSubmit} />
    </form>
  )
}
```

The fragment assumes the linked Composer contract plus application-owned
formatting and channel-copy controls. Imports and their implementation are
omitted; a matching provider surrounds each workflow.

```tsx example=fragment
/** Composes the ordinary channel draft with optional attachment controls. */
function Channel() {
  return (
    <Composer.Frame>
      <Composer.Input />
      <Composer.Footer><Attachments /><Formatting /><Composer.Submit /></Composer.Footer>
    </Composer.Frame>
  );
}

/** Adds the thread-specific choice without a mode flag on the shared editor. */
function Thread({ channelId }: {
  /** Authorized parent channel offered by the additional copy-to-channel control. */
  channelId: string;
}) {
  return (
    <Composer.Frame>
      <Composer.Input />
      <CopyToChannel channelId={channelId} />
      <Composer.Footer><Formatting /><Composer.Submit /></Composer.Footer>
    </Composer.Frame>
  );
}
```

An edit workflow can compose its own cancel/save actions under the same regions
when the state contract fits. Composition makes structure explicit; validation
and state-machine rules still decide which transitions are legal.
