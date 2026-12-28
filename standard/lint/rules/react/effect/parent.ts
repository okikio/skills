import { hasImport } from "../../../engine/calls.ts";
import { effectOf, isReact, steps } from "../../../engine/components.ts";
import { originOf, sourcesOf } from "../../../engine/react.ts";
import { report } from "../../../engine/report.ts";
import type { Context, Node, Rule } from "../../../engine/rule.ts";
import { variableOf } from "../../../engine/scopes.ts";

/** Return the prop that a call calls: `onChange(…)` or `props.onChange(…)`. */
function propOf(context: Context, callee: Node): string | undefined {
  const isMember = callee.type === "MemberExpression";
  const variable = variableOf(context, isMember ? callee.object : callee);
  if (!variable || originOf(context, variable) !== "prop") return;
  if (!isMember) return variable.name;
  // `items.forEach(…)` calls a method of a prop, and not the parent.
  if (variable.name !== "props" || callee.computed) return;
  return callee.property.type === "Identifier"
    ? callee.property.name
    : undefined;
}

/** Report an effect that gives its own state to the parent:
 * `useEffect(() => onChange(value), [value])`. Both then have the value, and the page
 * renders twice for one change. Call the parent in the event, or let it own the state.
 *
 * From `no-pass-live-state-to-parent` and `no-pass-data-to-parent` of
 * eslint-plugin-react-you-might-not-need-an-effect. */
export const effectParent: Rule = {
  meta: { type: "suggestion" },
  create(context) {
    if (!hasImport(context, isReact)) return {};
    return {
      CallExpression(node) {
        const effect = effectOf(context, node);
        if (!effect?.dependencies?.length || !effect.run.body) return;
        // `() => onChange(value)` gives its result back, and that is no cleanup.
        const isShort = effect.run.body.type === "CallExpression";
        if (effect.hasCleanup && !isShort) return;
        for (const step of steps(effect.run.body)) {
          if (step.type !== "CallExpression") continue;
          const prop = propOf(context, step.callee);
          if (!prop) continue;
          const own = step.arguments
            .flatMap((value) => [...sourcesOf(context, value)])
            .find((variable) => {
              const origin = originOf(context, variable);
              return origin === "state" || origin === "hook";
            });
          if (!own) continue;
          return report(context, {
            at: step,
            message:
              `This effect copies "${own.name}" to the parent after each render. Call "${prop}" in the event that changes it, or keep it in the parent.`,
          });
        }
      },
    };
  },
};
