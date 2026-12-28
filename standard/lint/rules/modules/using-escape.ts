import { bare } from "../../engine/calls.ts";
import { functionAround, isFunction } from "../../engine/components.ts";
import { report } from "../../engine/report.ts";
import type { Node, Rule } from "../../engine/rule.ts";
import { type Variable, variableOf } from "../../engine/scopes.ts";
import { outer } from "../../engine/tree.ts";

/** List what a result hands on: each value of an object, a list or a choice. */
function* handed(value: Node): Generator<Node> {
  const node = bare(value);
  switch (node.type) {
    case "ArrayExpression":
      for (const item of node.elements) if (item) yield* handed(item);
      return;
    case "ObjectExpression":
      for (const item of node.properties) {
        if (item.type === "Property") yield* handed(item.value);
      }
      return;
    case "ConditionalExpression":
      yield* handed(node.consequent);
      return yield* handed(node.alternate);
    case "LogicalExpression":
      // The left side of `&&` comes out only when there is nothing.
      if (node.operator !== "&&") yield* handed(node.left);
      return yield* handed(node.right);
    case "SequenceExpression": {
      const last = node.expressions.at(-1);
      if (last) yield* handed(last);
      return;
    }
    default:
      yield node;
  }
}

/** Whether a node is inside another one. */
function isIn(node: Node, around: Node): boolean {
  let at: Node | undefined = node;
  while (at && at !== around) at = outer(at);
  return at === around;
}

/** Report `using file = open(); return file;`. The file closes when the function ends, so
 * the caller gets a closed one. The same is true for a function that reads it later.
 *
 * From `no-using-resource-escape` of eslint-plugin-unicorn. */
export const usingEscape: Rule = {
  meta: { type: "problem" },
  create: (context) => ({
    VariableDeclaration(node) {
      if (node.kind !== "using" && node.kind !== "await using") return;
      const owner = functionAround(node);
      if (!owner) return;
      for (const { id } of node.declarations) {
        const variable: Variable | undefined = variableOf(context, id);
        for (const use of variable?.uses ?? []) {
          let at: Node | undefined = outer(use);
          // A `return` of an inner function gives nothing to the caller.
          while (
            at &&
            !(at.type === "ReturnStatement" && functionAround(at) === owner)
          ) at = at === owner ? undefined : outer(at);
          if (at?.type !== "ReturnStatement" || !at.argument) continue;
          const isHanded = [...handed(at.argument)].some((part) =>
            part === use || (isFunction(part) && isIn(use, part))
          );
          if (!isHanded) continue;
          report(context, {
            at: use,
            message:
              `"${use.name}" closes when this function ends, so the caller gets a closed one. Return its result, or let the caller open it.`,
          });
        }
      }
    },
  }),
};
