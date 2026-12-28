import { bare } from "../../engine/calls.ts";
import { isFunction } from "../../engine/components.ts";
import { report } from "../../engine/report.ts";
import type { Rule } from "../../engine/rule.ts";
import { solidName, usesSolid } from "../../engine/solid.ts";

const tracked = new Set(["createEffect", "createMemo", "createRenderEffect"]);

/** Remove a list of dependencies that somebody brought from React. Solid finds them
 * itself, and takes the list for the first value.
 *
 * From `no-react-deps` of eslint-plugin-solid. */
export const solidDeps: Rule = {
  meta: { type: "problem", fixable: "code" },
  create(context) {
    if (!usesSolid(context)) return {};
    return {
      CallExpression(node) {
        const [first, second] = node.arguments;
        if (!first || !second || node.arguments.length !== 2) return;
        if (bare(second).type !== "ArrayExpression") return;
        if (!tracked.has(solidName(context, node.callee) ?? "")) return;
        const run = bare(first);
        // With a parameter, the list can be the first value on purpose.
        if (!isFunction(run) || run.params.length > 0) return;
        report(context, {
          at: second,
          message: "Solid finds the dependencies itself. Remove this list.",
          edits: [{ range: [first.range[1], second.range[1]], text: "" }],
        });
      },
    };
  },
};
