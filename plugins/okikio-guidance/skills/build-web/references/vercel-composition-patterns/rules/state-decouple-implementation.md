---
title: Decouple State Management from UI
impact: MEDIUM
impactDescription: enables swapping state implementations without changing UI
tags: composition, state, architecture
---

## Adapt state ownership behind the component contract

A provider adapts the state owner to the UI contract. Regions should not each
create another store or independently synchronize the same draft. Read the
[context interface](state-context-interface.md) and
[compound regions](architecture-compound-components.md) first.


**Incorrect (UI coupled to state implementation):**

```tsx example=counterexample
function ChannelComposer({ channelId }: { channelId: string }) {
  // UI component knows about global state implementation
  const state = useGlobalChannelState(channelId)
  const { submit, updateInput } = useChannelSync(channelId)

  return (
    <Composer.Frame>
      <Composer.Input
        value={state.input}
        onChange={(text) => sync.updateInput(text)}
      />
      <Composer.Submit onPress={() => sync.submit()} />
    </Composer.Frame>
  )
}
```

This fragment assumes `useChannel` is the project's existing channel owner and
`Composer` implements the linked interface. Their imports are omitted.
`useChannel` returns validated state plus synchronous commands that observe
async failures; it also owns channel-change cleanup and draft reset policy.

```tsx example=fragment
import { useId, useRef, type ReactNode } from "react";

/** Adapts one channel owner and creates DOM metadata for this mounted composer. */
function ChannelProvider({ channelId, children }: {
  /** Authorized channel identity; the state owner handles identity changes. */
  channelId: string;
  /** Regions that share the selected channel's draft. */
  children: ReactNode;
}) {
  const { state, update, submit } = useChannel(channelId);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const id = useId();
  return (
    <Composer.Provider
      state={state}
      actions={{ update, submit }}
      meta={{ inputRef, inputId: id, errorId: `${id}-error` }}
    >
      {children}
    </Composer.Provider>
  );
}

/** Composes the channel workflow without depending on the underlying store library. */
function Channel({ channelId }: {
  /** Current channel whose draft and actions the provider exposes. */
  channelId: string;
}) {
  return (
    <ChannelProvider channelId={channelId}>
      <Composer.Frame>
        <Composer.Input />
        <Composer.Footer><Composer.Submit /></Composer.Footer>
      </Composer.Frame>
    </ChannelProvider>
  );
}
```

A forwarding provider can adapt a local draft through the same interface. It
still needs all required metadata and complete pending/error behavior. Do not
claim two providers are interchangeable merely because their happy-path input
and submit methods have similar names. Confirm reset, disposal and authority.
