/** Read signals, stores and components of Solid.
 * @module
 */
import { hasImport, importOf } from "./calls.ts";
import { isFunction, nameOfFunction, rendersJsx } from "./components.ts";
import type { Context, Node } from "./rule.ts";
import { type Variable, variableOf } from "./scopes.ts";
import { type AnyFunction, outer } from "./tree.ts";
import { isPascal } from "./words.ts";

/** Whether a module is Solid itself. Solid 2 has its parts in `@solidjs/*`. */
export const isSolid = (module: string): boolean =>
  module === "solid-js" || module.startsWith("solid-js/") ||
  module.startsWith("@solidjs/");

/** Whether a file imports from Solid. A file with only JSX does not tell: ask `frameworkOf`. */
export const usesSolid = (context: Context): boolean =>
  hasImport(context, isSolid);

/** Return `createSignal` for a name that comes from there, also behind an alias. A
 * function of the project with the same name has none. */
export function solidName(context: Context, value: Node): string | undefined {
  return importOf(context, value, isSolid)?.name;
}

/** What a variable of Solid is. */
export type Reactive = "accessor" | "setter" | "store";

const pairs = new Map<string, Reactive>([
  ["createOptimistic", "accessor"],
  ["createResource", "accessor"],
  ["createSignal", "accessor"],
  ["createStore", "store"],
]);
const alone = new Set(["children", "createDeferred", "createMemo"]);

/** Return what a variable is, by the call that made it. */
export function reactiveOf(
  context: Context,
  variable: Variable | undefined,
): Reactive | undefined {
  const [name] = variable?.declarations ?? [];
  const around = name && outer(name);
  if (!name || !around) return;
  const isPair = around.type === "ArrayPattern";
  const declaration = isPair ? outer(around) : around;
  if (declaration?.type !== "VariableDeclarator") return;
  if (declaration.init?.type !== "CallExpression") return;
  const made = solidName(context, declaration.init.callee) ?? "";
  if (!isPair) return alone.has(made) ? "accessor" : undefined;
  const first = pairs.get(made);
  if (!first) return;
  if (around.elements[0] === name) return first;
  return around.elements[1] === name ? "setter" : undefined;
}

/** Whether a function is a component: a large first letter, and it returns elements. */
export const isComponent = (node: Node | undefined): node is AnyFunction =>
  isFunction(node) && isPascal(nameOfFunction(node) ?? "") && rendersJsx(node);

/** Return the variable that holds the props of a component. */
export function propsOf(
  context: Context,
  { params: [first] }: AnyFunction,
): Variable | undefined {
  return first?.type === "Identifier" ? variableOf(context, first) : undefined;
}
