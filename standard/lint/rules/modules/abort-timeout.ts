import { report } from "../../engine/report.ts";
import type { Rule } from "../../engine/rule.ts";
import { variableOf } from "../../engine/scopes.ts";
import {
  isExported,
  onlyStep,
  outer,
  pathOf,
  propertyOf,
} from "../../engine/tree.ts";

/** Write `AbortSignal.timeout(5000)` in place of a controller that only a timer aborts. The
 * timer of the controller keeps running after the work is done, and it keeps the program
 * alive. When something else can abort too, join both with `AbortSignal.any`.
 *
 * From `prefer-abort-signal-timeout` of eslint-plugin-unicorn. */
export const abortTimeout: Rule = {
  meta: { type: "suggestion" },
  create: (context) => ({
    CallExpression(node) {
      if (pathOf(node.callee) !== "setTimeout") return;
      // A test can have its own clock.
      if (variableOf(context, node.callee)) return;
      const [first, time] = node.arguments;
      if (!first || !time) return;
      const step = onlyStep(first);
      if (step?.type !== "CallExpression" || step.arguments.length) return;
      const { callee } = step;
      if (callee.type !== "MemberExpression") return;
      if (propertyOf(callee) !== "abort") return;
      const controller = variableOf(context, callee.object);
      const [name] = controller?.declarations ?? [];
      const made = name && outer(name);
      const isOwn = made?.type === "VariableDeclarator" &&
        made.init?.type === "NewExpression" &&
        pathOf(made.init.callee) === "AbortController" &&
        !variableOf(context, made.init.callee);
      // Another file can abort an exported one.
      if (!isOwn || !controller || isExported(outer(made) ?? made)) return;
      const isAlone = controller.uses.every((use) => {
        const member = outer(use);
        if (member?.type !== "MemberExpression") return false;
        if (use === callee.object) return true;
        // The reason of a timeout is another error.
        const next = outer(member);
        return propertyOf(member) === "signal" &&
          next?.type !== "MemberExpression";
      });
      // A timer with a name can be stopped, and somebody then planned it.
      if (!isAlone || outer(node)?.type === "VariableDeclarator") return;
      report(context, {
        at: node,
        message: `Write \`AbortSignal.timeout(${
          context.sourceCode.getText(time)
        })\`. It needs no controller, and no timer stays behind.`,
      });
    },
  }),
};
