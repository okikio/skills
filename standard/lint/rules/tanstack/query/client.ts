import { importOf } from "../../../engine/calls.ts";
import { componentAround, runsWith } from "../../../engine/components.ts";
import { report } from "../../../engine/report.ts";
import type { Rule } from "../../../engine/rule.ts";
import { isQuery, usesQuery } from "../../../engine/tanstack.ts";
import { frameworkOf } from "../../../project/framework.ts";

/** Report `new QueryClient()` in the body of a React component. Each render then makes an
 * empty cache, and every query starts again. A component of Solid runs once, so there it
 * is right.
 *
 * From `stable-query-client` of @tanstack/eslint-plugin-query. */
export const queryClient: Rule = {
  meta: { type: "problem" },
  create(context) {
    if (!usesQuery(context)) return {};
    return {
      NewExpression(node) {
        const name = importOf(context, node.callee, isQuery)?.name;
        if (name !== "QueryClient") return;
        const component = componentAround(node);
        // An async component renders once, on the server.
        if (!component || component.async) return;
        // `useState(() => new QueryClient())` keeps the first one.
        if (!runsWith(node, component) || frameworkOf(context) !== "react") {
          return;
        }
        report(context, {
          at: node,
          message:
            "Each render makes a new, empty cache here. Write `useState(() => new QueryClient())`, or make it outside.",
        });
      },
    };
  },
};
