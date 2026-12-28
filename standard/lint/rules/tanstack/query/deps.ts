import { isReact } from "../../../engine/components.ts";
import { bare, hasImport, importOf } from "../../../engine/calls.ts";
import { report } from "../../../engine/report.ts";
import type { Rule } from "../../../engine/rule.ts";
import { variableOf } from "../../../engine/scopes.ts";
import { queryCall, queryHooks, usesQuery } from "../../../engine/tanstack.ts";
import { outer } from "../../../engine/tree.ts";

const listed = new Set([
  "useCallback",
  "useEffect",
  "useLayoutEffect",
  "useMemo",
]);

/** Report the result of `useQuery` or `useMutation` in a dependency list. It is a new
 * object in each render, so the effect always runs and the memo never helps. Take out the
 * field: `const { mutate } = useMutation(…)`, and then `[mutate]`.
 *
 * From `no-unstable-deps` of @tanstack/eslint-plugin-query. */
export const queryDeps: Rule = {
  meta: { type: "problem" },
  create(context) {
    if (!usesQuery(context)) return {};
    if (!hasImport(context, isReact)) return {};
    return {
      CallExpression(node) {
        const list = node.arguments[1] && bare(node.arguments[1]);
        if (list?.type !== "ArrayExpression") return;
        const hook = importOf(context, node.callee, isReact)?.name;
        if (!hook || !listed.has(hook)) return;
        for (const item of list.elements) {
          if (item?.type !== "Identifier") continue;
          const [name] = variableOf(context, item)?.declarations ?? [];
          const declaration = name && outer(name);
          if (declaration?.type !== "VariableDeclarator") continue;
          if (declaration.init?.type !== "CallExpression") continue;
          const called = queryCall(context, declaration.init) ?? "";
          if (!queryHooks.has(called) && called !== "useMutation") continue;
          report(context, {
            at: item,
            message:
              `"${item.name}" is a new object in each render. Take the field that you need out of it, and list that.`,
          });
        }
      },
    };
  },
};
