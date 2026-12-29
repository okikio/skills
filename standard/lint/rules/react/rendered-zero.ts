import { bare, valueOf } from "../../engine/calls.ts";
import { isJsx } from "../../engine/components.ts";
import { report } from "../../engine/report.ts";
import type { Context, Node, Rule } from "../../engine/rule.ts";
import { outer, propertyOf } from "../../engine/tree.ts";

const counts = new Set(["length", "size"]);

/** Whether a value is a count, also through a name: `const total = rows.length`. */
function isCount(context: Context, node: Node): boolean {
  const value = bare(valueOf(context, node));
  return value.type === "MemberExpression" && !value.computed &&
    counts.has(propertyOf(value) ?? "");
}

/** Ask a count for `> 0` before it decides what a page shows.
 * `{rows.length && <Table />}` writes a 0 on the page when there are no rows.
 *
 * From `no-leaked-conditional-rendering` of @eslint-react. That one reads types; this one
 * reports only what the code itself proves. */
export const renderedZero: Rule = {
  meta: { type: "problem", hasSuggestions: true },
  create: (context) => ({
    LogicalExpression(node) {
      if (node.operator !== "&&") return;
      const around = outer(node);
      if (around?.type !== "JSXExpressionContainer") return;
      // An attribute such as `data-count` may be 0.
      const place = outer(around);
      if (!place || !isJsx(place)) return;
      const left = bare(node.left);
      if (!isCount(context, left)) return;
      const text = context.sourceCode.getText(node.left);
      report(context, {
        at: node.left,
        message:
          `This writes 0 on the page when it is empty. Ask \`${text} > 0\`.`,
        edits: [{ range: node.left.range, text: `${text} > 0` }],
        changes:
          `Write \`${text} > 0\`. The page then shows nothing, and no 0.`,
      });
    },
  }),
};
