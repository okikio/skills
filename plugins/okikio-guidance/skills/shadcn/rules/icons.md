# Icons

Use [component composition](composition.md) for interactive controls. A decorative
icon beside visible text needs no separate name; an icon-only action does.

**Always use the project's configured `iconLibrary` for imports.** Check the `iconLibrary` field from project context: `lucide` → `lucide-react`, `tabler` → `@tabler/icons-react`, etc. Never assume `lucide-react`.

---

## Icons in Button use data-icon attribute

Add `data-icon="inline-start"` (prefix) or `data-icon="inline-end"` (suffix) to the icon. No sizing classes on the icon.

**Incorrect:**

```tsx example=counterexample
<Button>
  <SearchIcon className="mr-2 size-4" />
  Search
</Button>
```

**Correct:**

```tsx
<>
<Button>
  <SearchIcon aria-hidden="true" data-icon="inline-start"/>
  Search
</Button>

<Button>
  Next
  <ArrowRightIcon aria-hidden="true" data-icon="inline-end"/>
</Button>
</>
```

---

## No sizing classes on icons inside components

Components handle icon sizing via CSS. Don't add `size-4`, `w-4 h-4`, or other sizing classes to icons inside `Button`, `DropdownMenuItem`, `Alert`, `Sidebar*`, or other shadcn components. Unless the user explicitly asks for custom icon sizes.

**Incorrect:**

```tsx example=counterexample
<>
<Button>
  <SearchIcon className="size-4" data-icon="inline-start" />
  Search
</Button>

<DropdownMenuItem>
  <SettingsIcon className="mr-2 size-4" />
  Settings
</DropdownMenuItem>
</>
```

**Correct:**

```tsx
<>
<Button>
  <SearchIcon aria-hidden="true" data-icon="inline-start" />
  Search
</Button>

<DropdownMenuItem>
  <SettingsIcon aria-hidden="true" />
  Settings
</DropdownMenuItem>
</>
```

---

## Pass icons as component objects, not string keys

Use `icon={CheckIcon}`, not a string key to a lookup map.

**Incorrect:**

```tsx example=counterexample
const iconMap = {
  check: CheckIcon,
  alert: AlertIcon,
}

function StatusBadge({ icon }: { icon: string }) {
  const Icon = iconMap[icon]
  return <Icon />
}

<StatusBadge icon="check" />
```

**Correct:**

```tsx
// Import from the project's configured iconLibrary (e.g. lucide-react, @tabler/icons-react).
import { CheckIcon } from "lucide-react"

/** Displays a named status with a decorative icon supplied by the caller. */
function StatusBadge({ icon: Icon, label }: {
  /** Installed SVG icon component; its props must support aria-hidden. */
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  /** Visible status text, independent of the icon shape or color. */
  label: string;
}) {
  return <span><Icon aria-hidden="true" /> {label}</span>;
}

<StatusBadge icon={CheckIcon} label="Complete" />
```
