import { report } from "../../engine/report.ts";
import type { Node, Rule } from "../../engine/rule.ts";
import { type Variable, variablesOf } from "../../engine/scopes.ts";
import { reactiveOf, usesSolid } from "../../engine/solid.ts";
import { outer } from "../../engine/tree.ts";
import { isHookName } from "../../engine/components.ts";

/** Whether a place needs the value of a signal, and not the function that reads it. */
function needsValue(use: Node): boolean {
  const around = outer(use);
  switch (around?.type) {
    case "BinaryExpression":
    case "TemplateLiteral":
      return true;
    case "ConditionalExpression":
    case "IfStatement":
    case "WhileStatement":
      return around.test === use;
    case "LogicalExpression":
      // `props.count ?? count` can hand the function on.
      return around.left === use && around.operator !== "??";
    case "UnaryExpression":
      return around.operator !== "typeof" && around.operator !== "void";
    case "JSXExpressionContainer": {
      const attribute = outer(around);
      if (attribute?.type !== "JSXAttribute") return false;
      const { name } = attribute;
      const element = outer(attribute);
      if (name.type !== "JSXIdentifier") return false;
      if (element?.type !== "JSXOpeningElement") return false;
      if (element.name.type !== "JSXIdentifier") return false;
      const [first = ""] = element.name.name;
      // A component may ask for the function. An element of the page never does.
      const isElement = first >= "a" && first <= "z" &&
        !element.name.name.includes("-");
      return isElement && !name.name.startsWith("on") &&
        name.name !== "ref" && !isHookName(name.name);
    }
    default:
      return false;
  }
}

/** Call a signal where its value is needed. `count > 3` compares a function with a number,
 * and `if (count)` is always true.
 *
 * From `no-accessor-as-prop` and `reactivity` of eslint-plugin-solid. */
export const solidAccessor: Rule = {
  meta: { type: "problem", hasSuggestions: true },
  create(context) {
    if (!usesSolid(context)) return {};
    function check(variable: Variable) {
      if (reactiveOf(context, variable) !== "accessor") return;
      for (const use of variable.uses) {
        if (!needsValue(use)) continue;
        report(context, {
          at: use,
          message:
            `"${variable.name}" is a function. Call it to read the value: \`${variable.name}()\`.`,
          edits: [{ range: use.range, text: `${variable.name}()` }],
          changes:
            `Write \`${variable.name}()\`. This place then gets the value.`,
        });
      }
    }
    return {
      "Program:exit"() {
        for (const variable of variablesOf(context)) check(variable);
      },
    };
  },
};
