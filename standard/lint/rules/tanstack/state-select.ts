import {
  bare,
  hasImport,
  hasSpread,
  importOf,
  propertyIn,
} from "../../engine/calls.ts";
import { report } from "../../engine/report.ts";
import type { Rule } from "../../engine/rule.ts";
import { optionsOf } from "../../engine/tanstack.ts";
import { outer } from "../../engine/tree.ts";

const routers = new Set([
  "useChildMatches",
  "useMatches",
  "useParentMatches",
  "useRouterState",
]);
const stores = new Set(["useSelector", "useStore"]);

const isRouter = (module: string): boolean =>
  module === "@tanstack/react-router";
const isStore = (module: string): boolean => module === "@tanstack/react-store";
const isKnown = (module: string): boolean =>
  isRouter(module) || isStore(module);

/** Ask a component to choose what it reads from the router or a store:
 * `useRouterState({ select: (state) => state.location })`. Without it, the component
 * renders again for every change of all of it.
 *
 * From `no-unselected-router-state` of @tanstack/eslint-plugin-router. The part for
 * TanStack Store follows its documentation; nobody has a lint for it. It reports a store
 * only when the next step takes one field out, because a small store can be read whole. */
export const stateSelect: Rule = {
  meta: { type: "suggestion" },
  create(context) {
    if (!hasImport(context, isKnown)) return {};
    return {
      CallExpression(node) {
        const found = importOf(context, node.callee, isKnown);
        if (!found) return;
        if (isRouter(found.module) && routers.has(found.name)) {
          const [first] = node.arguments;
          const options = optionsOf(node);
          if (first && !options && bare(first).type !== "ObjectExpression") {
            return;
          }
          if (
            options && (hasSpread(options) || propertyIn(options, "select"))
          ) {
            return;
          }
          return report(context, {
            at: node,
            message:
              `This renders again for every change of the router. Give it \`select\`, with only what this component shows.`,
          });
        }
        if (!isStore(found.module) || !stores.has(found.name)) return;
        if (node.arguments.length !== 1) return;
        const around = outer(node);
        const isPart = around?.type === "MemberExpression" ||
          (around?.type === "VariableDeclarator" &&
            around.id.type === "ObjectPattern");
        if (!isPart) return;
        report(context, {
          at: node,
          message:
            `This renders again for every change of the store. Select the part: \`${found.name}(store, (state) => state.…)\`.`,
        });
      },
    };
  },
};
