import { report } from "../../engine/report.ts";
import type { Rule } from "../../engine/rule.ts";
import { onlyStep, pathOf } from "../../engine/tree.ts";

/** Report `new Promise((resolve) => setTimeout(resolve, 10))`. It cannot be stopped. */
export const delay: Rule = {
  meta: { type: "suggestion" },
  create(context) {
    return {
      NewExpression(node) {
        if (pathOf(node.callee) !== "Promise") return;
        const [run] = node.arguments;
        const step = onlyStep(run);
        if (step?.type !== "CallExpression") return;
        if (pathOf(step.callee) !== "setTimeout") return;
        if (!run || !("params" in run)) return;
        const [resolve] = run.params;
        const name = resolve?.type === "Identifier" ? resolve.name : undefined;
        if (!name || pathOf(step.arguments[0]) !== name) return;
        report(context, {
          at: node,
          message:
            "Use a wait that takes a signal, such as setTimeout from node:timers/promises or delay from @okikio/context. It stops when its work stops.",
        });
      },
    };
  },
};
