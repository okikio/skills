/** Read the calls of TanStack Query, Router, Store and Table.
 * @module
 */
import { bare, hasImport, importOf } from "./calls.ts";
import type { Context, ESTree } from "./rule.ts";

/** Whether a module is TanStack Query, for any framework. */
export const isQuery = (module: string): boolean =>
  module.startsWith("@tanstack/") && module.endsWith("-query");

/** Whether a file uses TanStack Query. */
export const usesQuery = (context: Context): boolean =>
  hasImport(context, isQuery);

/** Hooks that read one query. Solid has the same ones, and `createQuery` before. */
export const queryHooks: ReadonlySet<string> = new Set([
  "createInfiniteQuery",
  "createQuery",
  "useInfiniteQuery",
  "useQuery",
  "useSuspenseInfiniteQuery",
  "useSuspenseQuery",
]);

/** Return the name of a call of TanStack Query. */
export function queryCall(
  context: Context,
  node: ESTree.CallExpression,
): string | undefined {
  return importOf(context, node.callee, isQuery)?.name;
}

/** Return the options of a call: an object, or the one that `() => ({ … })` makes. */
export function optionsOf(
  { arguments: [first] }: ESTree.CallExpression,
): ESTree.ObjectExpression | undefined {
  if (!first || first.type === "SpreadElement") return;
  let options = bare(first);
  if (options.type === "ArrowFunctionExpression") options = bare(options.body);
  return options.type === "ObjectExpression" ? options : undefined;
}
