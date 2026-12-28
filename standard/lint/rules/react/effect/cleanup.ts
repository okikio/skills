import { solidName } from "../../../engine/solid.ts";
import { bare, hasSpread, propertyIn, valueOf } from "../../../engine/calls.ts";
import {
  componentAround,
  effectOf,
  functionAround,
  isFunction,
  steps,
} from "../../../engine/components.ts";
import { report } from "../../../engine/report.ts";
import type { Context, ESTree, Node, Rule } from "../../../engine/rule.ts";
import { variableOf } from "../../../engine/scopes.ts";
import { pathOf, propertyOf, stringOf } from "../../../engine/tree.ts";
import { below } from "../../../engine/walk.ts";
import { frameworkOf } from "../../../project/framework.ts";

/** Calls that stop what a component started. Another effect can hold them. */
const stops = new Set([
  "clearInterval",
  "close",
  "disconnect",
  "removeEventListener",
  "unobserve",
]);

/** Whether a component stops something anywhere. A lint cannot tell what belongs to
 * what, so it trusts the component. */
function hasStop(node: Node): boolean {
  for (const step of below(node)) {
    if (step.type !== "CallExpression") continue;
    const callee = bare(step.callee);
    const name = callee.type === "MemberExpression"
      ? propertyOf(callee)
      : pathOf(callee);
    if (stops.has(name ?? "")) return true;
  }
  return false;
}

/** What keeps working until somebody stops it, and how to stop it. */
const objects = new Map([
  ["BroadcastChannel", "close()"],
  ["EventSource", "close()"],
  ["IntersectionObserver", "disconnect()"],
  ["MutationObserver", "disconnect()"],
  ["PerformanceObserver", "disconnect()"],
  ["ResizeObserver", "disconnect()"],
  ["WebSocket", "close()"],
]);

/** Whether a listener removes itself: `{ once: true }` or `{ signal }`. */
function endsItself({ arguments: values }: ESTree.CallExpression): boolean {
  const options = values[2] && bare(values[2]);
  if (!options || options.type === "Literal") return false;
  // A name can hold a signal, so it counts as an answer.
  if (options.type !== "ObjectExpression") return true;
  return hasSpread(options) || !!propertyIn(options, "signal") ||
    !!propertyIn(options, "once");
}

/** Return what a step starts, with the way to stop it. */
function started(context: Context, step: Node): string[] {
  if (step.type === "NewExpression") {
    const name = pathOf(step.callee) ?? "";
    const stop = objects.get(name);
    // A class of the file with this name is something else.
    if (!stop || variableOf(context, step.callee)) return [];
    return [name, stop];
  }
  if (step.type !== "CallExpression") return [];
  const path = pathOf(step.callee);
  if (path === "setInterval" || path === "window.setInterval") {
    return ["setInterval", "clearInterval(…)"];
  }
  const isListener = path === "addEventListener" ||
    (step.callee.type === "MemberExpression" &&
      propertyOf(step.callee) === "addEventListener");
  if (!isListener || endsItself(step)) return [];
  return ["addEventListener", "a `signal` in its options"];
}

const lifetimes = new Set(["createEffect", "createRenderEffect", "onMount"]);

/** Whether a function of Solid cleans up, itself or in a function that it returns. */
function isCleaned(context: Context, node: Node): boolean {
  for (const step of below(node)) {
    if (step.type !== "CallExpression") continue;
    if (solidName(context, step.callee) === "onCleanup") return true;
  }
  return false;
}

/** Report a timer, a listener, an observer or a socket that nothing stops. An effect runs
 * again for each change, so the page then has two of them, and later a hundred.
 *
 * It reads `useEffect` of React, `onMount` and `createEffect` of Solid, and
 * `astro:page-load`, which runs again after each navigation. An effect that returns a
 * cleanup counts as right: a lint cannot tell if the cleanup is complete.
 *
 * From the `no-leaked-*` rules of @eslint-react, in one rule and for three libraries. */
export const effectCleanup: Rule = {
  meta: { type: "problem" },
  create(context) {
    function check(run: Node | null | undefined, isPage = false) {
      if (!run) return;
      for (const step of steps(run)) {
        const [name, stop] = started(context, step);
        if (!name || !stop) continue;
        if (isPage && !isGlobalListener(step)) continue;
        return report(context, {
          at: step,
          message: isPage
            ? `This adds one more listener after each navigation. Give it a \`signal\`, and abort the old one first.`
            : `Nothing stops this ${name}. Clean it up with ${stop}.`,
        });
      }
    }
    return {
      CallExpression(node) {
        const effect = effectOf(context, node);
        if (effect) {
          const owner = componentAround(node) ?? node;
          if (!effect.hasCleanup && !hasStop(owner)) check(effect.run.body);
          return;
        }
        const [first, second] = node.arguments;
        const isPage = pathOf(node.callee) === "document.addEventListener" &&
          stringOf(first) === "astro:page-load";
        if (isPage && second) {
          const run = valueOf(context, second);
          if (isFunction(run)) check(run.body, true);
          return;
        }
        if (!first || frameworkOf(context) !== "solid") return;
        const name = solidName(context, node.callee);
        const run = bare(first);
        if (!name || !lifetimes.has(name) || !isFunction(run)) return;
        const owner = componentAround(node) ?? functionAround(node) ?? run;
        const returned = [run, node.arguments[1] && bare(node.arguments[1])]
          .some((item) => isFunction(item) && returnsFunction(item));
        // Solid 2 takes the cleanup as a result, and Solid 1 ignores a result.
        if (!returned && !isCleaned(context, owner)) check(run.body);
      },
    };
  },
};

/** A listener on the page itself stays after a navigation. One on an element goes away
 * with the element. */
function isGlobalListener(step: Node): boolean {
  if (step.type !== "CallExpression") return true;
  const path = pathOf(step.callee) ?? "";
  return path.startsWith("document.") || path.startsWith("window.") ||
    path === "addEventListener" || path.endsWith("setInterval");
}

const returnsFunction = (node: Node): boolean => {
  if (!isFunction(node) || node.body?.type !== "BlockStatement") return false;
  return node.body.body.some((step) =>
    step.type === "ReturnStatement" && isFunction(step.argument)
  );
};
