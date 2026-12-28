import { bare } from "../../engine/calls.ts";
import { functionAround } from "../../engine/components.ts";
import { isSupport } from "../../engine/files.ts";
import { report } from "../../engine/report.ts";
import type { Context, Node, Rule } from "../../engine/rule.ts";
import { variableOf } from "../../engine/scopes.ts";
import { outer, pathOf } from "../../engine/tree.ts";

/** Whether a value is the same in each call: written out, or from the top of the file. */
function isSame(context: Context, value: Node): boolean {
  const node = bare(value);
  switch (node.type) {
    case "Literal":
      return true;
    case "TemplateLiteral":
      return node.expressions.length === 0;
    case "ArrayExpression":
      return node.elements.every((item) => !!item && isSame(context, item));
    case "ObjectExpression":
      return node.properties.every((item) =>
        item.type === "Property" && !item.computed &&
        isSame(context, item.value)
      );
    case "Identifier":
      if (node.name === "undefined") return true;
      return variableOf(context, node)?.scope.type === "Program";
    case "MemberExpression":
      return isSame(context, node.object);
    default:
      return false;
  }
}

/** Keep a formatter of `Intl` at the top of the file. To make one takes 20 µs and to use it
 * 0.4 µs, so a table with 500 amounts spends 10 ms on nothing.
 *
 * From `prefer-static-collator` of @e18e/eslint-plugin and the rule "hoist Intl" of
 * Vercel's skills. The numbers are ours: Mitata 1.0.34 with Node 26. */
export const keptFormat: Rule = {
  meta: { type: "suggestion" },
  create(context) {
    if (isSupport(context.filename)) return {};
    return {
      NewExpression(node) {
        const path = pathOf(node.callee) ?? "";
        if (!path.startsWith("Intl.") || !functionAround(node)) return;
        // `Intl.Locale` is a value and no formatter.
        if (path === "Intl.Locale") return;
        if (!node.arguments.every((item) => isSame(context, item))) return;
        // `useMemo` and `??=` keep it already.
        const around = outer(node);
        if (around?.type === "AssignmentExpression") return;
        const run = functionAround(node);
        const call = run && outer(run);
        if (call?.type === "CallExpression") {
          const name = pathOf(call.callee)?.split(".").at(-1) ?? "";
          if (["createMemo", "useMemo", "useState"].includes(name)) return;
        }
        report(context, {
          at: node,
          message:
            `Each call makes this formatter again, and that costs more than its use. Keep it at the top of the file.`,
        });
      },
    };
  },
};
