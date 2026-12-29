import type { LintCase } from "../lint_cases.ts";
import { react, solid } from "./manifests.ts";

/** Rules about components and pages. */
export const components: LintCase[] = [
  {
    rule: "effect-event",
    path: "form.tsx",
    files: react,
    bad: `import { useEffect, useState } from "react";
import { send } from "./api.ts";
export function Form() {
  const [entry, setEntry] = useState<string>();
  useEffect(() => {
    if (entry) send(entry);
  }, [entry]);
  return <button onClick={() => setEntry("a")}>Send</button>;
}
`,
    // A DOM call keeps the page up to date, and a cleanup means a subscription.
    good: `import { useEffect, useState } from "react";
import { join } from "./api.ts";
export function Form() {
  const [isOpen, setOpen] = useState(false);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    if (isOpen) document.title = "Open";
  }, [isOpen]);
  useEffect(() => {
    if (!isOpen) return;
    const room = join();
    return () => room.leave();
  }, [isOpen]);
  useEffect(() => setWidth(document.body.clientWidth), []);
  useEffect(() => {
    if (width) join();
  }, [width]);
  return <button onClick={() => setOpen(true)}>Open</button>;
}
`,
  },
  {
    rule: "effect-parent",
    path: "field.tsx",
    files: react,
    bad: `import { useEffect, useState } from "react";
export function Field({ onChange }: { onChange(text: string): void }) {
  const [text, setText] = useState("");
  const trimmed = text.trim();
  useEffect(() => onChange(trimmed), [trimmed, onChange]);
  return <input value={text} onChange={(event) => setText(event.target.value)} />;
}
`,
    good: `import { useEffect, useState } from "react";
export function Field({ onChange, onReady, rows }: Props) {
  const [text, setText] = useState("");
  useEffect(() => { onReady(); }, [onReady]);
  useEffect(() => { rows.forEach((row) => row.load(text)); }, [rows, text]);
  return <input value={text} onChange={(event) => { setText(event.target.value); onChange(event.target.value); }} />;
}
`,
  },
  {
    rule: "effect-store",
    path: "status.tsx",
    files: react,
    bad: `import { useEffect, useState } from "react";
export function useOnline() {
  const [isOnline, setOnline] = useState(true);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    globalThis.addEventListener("online", update);
    return () => globalThis.removeEventListener("online", update);
  }, []);
  return isOnline;
}
`,
    // The event itself has the value here, so there is no store to read.
    good: `import { useEffect, useState } from "react";
export function useKey() {
  const [key, setKey] = useState("");
  useEffect(() => {
    const update = (event: KeyboardEvent) => setKey(event.key);
    globalThis.addEventListener("keydown", update);
    return () => globalThis.removeEventListener("keydown", update);
  }, []);
  return key;
}
`,
  },
  {
    rule: "effect-cleanup",
    path: "clock.tsx",
    files: react,
    bad: `import * as React from "react";
export function Clock() {
  React.useEffect(() => {
    setInterval(tick, 1000);
  }, []);
  return <time />;
}
`,
    good: `import * as React from "react";
import { ResizeObserver } from "./own.ts";
export function Clock({ signal }: { signal: AbortSignal }) {
  React.useEffect(() => {
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, []);
  React.useEffect(() => {
    addEventListener("a", tick);
    globalThis.addEventListener("focus", tick, { signal });
    globalThis.addEventListener("load", tick, { once: true });
    new ResizeObserver(tick);
  }, []);
  return <button onClick={() => setInterval(tick, 1000)} />;
}
`,
  },
  {
    rule: "effect-cleanup",
    path: "size.tsx",
    files: solid,
    bad: `import { onMount } from "solid-js";
export function Chart() {
  let canvas!: HTMLCanvasElement;
  onMount(() => {
    new ResizeObserver(() => draw(canvas)).observe(canvas);
  });
  return <canvas ref={canvas} />;
}
`,
    good: `import { onCleanup, onMount } from "solid-js";
export function Chart() {
  let canvas!: HTMLCanvasElement;
  onMount(() => {
    const observer = new ResizeObserver(() => draw(canvas));
    observer.observe(canvas);
    onCleanup(() => observer.disconnect());
  });
  return <canvas ref={canvas} />;
}
`,
  },
  {
    rule: "effect-cleanup",
    path: "links.ts",
    bad: `document.addEventListener("astro:page-load", () => {
  document.addEventListener("click", follow);
});
`,
    good: `let page: AbortController | undefined;
document.addEventListener("astro:page-load", () => {
  page?.abort();
  page = new AbortController();
  document.addEventListener("click", follow, { signal: page.signal });
  document.querySelector("form")?.addEventListener("submit", send);
});
`,
  },
  {
    rule: "boolean-props",
    path: "row.tsx",
    files: react,
    bad: `interface Props {
  title: string;
  isCompact: boolean;
  isDraft?: boolean;
  isLast: boolean;
  showTotal: boolean;
  withIcon: boolean;
}
export function Row(props: Props) {
  return <tr>{props.title}</tr>;
}
`,
    // These are states of one component. A plain function is no component.
    good: `interface Props {
  disabled: boolean;
  loading: boolean;
  open: boolean;
  required: boolean;
  selected: boolean;
  isDraft: boolean;
}
export const Row = (props: Props) => <tr>{props.title}</tr>;
interface Options { a: boolean; b: boolean; c: boolean; d: boolean; e: boolean }
export const parse = (options: Options) => options.a;
`,
  },
  {
    rule: "rendered-zero",
    path: "list.tsx",
    bad: `export function List({ rows }: { rows: string[] }) {
  return <div>{rows.length && <p>Rows</p>}</div>;
}
`,
    suggested: `export function List({ rows }: { rows: string[] }) {
  return <div>{rows.length > 0 && <p>Rows</p>}</div>;
}
`,
    good: `export function List({ rows, size }: Props) {
  const isFull = rows.length > 0;
  return <div data-rows={rows.length && size}>{isFull && <p>Rows</p>}{!!rows.length && <hr />}</div>;
}
`,
  },
  {
    rule: "rendered-zero",
    path: "list.tsx",
    bad: `export function List({ rows }: { rows: Set<string> }) {
  const total = rows.size;
  return <>{total && <p>Rows</p>}</>;
}
`,
    suggested: `export function List({ rows }: { rows: Set<string> }) {
  const total = rows.size;
  return <>{total > 0 && <p>Rows</p>}</>;
}
`,
  },
  {
    rule: "late-event",
    path: "save.tsx",
    bad: `export const save = async (event: MouseEvent) => {
  await store();
  event.currentTarget.disabled = false;
};
`,
    // A helper runs at once, and \`target\` stays.
    good: `export const save = async (event: MouseEvent) => {
  const button = event.currentTarget;
  const stop = () => event.preventDefault();
  stop();
  await store();
  button.disabled = false;
  read(event.target);
};
export const load = async (entry: { currentTarget: string }) => {
  await store();
  return entry.currentTarget;
};
`,
  },
  {
    rule: "late-event",
    path: "field.tsx",
    files: react,
    bad: `import { useState } from "react";
export function Field() {
  const [form, setForm] = useState({ name: "" });
  return <input onChange={(event) => setForm((old) => ({ ...old, name: event.currentTarget.value }))} />;
}
`,
    good: `export const drag = (e: PointerEvent) => {
  e.preventDefault();
  requestAnimationFrame(() => move(e.clientX));
};
`,
  },
  {
    rule: "modern-react",
    path: "theme.tsx",
    files: react,
    bad: `import { createContext } from "react";
const Theme = createContext("light");
export const Page = () => (
  <Theme.Provider value="dark"><main /></Theme.Provider>
);
`,
    fixed: `import { createContext } from "react";
const Theme = createContext("light");
export const Page = () => (
  <Theme value="dark"><main /></Theme>
);
`,
    good: `import * as Tooltip from "@base-ui/react/tooltip";
export const Page = () => <Tooltip.Provider><main /></Tooltip.Provider>;
`,
  },
  {
    rule: "modern-react",
    path: "theme.tsx",
    files: react,
    bad: `import { useContext, useId } from "react";
import { Theme } from "./theme.ts";
export const useTheme = () => [useContext(Theme), useId()];
`,
    fixed: `import { use, useId } from "react";
import { Theme } from "./theme.ts";
export const useTheme = () => [use(Theme), useId()];
`,
  },
  {
    // React 18 has neither, and another \`useContext\` is not the one of React.
    rule: "modern-react",
    path: "row.tsx",
    files: react,
    bad: `import { forwardRef } from "react";
export const Row = forwardRef(() => <tr />);
`,
    good: `import { useContext } from "./own.ts";
export const useTheme = () => useContext("theme");
`,
  },
];
