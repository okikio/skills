import { importOf } from "../../engine/calls.ts";
import { isBenchmark } from "../../engine/files.ts";
import { specifierOf } from "../../engine/imports.ts";
import { report } from "../../engine/report.ts";
import type { Node, Rule } from "../../engine/rule.ts";
import { outer, propertyOf } from "../../engine/tree.ts";

const registrations = new Set([
  "bench",
  "group",
  "summary",
  "baseline",
  "boxplot",
  "barplot",
]);
const iterators = new Set(["forEach", "map", "flatMap"]);

/** Look above the registration for a loop or branch. Loops inside the
 * measured callback are part of the work and never enter this walk. */
function isVariable(node: Node): boolean {
  for (let parent = outer(node); parent; parent = outer(parent)) {
    switch (parent.type) {
      case "ForStatement":
      case "ForInStatement":
      case "ForOfStatement":
      case "DoWhileStatement":
      case "WhileStatement":
      case "SwitchCase":
        return true;
      case "IfStatement":
      case "ConditionalExpression":
        if (node.range[0] >= parent.test.range[1]) return true;
        break;
      case "LogicalExpression":
        if (node.range[0] >= parent.right.range[0]) return true;
        break;
      case "CallExpression": {
        const callee = parent.callee;
        if (callee.type !== "MemberExpression") break;
        const name = propertyOf(callee);
        if (name && iterators.has(name)) return true;
      }
    }
  }
  return false;
}

const isMitata = (module: string): boolean => {
  const { name, path } = specifierOf(module);
  return name === "mitata" && !path;
};

/** Register the same measurements in every run. A loop or a question around `bench` makes
 * another list each time, and then two runs cannot be compared. */
export const plainBench: Rule = {
  meta: { type: "suggestion" },
  create(context) {
    if (!isBenchmark(context.filename)) return {};
    return {
      CallExpression(node) {
        const name = importOf(context, node.callee, isMitata)?.name;
        if (!name || !registrations.has(name) || !isVariable(node)) return;
        report(context, {
          at: node.callee,
          message:
            "Register this once. Use `.args()` for sizes, and another file for another kind of work.",
        });
      },
    };
  },
};
