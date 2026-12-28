import { hasImport, importOf } from "../../../engine/calls.ts";
import {
  effectOf,
  functionAround,
  isReact,
  steps,
} from "../../../engine/components.ts";
import { originOf, sourcesOf } from "../../../engine/react.ts";
import { report } from "../../../engine/report.ts";
import type { Context, ESTree, Node, Rule } from "../../../engine/rule.ts";
import { type Variable, variableOf } from "../../../engine/scopes.ts";
import { outer, pathOf } from "../../../engine/tree.ts";

/** Return the question and the work of `if (form) { send(form) }`, when an effect does
 * nothing else. */
function guarded(body: Node): { test: Node; work: Node } | undefined {
  if (body.type !== "BlockStatement" || body.body.length !== 1) return;
  const [only] = body.body;
  if (only?.type === "IfStatement" && !only.alternate) {
    return { test: only.test, work: only.consequent };
  }
  const isShort = only?.type === "ExpressionStatement" &&
    only.expression.type === "LogicalExpression" &&
    only.expression.operator === "&&";
  if (!isShort) return;
  const { left, right } = only.expression as ESTree.LogicalExpression;
  return { test: left, work: right };
}

/** Whether a call does something outside the component: a request or a message. A call
 * of a DOM method or of a setter only brings the page up to date. */
function isAction(context: Context, node: Node): boolean {
  if (node.type !== "CallExpression") return false;
  if (pathOf(node.callee) === "fetch") return true;
  if (importOf(context, node.callee)) return true;
  const variable = variableOf(context, node.callee);
  return !!variable && originOf(context, variable) === "prop";
}

/** Whether something other than an effect sets a state. Only then is there an event that
 * can do the work. */
function hasEvent(context: Context, state: Variable): boolean {
  const list = state.declarations[0] && outer(state.declarations[0]);
  if (list?.type !== "ArrayPattern") return false;
  const setter = variableOf(context, list.elements[1]);
  return !!setter?.uses.some((use) => {
    for (let at = functionAround(use); at; at = functionAround(at)) {
      const call = outer(at);
      if (call?.type === "CallExpression" && effectOf(context, call)) {
        return false;
      }
    }
    return true;
  });
}

/** Report state that exists only to start an effect:
 * `useEffect(() => { if (form) send(form); }, [form])`. The click that sets `form` can
 * call `send` itself. The effect runs later, also when React mounts it twice.
 *
 * From `no-event-handler` of eslint-plugin-react-you-might-not-need-an-effect. This one
 * asks for a call that leaves the component, and it leaves props alone. */
export const effectEvent: Rule = {
  meta: { type: "suggestion" },
  create(context) {
    if (!hasImport(context, isReact)) return {};
    return {
      CallExpression(node) {
        const effect = effectOf(context, node);
        if (!effect?.dependencies?.length || effect.hasCleanup) return;
        const parts = effect.run.body && guarded(effect.run.body);
        if (!parts) return;
        if (![...steps(parts.work)].some((step) => isAction(context, step))) {
          return;
        }
        const state = sourcesOf(context, parts.test).find((variable) =>
          originOf(context, variable) === "state" && hasEvent(context, variable)
        );
        if (!state) return;
        report(context, {
          at: parts.test,
          message:
            `This effect waits for "${state.name}" to change. Do the work in the event handler that sets it.`,
        });
      },
    };
  },
};
