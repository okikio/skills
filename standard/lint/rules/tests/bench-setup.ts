import { bare } from "../../engine/calls.ts";
import { isFunction, steps } from "../../engine/components.ts";
import { isBenchmark } from "../../engine/files.ts";
import { report } from "../../engine/report.ts";
import type { ESTree, Node, Rule } from "../../engine/rule.ts";
import { keyOf, pathOf, propertyOf } from "../../engine/tree.ts";

/** Calls that make test data, and are never the thing that somebody measures. */
const makers = new Set([
  "Array.from",
  "Math.random",
  "crypto.getRandomValues",
  "crypto.randomUUID",
  "structuredClone",
]);

/** Return the call that makes the data of `const rows = Array.from(…).map(…)`. Data that
 * goes straight into the measured code can be a part of the question. */
function makerIn(value: Node): string | undefined {
  let at = bare(value);
  while (at.type === "CallExpression") {
    const path = pathOf(at.callee);
    if (path && makers.has(path)) return path;
    const callee = bare(at.callee);
    if (callee.type !== "MemberExpression") return;
    const owner = bare(callee.object);
    const isText = propertyOf(callee) === "repeat" && owner.type === "Literal";
    if (isText) return "repeat";
    at = owner;
  }
}

/** Report a benchmark that makes its own data inside the measured function. The time is
 * then that of the data and of the code. Make the data before `yield`.
 *
 * No public lint had this. It follows the guide of Mitata about setup. */
export const benchSetup: Rule = {
  meta: { type: "problem" },
  create(context) {
    if (!isBenchmark(context.filename)) return {};
    function check(value: Node | null | undefined) {
      const run = value && bare(value);
      if (!isFunction(run) || run.generator || !run.body) return;
      for (const step of steps(run.body)) {
        if (step.type !== "VariableDeclarator" || !step.init) continue;
        const maker = makerIn(step.init);
        if (!maker) continue;
        return report(context, {
          at: step,
          message:
            `The time includes \`${maker}\`, which makes the data. Do that before \`yield\`, outside the measured function.`,
        });
      }
    }
    return {
      CallExpression({ callee, arguments: values }) {
        if (pathOf(callee) === "bench") check(values.at(-1));
      },
      YieldExpression({ argument }: ESTree.YieldExpression) {
        if (argument?.type !== "ObjectExpression") return check(argument);
        for (const item of argument.properties) {
          if (item.type === "Property" && keyOf(item) === "bench") {
            check(item.value);
          }
        }
      },
    };
  },
};
