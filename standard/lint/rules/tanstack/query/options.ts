import { bare, propertyIn } from "../../../engine/calls.ts";
import { isSupport } from "../../../engine/files.ts";
import { report } from "../../../engine/report.ts";
import type { ESTree, Node, Rule } from "../../../engine/rule.ts";
import {
  optionsOf,
  queryCall,
  queryHooks,
  usesQuery,
} from "../../../engine/tanstack.ts";
import { propertyOf } from "../../../engine/tree.ts";

/** Methods of a client that load a query. */
const loads = new Set([
  "ensureInfiniteQueryData",
  "ensureQueryData",
  "fetchInfiniteQuery",
  "fetchQuery",
  "prefetchInfiniteQuery",
  "prefetchQuery",
]);

/** Ask for `queryOptions({ queryKey, queryFn })` in one place. A loader, a component and
 * an invalidation then share one key, and TypeScript knows what the cache holds for it.
 *
 * From `prefer-query-options` of @tanstack/eslint-plugin-query. */
export const queryOptions: Rule = {
  meta: { type: "suggestion" },
  create(context) {
    if (!usesQuery(context) || isSupport(context.filename)) return {};
    function check(at: Node, options: ESTree.ObjectExpression | undefined) {
      if (!options || !propertyIn(options, "queryKey")) return;
      if (!propertyIn(options, "queryFn")) return;
      report(context, {
        at,
        message:
          "Keep the key and the function together in `queryOptions({ … })`, and pass that. A loader and an invalidation can then use the same one.",
      });
    }
    return {
      CallExpression(node) {
        const callee = bare(node.callee);
        const isLoad = callee.type === "MemberExpression" &&
          loads.has(propertyOf(callee) ?? "");
        if (isLoad) return check(callee, optionsOf(node));
        if (queryHooks.has(queryCall(context, node) ?? "")) {
          check(node.callee, optionsOf(node));
        }
      },
    };
  },
};
