import { report } from "../../engine/report.ts";
import type { Node, Rule } from "../../engine/rule.ts";

const arithmetic = new Set(["+", "-", "*", "/", "%"]);

/** Conditions that ask more than one thing, or hide what they ask. A type that is not
 * here, such as one that the language gets later, is no reason to complain. */
const asks = new Set<string>([
  "ArrayExpression",
  "ArrowFunctionExpression",
  "AssignmentExpression",
  "AwaitExpression",
  "BinaryExpression",
  "CallExpression",
  "ClassExpression",
  "FunctionExpression",
  "ImportExpression",
  "LogicalExpression",
  "MemberExpression",
  "NewExpression",
  "ObjectExpression",
  "SequenceExpression",
  "TaggedTemplateExpression",
  "TemplateLiteral",
  "UnaryExpression",
  "UpdateExpression",
  "YieldExpression",
]);

/** Whether a node names a value directly: `event`, `event.owner`, `rows[0]`, `"open"`. */
function isOperand(node: Node | null | undefined): boolean {
  switch (node?.type) {
    case "Identifier":
    case "Literal":
    case "ThisExpression":
      return true;
    case "TemplateLiteral":
      return node.expressions.every(isOperand);
    case "ChainExpression":
    case "TSNonNullExpression":
    case "TSAsExpression":
      return isOperand(node.expression);
    case "UnaryExpression":
      return isOperand(node.argument);
    case "MemberExpression":
      return isOperand(node.object) &&
        (!node.computed || isOperand(node.property));
    // `index % 2`. A comparison inside a comparison is a second question.
    case "BinaryExpression":
      return arithmetic.has(node.operator) && isOperand(node.left) &&
        isOperand(node.right);
    // `isOpen(event)` says what it asks. A function inside the call does not.
    case "CallExpression":
      return isOperand(node.callee) && node.arguments.every(isOperand);
    default:
      return !!node && !asks.has(node.type);
  }
}

/** Whether a condition asks one thing. */
function isPlain(test: Node): boolean {
  if (isOperand(test)) return true;
  return test.type === "BinaryExpression" && isOperand(test.left) &&
    isOperand(test.right);
}

/** Report a ternary that a reader must work out. The condition asks one thing, so
 * its answer is clear at once, and no answer is another ternary. Give a longer
 * condition a name, or write `if` or `switch`. */
export const plainTernary: Rule = {
  meta: { type: "suggestion" },
  create(context) {
    return {
      ConditionalExpression({ test, consequent, alternate }) {
        const nested = [test, consequent, alternate].find(({ type }) =>
          type === "ConditionalExpression"
        );
        if (nested) {
          return report(context, {
            at: nested,
            message:
              "One ternary inside another is hard to follow. Write `if` or `switch`.",
          });
        }
        if (isPlain(test)) return;
        report(context, {
          at: test,
          message:
            "Ask one thing before the `?`. Give this condition a name, or write `if`.",
        });
      },
    };
  },
};
