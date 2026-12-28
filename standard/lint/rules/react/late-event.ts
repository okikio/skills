import { bare } from "../../engine/calls.ts";
import { functionAround, isFunction } from "../../engine/components.ts";
import { originOf } from "../../engine/react.ts";
import { report } from "../../engine/report.ts";
import type { Context, Identifier, Node, Rule } from "../../engine/rule.ts";
import { type Variable, variableOf } from "../../engine/scopes.ts";
import { type AnyFunction, outer, propertyOf } from "../../engine/tree.ts";
import { below } from "../../engine/walk.ts";

/** What an event answers only while the browser handles it. */
const controls = new Set([
  "preventDefault",
  "stopImmediatePropagation",
  "stopPropagation",
]);

/** Calls that keep a function and run it when the event is over. */
const later = new Set([
  "catch",
  "finally",
  "queueMicrotask",
  "requestAnimationFrame",
  "requestIdleCallback",
  "setInterval",
  "setTimeout",
  "then",
]);

/** Whether a function runs after the event. A helper with a name can run at once, so it
 * does not count. */
function runsLater(context: Context, node: AnyFunction): boolean {
  const call = outer(node);
  if (call?.type !== "CallExpression" || call.callee === node) return false;
  const callee = bare(call.callee);
  if (callee.type === "MemberExpression") {
    return later.has(propertyOf(callee) ?? "");
  }
  if (callee.type !== "Identifier") return false;
  const variable = variableOf(context, callee);
  // React calls the function of `setRows((rows) => …)` while it renders.
  if (variable) return originOf(context, variable) === "setter";
  return later.has(callee.name);
}

/** Whether something between a node and its handler runs after the event. */
function isLate(context: Context, node: Node, handler: AnyFunction): boolean {
  let at = functionAround(node);
  while (at && at !== handler) {
    if (runsLater(context, at)) return true;
    at = functionAround(at);
  }
  return false;
}

/** Libraries whose event types are those of the browser. */
const libraries = new Set(["preact", "react", "solid-js"]);

/** Whether a type is an event of the browser. `Event` can also be a record of a
 * calendar, so a type of the file itself does not count. */
function isEventType(context: Context, type: Node): boolean {
  if (type.type !== "TSTypeReference") return false;
  const { typeName } = type;
  const isPart = typeName.type === "TSQualifiedName";
  const last = isPart ? typeName.right : typeName;
  if (last.type !== "Identifier" || !last.name.endsWith("Event")) return false;
  const root = isPart ? typeName.left : typeName;
  const [name] = variableOf(context, root)?.declarations ?? [];
  if (!name) return true;
  const source = outer(outer(name) ?? name);
  return source?.type === "ImportDeclaration" &&
    libraries.has(source.source.value);
}

/** Whether a parameter is an event, by its type or by its name. */
function isEvent(context: Context, node: Identifier): boolean {
  const { name, typeAnnotation } = node;
  if (typeAnnotation) {
    return isEventType(context, typeAnnotation.typeAnnotation);
  }
  return ["e", "event", "evt"].includes(name) || name.endsWith("Event");
}

/** Return the position where a function pauses first, or nothing when it does not. */
function pauseOf(node: AnyFunction): number | undefined {
  if (!node.async || !node.body) return;
  for (const step of below(node.body, (child) => !isFunction(child))) {
    const isPause = step.type === "AwaitExpression" ||
      (step.type === "ForOfStatement" && step.await);
    if (isPause) return step.range[1];
  }
}

function check(context: Context, node: AnyFunction, event: Variable) {
  const pause = pauseOf(node);
  for (const use of event.uses) {
    const member = outer(use);
    if (member?.type !== "MemberExpression" || member.object !== use) continue;
    const name = propertyOf(member) ?? "";
    const isControl = controls.has(name);
    if (name !== "currentTarget" && !isControl) continue;
    const isAfter = pause !== undefined && member.range[0] >= pause &&
      functionAround(member) === node;
    if (!isAfter && !isLate(context, member, node)) continue;
    report(context, {
      at: member,
      message: isControl
        ? `The browser has already acted here. Call "${name}" before the first await, and not in a function that runs later.`
        : `"currentTarget" is null here, because the browser has moved on. Keep it in a variable first.`,
    });
  }
}

/** Report `event.currentTarget` and `event.preventDefault()` after an `await` or in a
 * function that runs later. The first one is `null` by then, and the second one does
 * nothing.
 *
 * From `no-late-current-target-access` and `no-late-event-control` of
 * eslint-plugin-unicorn. */
export const lateEvent: Rule = {
  meta: { type: "problem" },
  create(context) {
    function visit(node: AnyFunction) {
      const [first] = node.params;
      if (first?.type !== "Identifier" || !isEvent(context, first)) return;
      const event = variableOf(context, first);
      if (event) check(context, node, event);
    }
    return {
      ArrowFunctionExpression: visit,
      FunctionDeclaration: visit,
      FunctionExpression: visit,
    };
  },
};
