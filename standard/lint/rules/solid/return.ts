import { bare } from "../../engine/calls.ts";
import { isFunction, isJsx } from "../../engine/components.ts";
import { report } from "../../engine/report.ts";
import type { Context, Node, Rule } from "../../engine/rule.ts";
import { bindingsOf, variableOf } from "../../engine/scopes.ts";
import { isComponent } from "../../engine/solid.ts";
import { type AnyFunction, outer } from "../../engine/tree.ts";
import { below } from "../../engine/walk.ts";
import { frameworkOf } from "../../project/framework.ts";

const isChoice = (node: Node): boolean =>
  node.type === "ConditionalExpression" ||
  node.type === "LogicalExpression";

/** Whether an answer can change: it reads a prop, or it calls something. `isServer` stays
 * as it is, so a component may decide on it once. */
function canChange(context: Context, test: Node, component: AnyFunction) {
  const [first] = component.params;
  const props = new Set([...bindingsOf(first)].map((name) => name.name));
  for (const part of below(test)) {
    if (part.type === "CallExpression") return true;
    if (part.type !== "Identifier" || !props.has(part.name)) continue;
    if (variableOf(context, part)?.scope === component) return true;
  }
  return false;
}

/** Return the question that decides about an early `return`. */
function questionOf(step: Node, component: AnyFunction): Node | undefined {
  for (let at = outer(step); at && at !== component; at = outer(at)) {
    if (at.type === "IfStatement") return at.test;
    if (at.type === "SwitchStatement") return at.discriminant;
  }
}

/** Ask a Solid component for one `return`, with the choice inside the JSX. A component
 * runs once. An early `return` therefore decides forever, also when its question gets
 * another answer.
 *
 * From `components-return-once` of eslint-plugin-solid. Its repair puts `<Show>` there and
 * leaves out the import, so this one puts the choice in a fragment. */
export const solidReturn: Rule = {
  meta: { type: "problem", hasSuggestions: true },
  create(context) {
    if (frameworkOf(context) !== "solid") return {};
    function check(node: AnyFunction) {
      const { body } = node;
      if (!body || !isComponent(node)) return;
      // A function below the last `return` is there from the start.
      const last = body.type === "BlockStatement"
        ? body.body.findLast(({ type }) => !type.endsWith("Declaration"))
        : body;
      if (body.type === "BlockStatement") {
        for (const step of below(body, (child) => !isFunction(child))) {
          if (step.type !== "ReturnStatement" || step === last) continue;
          const question = questionOf(step, node);
          if (question && !canChange(context, question, node)) continue;
          report(context, {
            at: step,
            message:
              "A Solid component runs once, so this decides forever. Put the choice in the JSX, with <Show> or <Switch>.",
          });
        }
      }
      const result = last?.type === "ReturnStatement" ? last.argument : last;
      if (!result || !isChoice(bare(result))) return;
      const choice = bare(result);
      if (![...below(choice)].some(isJsx)) return;
      if (!canChange(context, choice, node)) return;
      const text = context.sourceCode.getText(choice);
      report(context, {
        at: choice,
        message:
          "A Solid component runs once, so this decides forever. Put the choice inside the JSX.",
        edits: [{ range: result.range, text: `<>{${text}}</>` }],
        changes:
          "Put the choice in the JSX. The page then follows every answer.",
      });
    }
    return {
      ArrowFunctionExpression: check,
      FunctionDeclaration: check,
      FunctionExpression: check,
    };
  },
};
