import { bare, hasSpread, propertyIn } from "../../engine/calls.ts";
import { isFunction, steps } from "../../engine/components.ts";
import { report } from "../../engine/report.ts";
import type { Context, ESTree, Node, Rule } from "../../engine/rule.ts";
import {
  isWrite,
  type Variable,
  variableOf,
  variablesOf,
} from "../../engine/scopes.ts";
import { reactiveOf, solidName, usesSolid } from "../../engine/solid.ts";
import { outer, propertyOf } from "../../engine/tree.ts";

/** Methods that change a list in place. */
const changes = new Set([
  "copyWithin",
  "fill",
  "pop",
  "push",
  "reverse",
  "shift",
  "sort",
  "splice",
  "unshift",
]);

/** Whether a use of a store changes it: `store.rows[0].name = "a"`. */
function changesStore(use: Node): boolean {
  let at = use;
  for (let around = outer(at); around; around = outer(at)) {
    if (around.type === "TSNonNullExpression") {
      at = around;
      continue;
    }
    if (around.type !== "MemberExpression" || around.object !== at) break;
    at = around;
  }
  if (at === use) return false;
  const around = outer(at);
  if (around?.type === "UnaryExpression") return around.operator === "delete";
  const isCall = around?.type === "CallExpression" && around.callee === at;
  if (isCall && at.type === "MemberExpression") {
    return changes.has(propertyOf(at) ?? "");
  }
  return isWrite(at);
}

/** Whether a signal may change while something is calculated. Solid 2 has the option
 * `ownedWrite` for it. An option that the file does not show counts as a yes. */
function isOwned(variable: Variable | undefined): boolean {
  const [name] = variable?.declarations ?? [];
  const declaration = name && outer(outer(name) ?? name);
  if (declaration?.type !== "VariableDeclarator") return false;
  if (declaration.init?.type !== "CallExpression") return false;
  const given = declaration.init.arguments[1];
  const options = given && bare(given);
  if (!options) return false;
  return options.type !== "ObjectExpression" || hasSpread(options) ||
    !!propertyIn(options, "ownedWrite");
}

const effects = new Set(["createEffect", "createRenderEffect"]);

/** Return the function of a call that only calculates. In Solid 2, an effect has two
 * functions, and the first one does. */
function pureIn(context: Context, node: ESTree.CallExpression) {
  const name = solidName(context, node.callee) ?? "";
  const [first, second] = node.arguments.map(bare);
  const isPure = name === "createMemo" ||
    (effects.has(name) && isFunction(second));
  if (isPure && isFunction(first)) return first;
}

/** Change a store of Solid through its setter, and change nothing while a memo is
 * calculated. A write to the store itself is lost, and a write in a memo can start the
 * memo again.
 *
 * From `no-store-mutation-outside-setter` and `no-write-in-pure-computation` of
 * eslint-plugin-solid. */
export const solidWrite: Rule = {
  meta: { type: "problem" },
  create(context) {
    if (!usesSolid(context)) return {};
    function check(variable: Variable) {
      if (reactiveOf(context, variable) !== "store") return;
      for (const use of variable.uses) {
        if (!changesStore(use)) continue;
        report(context, {
          at: use,
          message:
            `Solid drops this change of "${variable.name}". Use its setter, or \`produce\` for several changes.`,
        });
      }
    }
    return {
      CallExpression(node) {
        const run = pureIn(context, node);
        if (!run?.body) return;
        for (const step of steps(run.body)) {
          if (step.type !== "CallExpression") continue;
          const variable = variableOf(context, step.callee);
          if (reactiveOf(context, variable) !== "setter") continue;
          if (isOwned(variable)) continue;
          report(context, {
            at: step,
            message:
              `This function only calculates. Call "${variable?.name}" in an event or in an effect.`,
          });
        }
      },
      "Program:exit"() {
        for (const variable of variablesOf(context)) check(variable);
      },
    };
  },
};
