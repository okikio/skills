---
title: Preserve Inactive UI with Activity
impact: MEDIUM
impactDescription: retains local state and DOM while inactive effects are stopped
tags: rendering, activity, visibility, state-preservation
---

## Preserve Inactive UI with Activity

Use React's `Activity` when inactive content should retain state and DOM.
Check that the installed React version supplies this API. Hidden content is
not an active background screen: its effects are cleaned up and restarted
when visible, and updates can be deferred. This does not eliminate rendering
work or replace a dialog or menu's accessibility and focus behavior.

This fragment omits the application's `Editor` component. The page owner
controls which panel is visible and must restore focus appropriately.

```tsx example=fragment
import { Activity } from "react";

/** Retain an editor's local state while another panel is active. */
function EditorPanel({ visible }: {
  /** Whether this panel participates in the visible interaction flow. */
  visible: boolean;
}) {
  return (
    <Activity mode={visible ? "visible" : "hidden"}>
      <Editor />
    </Activity>
  );
}
```

Reference: [React Activity](https://react.dev/reference/react/Activity).
