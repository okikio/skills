import { bare } from "../../../engine/calls.ts";
import { report } from "../../../engine/report.ts";
import type { ESTree, Node, Rule } from "../../../engine/rule.ts";
import { variableOf } from "../../../engine/scopes.ts";
import { queryCall, queryHooks, usesQuery } from "../../../engine/tanstack.ts";
import { outer } from "../../../engine/tree.ts";
import { frameworkOf } from "../../../project/framework.ts";

const restIn = (node: Node | null): ESTree.Node | undefined =>
  node?.type === "ObjectPattern"
    ? node.properties.find((item) => item.type === "RestElement")
    : undefined;

/** Report `const { data, ...rest } = useQuery(…)` and `{ ...query }`. TanStack Query
 * watches which fields a component reads. The rest reads all of them, so the component
 * renders again for each step of each request.
 *
 * From `no-rest-destructuring` of @tanstack/eslint-plugin-query. */
export const queryRest: Rule = {
  meta: { type: "suggestion" },
  create(context) {
    if (!usesQuery(context)) return {};
    return {
      CallExpression(node) {
        if (!queryHooks.has(queryCall(context, node) ?? "")) return;
        if (frameworkOf(context) !== "react") return;
        const declaration = outer(node);
        if (declaration?.type !== "VariableDeclarator") return;
        const places: Node[] = [];
        const rest = restIn(declaration.id);
        if (rest) places.push(rest);
        for (const use of variableOf(context, declaration.id)?.uses ?? []) {
          const around = outer(use);
          if (around?.type === "SpreadElement") places.push(around);
          if (around?.type !== "VariableDeclarator" || !around.init) continue;
          const own = bare(around.init) === use ? restIn(around.id) : undefined;
          if (own) places.push(own);
        }
        for (const place of places) {
          report(context, {
            at: place,
            message:
              "This reads every field of the query, so each step of a request renders again. Take only the fields that you use.",
          });
        }
      },
    };
  },
};
