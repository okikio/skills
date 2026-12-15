---
title: Define Generic Context Interfaces for Dependency Injection
impact: HIGH
impactDescription: enables dependency-injectable state across use-cases
tags: composition, context, state, typescript, dependency-injection
---

## Give composed regions one explicit context contract

A context interface describes what the UI can read and change. It need not expose
whether state comes from a local form, a shared store or a server-backed query.
Read [compound regions](architecture-compound-components.md) to compose this
contract, and [state ownership](state-decouple-implementation.md) to adapt it.

The TypeScript fragment assumes the application's validated `Attachment` type.
Its schema import is omitted. UI callbacks and refs are live behavior, so this
context is a TypeScript interface rather than a serialized-data schema.

```tsx example=fragment
import { createContext, use, type RefObject } from "react";

/** Visible draft state supplied by one composer owner. */
interface ComposerState {
  /** Current message draft, including unsent edits. */
  input: string;
  /** Validated attachments owned by this draft. */
  attachments: readonly Attachment[];
  /** Whether the owner is processing a submission. */
  pending: boolean;
  /** Display-safe failure message; null when no failure is current. */
  error: string | null;
}

/** Commands route changes back to the same draft and mutation owner. */
interface ComposerActions {
  /** Replaces draft text without changing submission state. */
  update: (text: string) => void;
  /** Validates and submits; observes rejection and resets pending state. */
  submit: () => void;
}

/** DOM associations belong to one mounted provider instance. */
interface ComposerMeta {
  /** Optional focus target; null until the textarea is mounted. */
  inputRef: RefObject<HTMLTextAreaElement | null>;
  /** Unique label/control ID, created with the framework's stable ID utility. */
  inputId: string;
  /** Unique error-message ID linked only while an error exists. */
  errorId: string;
}

/** Shared UI contract independent of a particular state library. */
interface ComposerValue {
  /** Current draft and submission state. */
  state: ComposerState;
  /** Commands implemented by the owner. */
  actions: ComposerActions;
  /** DOM refs and IDs for the current mounted instance. */
  meta: ComposerMeta;
}

/** Missing providers remain distinguishable from a valid empty draft. */
const Context = createContext<ComposerValue | null>(null);

/** Reads this region's composer and rejects missing-provider composition. */
function useComposer(): ComposerValue {
  const value = use(Context);
  if (!value) throw new Error("Composer regions require Composer.Provider");
  return value;
}
```

The native input consumes that contract. The fragment omits the declarations
above and assumes it is part of the same component module.

```tsx example=fragment
/** Binds the draft textarea, its label and its current validation message. */
function Input({ placeholder }: {
  /** Optional writing hint; the visible label remains the accessible name. */
  placeholder?: string;
} = {}) {
  const { state, actions, meta } = useComposer();
  return (
    <>
      <label htmlFor={meta.inputId}>Message</label>
      <textarea
        id={meta.inputId}
        ref={meta.inputRef}
        value={state.input}
        placeholder={placeholder}
        aria-invalid={Boolean(state.error)}
        aria-describedby={state.error ? meta.errorId : undefined}
        onChange={(event) => actions.update(event.currentTarget.value)}
      />
      {state.error && <p id={meta.errorId} role="alert">{state.error}</p>}
    </>
  );
}
```

A local forwarding dialog and a synchronized channel may both implement the
interface. That shared shape does not make their lifecycle identical: define
reset, session/tenant change, pending-close, retry and disposal in each provider.
Actions must observe async failures before returning control to ordinary event
handlers. Do not destructure a nullable context without a guard.

A preview or submit control can sit outside the visual frame while remaining
inside the provider. Use [lifting state](state-lift-state.md) for that layout.
