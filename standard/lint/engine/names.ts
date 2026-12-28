/** Find each place that has a name in a file, also when it means another variable.
 * @module
 * A repair that adds a name must know if the name is free anywhere. To ask which
 * variable a name belongs to, use `variableOf` in `scopes.ts`.
 */
import { isLabel } from "./labels.ts";
import type { Context, Node } from "./rule.ts";
import { type Named, variablesOf } from "./scopes.ts";
import { outer } from "./tree.ts";
import { below } from "./walk.ts";

/** Every declaration and every use of each name in a file. */
type Names = ReadonlyMap<string, readonly Node[]>;

/** Whether a node uses or declares a name. `<ui.Button>` reads `ui`, and
 * `<div title>` reads nothing. */
function isNamed(node: Node): node is Named {
  if (node.type === "Identifier") return !isLabel(node);
  if (node.type !== "JSXIdentifier") return false;
  const around = outer(node);
  return around?.type === "JSXMemberExpression"
    ? around.object === node
    : around?.type === "JSXOpeningElement";
}

/** The tree of a file is one object for all rules, and it goes away with the file. */
const files = new WeakMap<object, Names>();

function read({ sourceCode: { ast } }: Context): Names {
  const known = files.get(ast);
  if (known) return known;
  const names = new Map<string, Node[]>();
  for (const node of below(ast)) {
    if (!isNamed(node)) continue;
    const list = names.get(node.name);
    if (list) list.push(node);
    else names.set(node.name, [node]);
  }
  files.set(ast, names);
  return names;
}

/** Return every declaration and every use of a name, in the order of the file.
 *
 * The first call reads the whole tree. Call it after a rule found something, so a
 * file without a finding costs nothing. */
export const usesOf = (context: Context, name: string): readonly Node[] =>
  read(context).get(name) ?? [];

/** Whether two variables of a file have this name, so one hides the other. */
export function isShadowed(context: Context, name: string): boolean {
  let count = 0;
  for (const variable of variablesOf(context)) {
    if (variable.name === name && ++count > 1) return true;
  }
  return false;
}
