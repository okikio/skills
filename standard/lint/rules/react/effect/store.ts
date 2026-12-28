import { bare, hasImport } from "../../../engine/calls.ts";
import { effectOf, isFunction, isReact } from "../../../engine/components.ts";
import { originOf } from "../../../engine/react.ts";
import { report } from "../../../engine/report.ts";
import type { Context, ESTree, Node, Rule } from "../../../engine/rule.ts";
import { variableOf } from "../../../engine/scopes.ts";
import { onlyStep, pathOf, propertyOf } from "../../../engine/tree.ts";
import { valueOf } from "../../../engine/calls.ts";
import { below } from "../../../engine/walk.ts";

const listens = new Set(["addEventListener", "addListener", "subscribe"]);

/** Return the state that a listener copies: `setOnline(navigator.onLine)`. Its value
 * comes from the store itself, and not from the event. */
function copied(context: Context, listener: Node): string | undefined {
  const run = valueOf(context, listener);
  if (!isFunction(run)) return;
  const step = onlyStep(run);
  if (step?.type !== "CallExpression" || step.arguments.length !== 1) return;
  const setter = variableOf(context, step.callee);
  if (!setter || originOf(context, setter) !== "setter") return;
  const value = bare(step.arguments[0] as Node);
  const isRead = value.type === "MemberExpression" ||
    (value.type === "CallExpression" && value.arguments.length === 0);
  if (!isRead) return;
  const path = pathOf(value.type === "CallExpression" ? value.callee : value);
  const [root] = path?.split(".") ?? [];
  const [first] = run.params;
  const event = first?.type === "Identifier" ? first.name : undefined;
  if (root && root !== event) return path;
}

/** Report an effect that copies a store of the browser or of a library into state. The
 * first render shows an old value, and two components can show different ones.
 * `useSyncExternalStore` reads it while React renders.
 *
 * From `no-external-store-subscription` of
 * eslint-plugin-react-you-might-not-need-an-effect. */
export const effectStore: Rule = {
  meta: { type: "suggestion" },
  create(context) {
    if (!hasImport(context, isReact)) return {};
    return {
      CallExpression(node: ESTree.CallExpression) {
        const effect = effectOf(context, node);
        if (!effect?.run.body) return;
        for (const step of below(effect.run.body)) {
          if (step.type !== "CallExpression") continue;
          const { callee } = step;
          if (callee.type !== "MemberExpression") continue;
          const listener = step.arguments.at(
            propertyOf(callee) === "addEventListener" ? 1 : -1,
          );
          if (!listener || !listens.has(propertyOf(callee) ?? "")) continue;
          const path = copied(context, listener);
          if (!path) continue;
          return report(context, {
            at: step,
            message:
              `This effect copies "${path}" into state. Read it with useSyncExternalStore.`,
          });
        }
      },
    };
  },
};
