import { bare, propertyIn } from "../../../engine/calls.ts";
import { isFunction, results } from "../../../engine/components.ts";
import { report } from "../../../engine/report.ts";
import type { Rule } from "../../../engine/rule.ts";
import { usesQuery } from "../../../engine/tanstack.ts";
import { below } from "../../../engine/walk.ts";

/** Report a `queryFn` that returns nothing. TanStack Query takes `undefined` for an error,
 * so the query fails after the request worked. Return `null` when there is no answer.
 *
 * From `no-void-query-fn` of @tanstack/eslint-plugin-query. That one reads types; this one
 * reports a body without any `return` of a value. */
export const queryResult: Rule = {
  meta: { type: "problem" },
  create(context) {
    if (!usesQuery(context)) return {};
    return {
      ObjectExpression(node) {
        if (!propertyIn(node, "queryKey")) return;
        const property = propertyIn(node, "queryFn");
        const run = property && bare(property.value);
        if (!isFunction(run) || run.body?.type !== "BlockStatement") return;
        if (!results(run).next().done) return;
        // A function that only throws has no result either, and that is its plan.
        const isThrow = [...below(run.body, (child) => !isFunction(child))]
          .some(({ type }) => type === "ThrowStatement");
        if (isThrow) return;
        report(context, {
          at: property ?? node,
          message:
            "This returns nothing, and TanStack Query then reports an error. Return the answer, or `null`.",
        });
      },
    };
  },
};
