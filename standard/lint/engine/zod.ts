/** Read a schema of Zod as its factory and the methods after it.
 * @module
 */
import { bare, hasImport, valueOf } from "./calls.ts";
import type { Context, ESTree, Node } from "./rule.ts";
import { variableOf } from "./scopes.ts";
import { outer, propertyOf } from "./tree.ts";

const isZod = (module: string): boolean =>
  module === "zod" || module.startsWith("zod/");

/** Whether a file uses Zod. */
export const usesZod = (context: Context): boolean => hasImport(context, isZod);

/** One call of a schema: `min(1)` in `z.string().min(1)`. */
export interface Step {
  name: string;
  call: ESTree.CallExpression;
}

/** A schema: `z.string().min(1)` has the factory `string` and one step. */
export interface Schema {
  /** `coerce.boolean` for `z.coerce.boolean()`. */
  factory: string;
  first: ESTree.CallExpression;
  steps: readonly Step[];
}

/** Whether a name is Zod itself: `import { z }`, `import * as z` or `import z`. */
function isRoot(context: Context, node: Node): boolean {
  if (node.type !== "Identifier") return false;
  const [name] = variableOf(context, node)?.declarations ?? [];
  const specifier = name && outer(name);
  const source = specifier && outer(specifier);
  if (source?.type !== "ImportDeclaration") return false;
  if (!isZod(source.source.value)) return false;
  return specifier?.type !== "ImportSpecifier" ||
    (specifier.imported.type === "Identifier" &&
      specifier.imported.name === "z");
}

/** Return the names after Zod: `coerce.boolean` for `z.coerce.boolean`. */
function factoryOf(context: Context, callee: Node): string | undefined {
  const names: string[] = [];
  let at = bare(callee);
  while (at.type === "MemberExpression") {
    const name = propertyOf(at);
    if (!name) return;
    names.unshift(name);
    at = bare(at.object);
  }
  if (names.length > 0 && isRoot(context, at)) return names.join(".");
}

/** Read a chain of calls that starts at Zod. It follows a name to its schema, so
 * `Base.pick(…)` has the steps of `Base` too. */
export function schemaOf(context: Context, value: Node): Schema | undefined {
  const node = bare(value);
  if (node.type !== "CallExpression") {
    const kept = valueOf(context, node);
    return kept === node ? undefined : schemaOf(context, kept);
  }
  const factory = factoryOf(context, node.callee);
  if (factory) return { factory, first: node, steps: [] };
  const callee = bare(node.callee);
  if (callee.type !== "MemberExpression") return;
  const name = propertyOf(callee);
  const before = schemaOf(context, callee.object);
  if (!name || !before) return;
  return { ...before, steps: [...before.steps, { name, call: node }] };
}
