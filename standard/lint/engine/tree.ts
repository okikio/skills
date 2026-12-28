/** Read the tree in place of its text.
 * @module
 * `Deno.env`, `Deno . env` and `Deno["env"]` are one thing in the tree and three in
 * the text. A comment and a string can also have the same letters.
 */
import type { ESTree, Node } from "./rule.ts";

/** Return the node around a node. The root of the file has none. */
export const outer = (node: Node): Node | undefined => node.parent ?? undefined;

/** Return the text of a string literal, and nothing for another value. */
export function stringOf(node: Node | null | undefined): string | undefined {
  if (node?.type !== "Literal" || typeof node.value !== "string") return;
  return node.value;
}

/** Return the name of a property: `a` for `a: 1`, `"a": 1` and `["a"]: 1`. */
export function keyOf(node: {
  key: Node;
  computed: boolean;
}): string | undefined {
  if (!node.computed && node.key.type === "Identifier") return node.key.name;
  return stringOf(node.key);
}

/** Return the property that a member reads: `b` for `a.b` and for `a["b"]`. */
export function propertyOf(
  { computed, property }: ESTree.MemberExpression,
): string | undefined {
  if (!computed && property.type === "Identifier") return property.name;
  return stringOf(property);
}

/** Return a name with its owners, such as `Deno.env.get`. A name that the program
 * computes has no path. */
export function pathOf(node: Node | null | undefined): string | undefined {
  switch (node?.type) {
    case "Identifier":
      return node.name;
    case "ThisExpression":
      return "this";
    case "ChainExpression":
    case "TSNonNullExpression":
      return pathOf(node.expression);
    case "MetaProperty":
      return `${node.meta.name}.${node.property.name}`;
    case "MemberExpression": {
      const owner = pathOf(node.object);
      const name = propertyOf(node);
      if (owner && name) return `${owner}.${name}`;
      return;
    }
    default:
  }
}

/** Return the last name of a path: `sql` for `database.sql`. */
export const lastName = (path: string | undefined): string | undefined =>
  path?.slice(path.lastIndexOf(".") + 1);

/** List the names that a pattern such as `{ a, b: [c] }` declares. */
export function declared(node: Node | null | undefined): string[] {
  switch (node?.type) {
    case "Identifier":
      return [node.name];
    case "AssignmentPattern":
      return declared(node.left);
    case "RestElement":
      return declared(node.argument);
    case "ArrayPattern":
      return node.elements.flatMap(declared);
    case "ObjectPattern":
      return node.properties.flatMap((item) =>
        declared(item.type === "Property" ? item.value : item)
      );
    default:
      return [];
  }
}

/** Whether a declaration is exported where it stands. */
export function isExported(node: Node): boolean {
  const around = outer(node)?.type;
  return around === "ExportNamedDeclaration" ||
    around === "ExportDefaultDeclaration";
}

/** Return the only statement of a function, or its value when it has no braces. */
export function onlyStep(node: Node | undefined): Node | undefined {
  if (
    node?.type !== "ArrowFunctionExpression" &&
    node?.type !== "FunctionDeclaration" && node?.type !== "FunctionExpression"
  ) return;
  const { body } = node;
  if (body?.type !== "BlockStatement") return body ?? undefined;
  if (body.body.length !== 1) return;
  const [step] = body.body;
  if (step?.type === "ExpressionStatement") return step.expression;
  if (step?.type === "ReturnStatement") return step.argument ?? undefined;
}

/** A function in any of its three forms. */
export type AnyFunction = ESTree.Function | ESTree.ArrowFunctionExpression;
