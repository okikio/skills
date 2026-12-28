/** Read functions, components and the time at which code runs.
 * @module
 */
import { bare, importOf } from "./calls.ts";
import type { Context, ESTree, Node } from "./rule.ts";
import { type AnyFunction, outer, propertyOf } from "./tree.ts";
import { below } from "./walk.ts";
import { isPascal } from "./words.ts";

/** Whether a node is a function with a body. */
export const isFunction = (
  node: Node | null | undefined,
): node is AnyFunction =>
  node?.type === "ArrowFunctionExpression" ||
  node?.type === "FunctionDeclaration" || node?.type === "FunctionExpression";

/** Return the function around a node. */
export function functionAround(node: Node): AnyFunction | undefined {
  let at = outer(node);
  while (at && !isFunction(at)) at = outer(at);
  return at;
}

/** Return the name of a function: its own, or that of the variable that keeps it. It
 * looks through a wrapper, as in `const Row = memo(() => …)`. */
export function nameOfFunction(node: AnyFunction): string | undefined {
  if (node.id) return node.id.name;
  let at = outer(node);
  while (at?.type === "CallExpression") at = outer(at);
  if (at?.type !== "VariableDeclarator" || at.id.type !== "Identifier") return;
  return at.id.name;
}

/** Whether a name is that of a hook: `use`, or `use` and a large letter. */
export const isHookName = (name: string): boolean =>
  name === "use" || (name.startsWith("use") && isPascal(name.slice(3)));

/** Return the component or the hook that renders a node. An inner function such as an
 * event handler belongs to the component around it. */
export function componentAround(node: Node): AnyFunction | undefined {
  let at = functionAround(node);
  while (at) {
    const name = nameOfFunction(at);
    if (name && (isPascal(name) || isHookName(name))) return at;
    at = functionAround(at);
  }
}

/** Methods that call their function before they return. */
const direct = new Set([
  "every",
  "filter",
  "find",
  "findIndex",
  "findLast",
  "flatMap",
  "forEach",
  "map",
  "reduce",
  "reduceRight",
  "some",
  "sort",
  "toSorted",
]);

/** Whether a function runs at the place where it stands: `rows.map((row) => …)`, or a
 * function that is called at once. */
export function runsHere(node: AnyFunction): boolean {
  const around = outer(node);
  if (around?.type !== "CallExpression") return false;
  if (around.callee === node) return !node.async;
  const callee = bare(around.callee);
  return callee.type === "MemberExpression" &&
    direct.has(propertyOf(callee) ?? "");
}

/** Return the nodes that run together with a function, and nothing that runs later. */
export function* steps(body: Node): Generator<Node> {
  // `() => () => save()` gives a function back, and nothing runs yet.
  if (isFunction(body)) return;
  yield* below(body, (node) => !isFunction(node) || runsHere(node));
}

/** Whether code runs together with a function around it. */
export function runsWith(node: Node, around: AnyFunction): boolean {
  let at = functionAround(node);
  while (at && at !== around) {
    if (!runsHere(at)) return false;
    at = functionAround(at);
  }
  return at === around;
}

/** Return what a function gives back, one node for each `return`. */
export function* results(node: AnyFunction): Generator<Node> {
  if (!node.body) return;
  if (node.body.type !== "BlockStatement") return yield node.body;
  for (const step of below(node.body, (child) => !isFunction(child))) {
    if (step.type === "ReturnStatement" && step.argument) yield step.argument;
  }
}

/** Whether a node makes elements. */
export const isJsx = (node: Node): boolean =>
  node.type === "JSXElement" || node.type === "JSXFragment";

/** Whether a function returns elements, in any of its branches. */
export function rendersJsx(node: AnyFunction): boolean {
  for (const result of results(node)) {
    for (const part of below(result, (child) => !isFunction(child))) {
      if (isJsx(part)) return true;
    }
  }
  return false;
}

/** One effect of React. */
export interface Effect {
  call: ESTree.CallExpression;
  run: AnyFunction;
  /** What starts it again. Nothing when the list is absent or computed. */
  dependencies: readonly Node[] | undefined;
  /** Whether it returns something, so it can clean up. */
  hasCleanup: boolean;
}

/** Whether a module is React itself. */
export const isReact = (module: string): boolean => module === "react";

const effects = new Set(["useEffect", "useInsertionEffect", "useLayoutEffect"]);

/** Read a call of `useEffect` or one of its two relatives. */
export function effectOf(
  context: Context,
  call: ESTree.CallExpression,
): Effect | undefined {
  const [first, second] = call.arguments;
  if (!first || first.type === "SpreadElement") return;
  const run = bare(first);
  if (!isFunction(run)) return;
  const name = importOf(context, call.callee, isReact)?.name;
  if (!name || !effects.has(name)) return;
  const list = second && bare(second);
  return {
    call,
    run,
    dependencies: list?.type === "ArrayExpression"
      ? list.elements.filter((item) => item !== null)
      : undefined,
    hasCleanup: !results(run).next().done,
  };
}
