import { isBenchmark } from "../../engine/files.ts";
import { specifierOf } from "../../engine/imports.ts";
import { report } from "../../engine/report.ts";
import type { Node, Rule } from "../../engine/rule.ts";
import { outer, pathOf, propertyOf } from "../../engine/tree.ts";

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

/** Keep the list of measurements stable between runs. Inspect only Mitata
 * registrations, including import aliases and namespace calls. */
export const plainBench: Rule = {
  meta: { type: "suggestion" },
  create(context) {
    if (!isBenchmark(context.filename)) return {};
    const names = new Set<string>();
    for (const item of context.sourceCode.ast.body) {
      if (item.type !== "ImportDeclaration" || item.importKind === "type") {
        continue;
      }
      const specifier = specifierOf(item.source.value);
      if (specifier.name !== "mitata" || specifier.path) continue;
      for (const entry of item.specifiers) {
        if (entry.type === "ImportNamespaceSpecifier") {
          for (const name of registrations) {
            names.add(entry.local.name + "." + name);
          }
        }
        if (
          entry.type === "ImportSpecifier" && entry.importKind !== "type" &&
          entry.imported.type === "Identifier" &&
          registrations.has(entry.imported.name)
        ) {
          names.add(entry.local.name);
        }
      }
    }
    if (!names.size) return {};
    return {
      CallExpression(node) {
        const name = pathOf(node.callee);
        if (!name || !names.has(name) || !isVariable(node)) return;
        report(context, {
          at: node.callee,
          message:
            "Register the measurement once. Use Mitata .args() for sizes or choose a separate benchmark file.",
        });
      },
    };
  },
};
