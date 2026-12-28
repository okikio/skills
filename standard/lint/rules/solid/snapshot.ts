import { bare } from "../../engine/calls.ts";
import { isFunction, isJsx, nameOfFunction } from "../../engine/components.ts";
import { report } from "../../engine/report.ts";
import type { Context, Node, Rule } from "../../engine/rule.ts";
import { variableOf } from "../../engine/scopes.ts";
import { isComponent, propsOf, reactiveOf } from "../../engine/solid.ts";
import { type AnyFunction, outer, propertyOf } from "../../engine/tree.ts";
import { below } from "../../engine/walk.ts";
import { frameworkOf } from "../../project/framework.ts";

/** A name that says that the value is only a start. */
const isStart = (name: string): boolean =>
  name.startsWith("initial") || name.startsWith("default");

/** A prop that does not change what the page shows. */
const isPart = (name: string): boolean =>
  isStart(name) || name.startsWith("on") || name === "ref" ||
  name === "children";

/** Return the value that a declaration reads now, such as `props.price`. It does not look
 * into a call or a function, because that one can keep the value up to date. */
function readIn(
  context: Context,
  value: Node,
  component: AnyFunction,
): string | undefined {
  const props = propsOf(context, component);
  const isOpen = (child: Node) =>
    !isFunction(child) && !isJsx(child) &&
    !(child.type === "CallExpression" && child.arguments.length > 0);
  if (!isOpen(value)) return;
  for (const part of below(value, isOpen)) {
    if (part.type === "MemberExpression" && props) {
      const name = propertyOf(part) ?? "";
      const isProp = variableOf(context, bare(part.object)) === props;
      if (isProp && !isPart(name)) return `props.${name}`;
    }
    if (part.type === "CallExpression") {
      const variable = variableOf(context, part.callee);
      if (reactiveOf(context, variable) === "accessor") {
        return `${variable?.name}()`;
      }
    }
  }
}

/** Whether a use is in what the page shows, and not in a function that runs later. */
function isShown(use: Node, component: AnyFunction): boolean {
  let at = outer(use);
  while (at && at !== component) {
    if (at.type === "JSXExpressionContainer") return true;
    if (isFunction(at)) return false;
    at = outer(at);
  }
  return false;
}

/** Report a value that a Solid component reads once and then shows:
 * `const total = props.price * 2` above `<p>{total}</p>`. The page keeps the first total.
 * Write `const total = () => props.price * 2`, and show `total()`.
 *
 * From `reactivity` of eslint-plugin-solid, which follows a value through the whole file.
 * This one reports only the case that is always wrong. */
export const solidSnapshot: Rule = {
  meta: { type: "problem" },
  create(context) {
    if (frameworkOf(context) !== "solid") return {};
    return {
      VariableDeclarator(node) {
        if (node.id.type !== "Identifier" || !node.init) return;
        const block = outer(outer(node) ?? node);
        const component = block && outer(block);
        if (block?.type !== "BlockStatement" || !isFunction(component)) return;
        if (!nameOfFunction(component) || !isComponent(component)) return;
        if (isStart(node.id.name)) return;
        const source = readIn(context, node.init, component);
        if (!source) return;
        const uses = variableOf(context, node.id)?.uses ?? [];
        if (!uses.some((use) => isShown(use, component))) return;
        report(context, {
          at: node,
          message:
            `A Solid component runs once, so "${node.id.name}" keeps the first \`${source}\`. Make it a function, and call it in the JSX.`,
        });
      },
    };
  },
};
