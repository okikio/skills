import { usesOf } from "../../engine/names.ts";
import { report } from "../../engine/report.ts";
import type { Context, Edit, ESTree, Node, Rule } from "../../engine/rule.ts";
import { isFixed, variableOf } from "../../engine/scopes.ts";
import { isComponent } from "../../engine/solid.ts";
import { type AnyFunction, keyOf, outer } from "../../engine/tree.ts";
import { frameworkOf } from "../../project/framework.ts";

/** Write `props.name` for each use of `name`. A default or a rest needs `mergeProps` or
 * `splitProps`, and a person writes that. */
function repair(
  context: Context,
  pattern: ESTree.ObjectPattern,
): Edit[] | undefined {
  if (usesOf(context, "props").length > 0) return;
  const { sourceCode } = context;
  if (sourceCode.getCommentsInside(pattern).length > 0) return;
  const type = pattern.typeAnnotation;
  const edits: Edit[] = [{
    range: pattern.range,
    text: `props${type ? sourceCode.getText(type) : ""}`,
  }];
  for (const item of pattern.properties) {
    if (item.type !== "Property" || item.value.type !== "Identifier") return;
    const key = keyOf(item);
    const variable = variableOf(context, item.value);
    if (!key || item.computed || item.key.type !== "Identifier") return;
    if (!variable || !isFixed(variable)) return;
    for (const use of variable.uses) {
      const around = outer(use);
      // `<icon />` would become `<props.icon />`, and that is right in Solid.
      const isShort = around?.type === "Property" && around.shorthand;
      edits.push({
        range: use.range,
        text: isShort ? `${use.name}: props.${key}` : `props.${key}`,
      });
    }
  }
  return edits;
}

const isPropsPattern = (
  node: Node | undefined,
): node is ESTree.ObjectPattern => node?.type === "ObjectPattern";

/** Keep the props of a Solid component together. `({ name })` reads `name` once, when the
 * component starts, and the page never shows a new one. `props.name` in the JSX does.
 *
 * From `no-destructure` of eslint-plugin-solid. */
export const solidProps: Rule = {
  meta: { type: "problem", hasSuggestions: true },
  create(context) {
    if (frameworkOf(context) !== "solid") return {};
    const message =
      "This reads each prop once, so the page never shows a new value. Write `props.name` where you use it.";
    function check(node: AnyFunction) {
      const [first] = node.params;
      if (!first || node.params.length !== 1 || !isComponent(node)) return;
      if (isPropsPattern(first)) {
        return report(context, {
          at: first,
          message,
          edits: repair(context, first),
          changes:
            "Read each prop where it is used. The page then follows every change.",
        });
      }
      // `const { name } = props` has the same effect.
      for (const use of variableOf(context, first)?.uses ?? []) {
        const around = outer(use);
        const isTaken = around?.type === "VariableDeclarator" &&
          around.init === use && isPropsPattern(around.id);
        if (isTaken) report(context, { at: around.id, message });
      }
    }
    return {
      ArrowFunctionExpression: check,
      FunctionDeclaration: check,
      FunctionExpression: check,
    };
  },
};
