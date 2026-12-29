import type { LintCase } from "../lint_cases.ts";
import { solid } from "./manifests.ts";

/** Rules about Solid. */
export const signals: LintCase[] = [
  {
    rule: "solid-props",
    path: "row.tsx",
    files: solid,
    bad: `export function Row({ name, total: sum }: Props) {
  return <Cell title={name} data={{ name }}>{sum}</Cell>;
}
`,
    suggested: `export function Row(props: Props) {
  return <Cell title={props.name} data={{ name: props.name }}>{props.total}</Cell>;
}
`,
    good: `export function Row(props: Props) {
  return <For each={props.rows}>{({ name }) => <td>{name}</td>}</For>;
}
export const parse = ({ name }: Props) => name;
`,
  },
  {
    // A default needs \`mergeProps\`, and a person writes it.
    rule: "solid-props",
    path: "row.tsx",
    files: solid,
    bad: `export const Row = ({ name = "none" }: Props) => <td>{name}</td>;
`,
  },
  {
    rule: "solid-props",
    path: "row.tsx",
    files: solid,
    bad: `export function Row(props: Props) {
  const { name } = props;
  return <td>{name}</td>;
}
`,
    // React may take its props apart.
    good: `import { useState } from "react";
export function Row({ name }: Props) {
  return <td>{name}</td>;
}
`,
  },
  {
    rule: "solid-return",
    path: "row.tsx",
    files: solid,
    bad: `export function Row(props: Props) {
  if (props.isHidden) return null;
  return <td>{props.name}</td>;
}
`,
    good: `import { isServer } from "solid-js/web";
export function Row(props: Props) {
  if (isServer) return null;
  const draw = () => {
    if (props.isHidden) return null;
    return <b />;
  };
  return <td>{draw()}</td>;
}
export const total = (rows: number[]) => {
  if (!rows.length) return 0;
  return 1;
};
`,
  },
  {
    rule: "solid-return",
    path: "row.tsx",
    files: solid,
    bad: `export const Row = (props: Props) =>
  props.isOpen ? <td>{props.name}</td> : null;
`,
    suggested: `export const Row = (props: Props) =>
  <>{props.isOpen ? <td>{props.name}</td> : null}</>;
`,
  },
  {
    rule: "solid-deps",
    path: "title.ts",
    bad: `import { createEffect, createSignal } from "solid-js";
const [name] = createSignal("a");
createEffect(() => { document.title = name(); }, [name()]);
`,
    fixed: `import { createEffect, createSignal } from "solid-js";
const [name] = createSignal("a");
createEffect(() => { document.title = name(); });
`,
    // The function takes the list for its first value.
    good: `import { createEffect, createMemo } from "solid-js";
createMemo((old: string[]) => [...old, name()], []);
createEffect(() => name(), (value) => show(value));
`,
  },
  {
    rule: "solid-accessor",
    path: "count.tsx",
    bad: `import { createSignal } from "solid-js";
export function Count() {
  const [count, setCount] = createSignal(0);
  return <button onClick={() => setCount(1)} disabled={count > 3}>{count()}</button>;
}
`,
    suggested: `import { createSignal } from "solid-js";
export function Count() {
  const [count, setCount] = createSignal(0);
  return <button onClick={() => setCount(1)} disabled={count() > 3}>{count()}</button>;
}
`,
    // A child and a component can take the function itself. Another \`count\` is a number.
    good: `import { createMemo, createSignal } from "solid-js";
export function Count(props: Props) {
  const [count] = createSignal(0);
  const double = createMemo(() => count() * 2);
  const add = (count: number) => count + 1;
  return <p title={\`\${double()}\`}>{count}<Bar value={count} each={typeof count === "function"} />{add(1)}</p>;
}
`,
  },
  {
    rule: "solid-for",
    path: "rows.tsx",
    files: solid,
    bad: `import { createSignal, type Accessor } from "solid-js";
export const Rows = (props: Props) => <ul>{props.rows.map((row) => <li>{row.name}</li>)}</ul>;
`,
    suggested: `import { createSignal, type Accessor, For } from "solid-js";
export const Rows = (props: Props) => <ul><For each={props.rows}>{(row) => <li>{row.name}</li>}</For></ul>;
`,
    good: `export const Rows = (props: Props) => (
  <ul class={props.names.map((name) => name).join(" ")}>
    {["a", "b"].map((name) => <li>{name}</li>)}
    {props.names.map((name) => name.trim())}
  </ul>
);
`,
  },
  {
    rule: "solid-for",
    path: "rows.tsx",
    files: solid,
    bad:
      `export const Rows = (props: Props) => <ul>{props.rows.map((row, index) => <li>{index}</li>)}</ul>;
`,
  },
  {
    rule: "solid-attribute",
    path: "row.tsx",
    files: solid,
    bad: `export const Row = () => <td className="wide">a</td>;
`,
    suggested: `export const Row = () => <td class="wide">a</td>;
`,
    good: `export const Row = () => <Cell className="wide" key="a" />;
`,
  },
  {
    rule: "solid-attribute",
    path: "row.tsx",
    files: solid,
    bad:
      `export const Row = (props: Props) => <td key={props.id} class="wide">a</td>;
`,
    suggested: `export const Row = (props: Props) => <td class="wide">a</td>;
`,
  },
  {
    rule: "solid-snapshot",
    path: "price.tsx",
    files: solid,
    bad: `export function Price(props: Props) {
  const total = props.price * 2;
  return <p>{total}</p>;
}
`,
    good: `import { createSignal } from "solid-js";
export function Price(props: Props) {
  const initialPrice = props.price;
  const [price] = createSignal(props.price);
  const total = () => props.price * 2;
  const onClose = props.onClose;
  const id = props.id;
  const close = () => save(id);
  return <p onClick={close} ref={onClose}>{total()}{price()}{initialPrice}</p>;
}
`,
  },
  {
    rule: "solid-write",
    path: "cart.ts",
    bad: `import { createStore } from "solid-js/store";
const [cart, setCart] = createStore({ rows: [{ name: "a" }] });
cart.rows[0]!.name = "b";
`,
    good: `import { createStore, produce } from "solid-js/store";
const [cart, setCart] = createStore({ rows: [] as string[] });
setCart(produce((cart) => { cart.rows.push("a"); }));
const first = cart.rows[0];
const copy = cart.rows.toSorted();
let other = { rows: 1 };
other.rows = 2;
`,
  },
  {
    rule: "solid-write",
    path: "total.ts",
    bad: `import { createMemo, createSignal } from "solid-js";
const [last, setLast] = createSignal(0);
const total = createMemo(() => {
  const sum = rows().length;
  setLast(sum);
  return sum;
});
`,
    good: `import { createMemo, createSignal } from "solid-js";
const [last, setLast] = createSignal(0);
const save = createMemo(() => () => setLast(1));
`,
  },
];
