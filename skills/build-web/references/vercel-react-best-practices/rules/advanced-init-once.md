---
title: Give Application Startup One Owner
impact: LOW-MEDIUM
impactDescription: avoids repeating application startup on component remount
tags: initialization, useEffect, app-startup, side-effects
---

## Give Application Startup One Owner

A component effect owns work for that component's lifetime. It can run again
after a remount, and development Strict Mode checks setup and cleanup. Put
application startup in the explicit application entrypoint when it must run
before the root renders. Reusable modules should define behavior without
starting browser work at import time.

**Incorrect (application startup tied to a component mount):**

```tsx example=counterexample
function App() {
  useEffect(() => {
    restorePreferences();
  }, []);
  return <Routes />;
}
```

The browser entrypoint below restores non-sensitive preferences once for this
root. The preference reader and application component are omitted. The reader
must validate stored data, handle unavailable storage, and return defaults.
This is a client-only entrypoint; an SSR application needs its framework's
hydration setup and a matching initial server snapshot.

```tsx example=fragment
import { createRoot } from "react-dom/client";

const container = document.getElementById("root");
if (!container) throw new Error("The application root is missing.");

// The entrypoint owns startup; a component remount does not repeat it.
const preferences = restorePreferences();
createRoot(container).render(<App preferences={preferences} />);
```

Do not guard subscriptions with a permanent module boolean. Subscriptions
still need cleanup and must restart after a remount. Tests, multiple roots,
and hot reload also need an explicit owner rather than a hidden shared flag.

Reference: [React application initialization](https://react.dev/learn/you-might-not-need-an-effect#initializing-the-application).
