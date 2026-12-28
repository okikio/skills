/** Read state, props and context of a React component.
 * @module
 */
import { importOf } from "./calls.ts";
import { isFunction, isHookName, nameOfFunction } from "./components.ts";
import type { Context, Node } from "./rule.ts";
import { type Variable, variableOf } from "./scopes.ts";
import { outer } from "./tree.ts";
import { below } from "./walk.ts";
import { isPascal } from "./words.ts";

/** Where a value of a component comes from. */
export type Origin = "hook" | "prop" | "setter" | "state";

/** Return the declaration around a name in `const [a] = …`, and the place of the name in
 * the list. */
function pairOf(name: Node): { place: number; around: Node | undefined } {
  const list = outer(name);
  if (list?.type !== "ArrayPattern") return { place: -1, around: list };
  const place = list.elements.findIndex((item) => item === name);
  return { place, around: outer(list) };
}

/** Return what a variable of a component is, or nothing for a plain value. */
export function originOf(
  context: Context,
  { declarations: [name] }: Variable,
): Origin | undefined {
  if (!name) return;
  const { place, around } = pairOf(name);
  if (around?.type === "VariableDeclarator") {
    if (around.init?.type !== "CallExpression") return;
    const called = importOf(context, around.init.callee);
    const isState = called?.module === "react" &&
      (called.name === "useState" || called.name === "useReducer");
    if (isState) return place === 1 ? "setter" : "state";
    // A ref and an id never change, so nobody can be told about it.
    if (called?.name === "useRef" || called?.name === "useId") return;
    if (called && isHookName(called.name)) return "hook";
    return;
  }
  let at: Node | undefined = around;
  while (
    at?.type === "ObjectPattern" || at?.type === "Property" ||
    at?.type === "AssignmentPattern" || at?.type === "RestElement"
  ) at = outer(at);
  if (!isFunction(at)) return;
  const owner = nameOfFunction(at) ?? "";
  return isPascal(owner) ? "prop" : undefined;
}

/** Return every variable that an expression reads. A name for a computed value counts
 * as the values that made it: `total` in `const total = price * count`. */
export function* sourcesOf(
  context: Context,
  node: Node,
  seen: Set<Variable> = new Set(),
): Generator<Variable> {
  for (const part of below(node, (child) => !isFunction(child))) {
    const variable = variableOf(context, part);
    if (!variable || seen.has(variable)) continue;
    seen.add(variable);
    yield variable;
    const [name] = variable.declarations;
    const declaration = name && outer(name);
    if (declaration?.type !== "VariableDeclarator") continue;
    if (declaration.init) yield* sourcesOf(context, declaration.init, seen);
  }
}
