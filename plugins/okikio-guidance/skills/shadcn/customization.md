# Customization & Theming

Components reference semantic CSS variable tokens. Change the variables to change every component.

## Contents

- How it works (CSS variables → Tailwind utilities → components)
- Color variables and OKLCH format
- Dark mode setup
- Changing the theme (presets, CSS variables)
- Adding custom colors (Tailwind v3 and v4)
- Border radius
- Customizing components (variants, className, wrappers)
- Checking for updates

---

## How It Works

1. CSS variables defined in `:root` (light) and `.dark` (dark mode).
2. Tailwind maps them to utilities: `bg-primary`, `text-muted-foreground`, etc.
3. Components use these utilities: changing a variable changes all components that reference it.

---

## Color Variables

Paired surface and text tokens follow the `name` / `name-foreground` convention. Border, focus and chart tokens serve different roles. The base variable is for backgrounds, `-foreground` is for text/icons on that background.

| Variable                                     | Purpose                          |
| -------------------------------------------- | -------------------------------- |
| `--background` / `--foreground`              | Page background and default text |
| `--card` / `--card-foreground`               | Card surfaces                    |
| `--primary` / `--primary-foreground`         | Primary buttons and actions      |
| `--secondary` / `--secondary-foreground`     | Secondary actions                |
| `--muted` / `--muted-foreground`             | Muted/disabled states            |
| `--accent` / `--accent-foreground`           | Hover and accent states          |
| `--destructive` / `--destructive-foreground` | Error and destructive actions    |
| `--border`                                   | Default border color             |
| `--input`                                    | Form input borders               |
| `--ring`                                     | Focus ring color                 |
| `--chart-1` through `--chart-5`              | Chart/data visualization         |
| `--sidebar-*`                                | Sidebar-specific colors          |
| `--surface` / `--surface-foreground`         | Secondary surface                |

Colors use OKLCH: `--primary: oklch(0.205 0 0)` where values are lightness (0–1), chroma (0 = gray), and hue (0–360).

---

## Dark Mode

Reuse the existing theme owner. For a Next.js project using `next-themes`, place its provider in a Client Component. The fragment below omits the enclosing component and its `children` prop; the root layout owns the document and hydration setup described in the [official guide](https://ui.shadcn.com/docs/dark-mode/next).

```tsx example=fragment
"use client";

import { ThemeProvider } from "next-themes";

<ThemeProvider attribute="class" defaultTheme="system" enableSystem>
  {children}
</ThemeProvider>
```

---

## Changing the Theme

Inspect the current preset and preview affected files before applying a replacement. Use the configured package runner for these CLI examples.

```bash
# Apply a preset code from ui.shadcn.com.
npx shadcn@latest apply --preset a2r6bw

# Positional shorthand also works.
npx shadcn@latest apply a2r6bw

# Switch to a named preset and overwrite existing components.
npx shadcn@latest apply --preset nova

# Preserve existing components instead.
npx shadcn@latest init --preset nova --force --no-reinstall

# Use a custom theme URL.
npx shadcn@latest apply --preset "https://ui.shadcn.com/init?base=radix&style=nova&theme=blue&..."
```

For a token-only change, edit the existing `tailwindCssFile` reported by project context.

---

## Adding Custom Colors

Add variables to the file at `tailwindCssFile` from `npx shadcn@latest info` (typically `globals.css`). Never create a new CSS file for this.

```css
/* 1. Define in the global CSS file. */
:root {
  --warning: oklch(0.84 0.16 84);
  --warning-foreground: oklch(0.28 0.07 46);
}
.dark {
  --warning: oklch(0.41 0.11 46);
  --warning-foreground: oklch(0.99 0.02 95);
}
```

```css
/* 2a. Register with Tailwind v4 (@theme inline). */
@theme inline {
  --color-warning: var(--warning);
  --color-warning-foreground: var(--warning-foreground);
}
```

For Tailwind v3, register the full color variables directly. This form does not provide v3 slash-opacity modifiers. If the design requires them, use channel-only variables with the matching color function, as explained in [Tailwind v3 colors](https://v3.tailwindcss.com/docs/customizing-colors#using-css-variables). Do not wrap a full `oklch(...)` value in a second `oklch(...)`.

```js
// 2b. Register with Tailwind v3 (tailwind.config.js).
module.exports = {
  theme: {
    extend: {
      colors: {
        warning: "var(--warning)",
        "warning-foreground":
          "var(--warning-foreground)",
      },
    },
  },
}
```

```tsx
// 3. Use in components.
<div className="bg-warning text-warning-foreground">Warning</div>
```

---

## Border Radius

`--radius` controls border radius globally. Components derive values from it (`rounded-lg` = `var(--radius)`, `rounded-md` = `calc(var(--radius) - 2px)`).

When a brand spec defines its own radius scale, pin each step in `@theme inline` (`--radius-sm` … `--radius-4xl`) instead of deriving from `--radius`. See [design-system.md](design-system.md#radius).

---

## Customizing Components

See also: [rules/styling.md](rules/styling.md) for Incorrect/Correct examples.

Prefer these approaches in order:

### 1. Built-in variants

Start with an installed variant that communicates the action.

```tsx
<Button variant="outline" size="sm">
  Save draft
</Button>
```

### 2. Tailwind classes via `className`

Use layout classes to position a component without changing its visual contract.

```tsx
<Card className="mx-auto max-w-md">
  <CardContent>Saved preferences appear here.</CardContent>
</Card>
```

### 3. Add a new variant

Extend the component's existing `cva` variant map. This fragment shows the additional entry; the surrounding base classes and other variants are omitted.

```ts example=fragment
/** Warning treatment added to the existing button variant map. */
const variants = {
  /** Warning action using the paired surface and text roles. */
  warning: "bg-warning text-warning-foreground",
};
```

### 4. Wrapper components

Compose a domain action from installed primitives. This Radix example owns a synchronous confirmation. For asynchronous work, use controlled open/pending state, show failures, and close only after success. Imports of the installed AlertDialog primitives are omitted.

```tsx example=fragment
import type { ReactElement } from "react";

/** Content and command for one confirmation prompt. */
interface ConfirmProps {
  /** Short action name presented as the dialog heading. */
  title: string;
  /** Consequences the user needs to decide whether to continue. */
  description: string;
  /** Synchronous command; asynchronous work needs a pending-state owner. */
  onConfirm: () => void;
  /** One focusable trigger compatible with Radix `asChild`. */
  children: ReactElement;
}

/** Show a named confirmation and return focus through the installed primitive. */
export function ConfirmDialog({ title, description, onConfirm, children }: ConfirmProps) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>{children}</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm}>Confirm</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
```

---

## Checking for Updates

Compare the installed component with its resolved registry source before changing it.

```bash
npx shadcn@latest add button --diff
```

To preview exactly what would change before updating, use `--dry-run` and `--diff`:

```bash
npx shadcn@latest add button --dry-run        # see all affected files
npx shadcn@latest add button --diff button.tsx # see the diff for a specific file
```

See [Updating Components in SKILL.md](SKILL.md#updating-components) for the full smart merge workflow.
