import { bare, propertyIn } from "../../engine/calls.ts";
import { isFunction } from "../../engine/components.ts";
import { report } from "../../engine/report.ts";
import type { ESTree, Node, Rule } from "../../engine/rule.ts";
import { type Schema, schemaOf, usesZod } from "../../engine/zod.ts";
import { keyOf, propertyOf } from "../../engine/tree.ts";
import { below } from "../../engine/walk.ts";

const checks = new Set(["check", "overwrite", "refine", "superRefine", "with"]);
/** Methods that throw on an object with a check of its own. */
const reshapes = new Set(["exactPartial", "omit", "partial", "pick"]);
/** Methods that give another schema, without the checks before them. */
const resets = new Set(["and", "array", "or", "pipe", "transform", "unwrap"]);
const changes = new Set([
  "normalize",
  "overwrite",
  "slugify",
  "toLowerCase",
  "toUpperCase",
  "transform",
  "trim",
]);

/** Whether the checks of an object still apply before its last step. */
function isRefined({ factory, steps }: Schema): boolean {
  if (!factory.toLowerCase().endsWith("object")) return false;
  const before = steps.slice(0, -1).map(({ name }) => name);
  const last = before.findLastIndex((name) => checks.has(name));
  return last >= 0 && !before.slice(last).some((name) => resets.has(name));
}

/** Whether `extend` writes a key that the object has. */
function isOverwrite(
  { first }: Schema,
  { arguments: [added] }: ESTree.CallExpression,
): boolean {
  const own = first.arguments[0] && bare(first.arguments[0]);
  const next = added && bare(added);
  if (own?.type !== "ObjectExpression") return false;
  if (next?.type !== "ObjectExpression") return false;
  return next.properties.some((item) => {
    const key = item.type === "Property" ? keyOf(item) : undefined;
    return !!key && !!propertyIn(own, key);
  });
}

function throwIn(run: Node | undefined): Node | undefined {
  if (!isFunction(run) || !run.body) return;
  return below(run.body, (child) => !isFunction(child))
    .find(({ type }) => type === "ThrowStatement");
}

/** Report four things that TypeScript accepts and Zod 4 does not do as they look:
 *
 * - `z.coerce.boolean()` makes `true` from the text `"false"`.
 * - `throw` in `refine` leaves `safeParse` as an error.
 * - `pick`, `omit` and `partial` throw after a `refine`, when the file loads.
 * - A key schema with `trim` joins two keys of a record, and one value is lost.
 *
 * From `no-coerce-boolean`, `no-throw-in-refine`, `no-reshape-on-refined-object` and
 * `no-transform-in-record-key` of eslint-plugin-zod. Each one ran with Zod 4.6. */
export const zodTrap: Rule = {
  meta: { type: "problem" },
  create(context) {
    if (!usesZod(context)) return {};
    return {
      CallExpression(node) {
        const callee = bare(node.callee);
        if (callee.type !== "MemberExpression") return;
        const name = propertyOf(callee) ?? "";
        if (name === "refine") {
          const wrong = throwIn(node.arguments[0] && bare(node.arguments[0]));
          if (wrong && schemaOf(context, node)) {
            report(context, {
              at: wrong,
              message:
                "Zod does not catch this, so `safeParse` throws. Return `false`, or add an issue in `superRefine`.",
            });
          }
          return;
        }
        if (reshapes.has(name) || name === "extend") {
          const schema = schemaOf(context, node);
          if (!schema || !isRefined(schema)) return;
          if (name === "extend" && !isOverwrite(schema, node)) return;
          return report(context, {
            at: callee.property,
            message: name === "extend"
              ? "Zod throws here, because the object has a check. Use `safeExtend`, or extend it before the check."
              : `Zod throws here, because the object has a check. Call \`${name}\` before the check.`,
          });
        }
        if (name === "boolean") {
          if (schemaOf(context, node)?.factory !== "coerce.boolean") return;
          return report(context, {
            at: node,
            message:
              'This makes `true` from "false" and from "0". Use `z.stringbool()` for text.',
          });
        }
        if (name !== "record") return;
        const [key] = node.arguments;
        if (!key || schemaOf(context, node)?.factory !== "record") return;
        const change = schemaOf(context, key)?.steps.find((step) =>
          changes.has(step.name)
        );
        if (!change) return;
        report(context, {
          at: key,
          message:
            `\`${change.name}\` can make one key from two, and one value is lost. Check the key without a change.`,
        });
      },
    };
  },
};
