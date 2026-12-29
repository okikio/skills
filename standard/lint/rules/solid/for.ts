import { bare } from "../../engine/calls.ts";
import { isFunction, isJsx, rendersJsx } from "../../engine/components.ts";
import { addImport } from "../../engine/imports.ts";
import { report } from "../../engine/report.ts";
import type { Rule } from "../../engine/rule.ts";
import { outer, propertyOf } from "../../engine/tree.ts";
import { frameworkOf } from "../../project/framework.ts";

/** Draw a list with `<For>`. `rows().map(…)` in the JSX makes every element again when one
 * row changes, and an input in it loses its focus.
 *
 * From `prefer-for` of eslint-plugin-solid. This one adds the import too. */
export const solidFor: Rule = {
  meta: { type: "suggestion", hasSuggestions: true },
  create(context) {
    if (frameworkOf(context) !== "solid") return {};
    return {
      CallExpression(node) {
        const call = outer(node)?.type === "ChainExpression"
          ? outer(node) ?? node
          : node;
        const container = outer(call);
        if (container?.type !== "JSXExpressionContainer") return;
        const place = outer(container);
        if (!place || !isJsx(place)) return;
        const callee = bare(node.callee);
        if (callee.type !== "MemberExpression") return;
        if (propertyOf(callee) !== "map" || node.arguments.length !== 1) return;
        const [first] = node.arguments;
        const draw = first && bare(first);
        if (!first || !isFunction(draw) || !rendersJsx(draw)) return;
        // A list that the code writes out never changes.
        if (bare(callee.object).type === "ArrayExpression") return;
        const isPlain = draw.params.length <= 1 &&
          context.sourceCode.getCommentsInside(node).length === 0;
        const name = isPlain
          ? addImport(context, "solid-js", "For")
          : undefined;
        const { sourceCode } = context;
        report(context, {
          at: node,
          message: isPlain
            ? "This makes every element again when one row changes. Use <For each={…}>."
            : "This makes every element again when one row changes. Use <For each={…}>, where the index is a function.",
          edits: name && [...name, {
            range: container.range,
            text: `<For each={${sourceCode.getText(callee.object)}}>{${
              sourceCode.getText(first)
            }}</For>`,
          }],
          changes:
            "Draw the list with <For>. A row that stays then keeps its element and its state.",
        });
      },
    };
  },
};
