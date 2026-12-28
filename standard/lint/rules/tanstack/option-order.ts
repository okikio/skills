import { importOf } from "../../engine/calls.ts";
import { report } from "../../engine/report.ts";
import type { Context, Edit, ESTree, Rule } from "../../engine/rule.ts";
import { isQuery, optionsOf } from "../../engine/tanstack.ts";
import { keyOf } from "../../engine/tree.ts";

/** Which option must come before which. TypeScript reads an object from the top, and a
 * later function gets its types from an earlier one. */
interface Order {
  isWanted: (module: string) => boolean;
  names: ReadonlySet<string>;
  /** Each group must stand after the group before it. */
  groups: readonly (readonly string[])[];
}

const isRouter = (module: string): boolean =>
  module === "@tanstack/react-router" || module === "@tanstack/solid-router";

const orders: readonly Order[] = [
  {
    isWanted: isQuery,
    names: new Set([
      "infiniteQueryOptions",
      "useInfiniteQuery",
      "useSuspenseInfiniteQuery",
    ]),
    groups: [["queryFn"], ["getPreviousPageParam", "getNextPageParam"]],
  },
  {
    isWanted: isQuery,
    names: new Set(["mutationOptions", "useMutation"]),
    groups: [["onMutate"], ["onError", "onSettled"]],
  },
  {
    isWanted: isRouter,
    names: new Set([
      "createFileRoute",
      "createRootRoute",
      "createRootRouteWithContext",
      "createRoute",
    ]),
    groups: [
      ["params", "validateSearch"],
      ["search"],
      ["loaderDeps", "ssr"],
      ["context"],
      ["beforeLoad"],
      ["loader"],
      [
        "onEnter",
        "onStay",
        "onLeave",
        "head",
        "scripts",
        "headers",
        "remountDeps",
      ],
    ],
  },
];

/** Return the order for a call. `createFileRoute("/")({ … })` has its options in the
 * second call. */
function orderOf(
  context: Context,
  node: ESTree.CallExpression,
): Order | undefined {
  const callee = node.callee.type === "CallExpression"
    ? node.callee.callee
    : node.callee;
  return orders.find(({ isWanted, names }) => {
    const found = importOf(context, callee, isWanted);
    return !!found && names.has(found.name);
  });
}

/** Put the options of TanStack in the order in which TypeScript can read their types. In
 * another order `context` becomes `unknown`, and no error says why.
 *
 * From `infinite-query-property-order` and `mutation-property-order` of
 * @tanstack/eslint-plugin-query, and `create-route-property-order` of
 * @tanstack/eslint-plugin-router. */
export const optionOrder: Rule = {
  meta: { type: "problem", fixable: "code" },
  create(context) {
    const { sourceCode } = context;
    return {
      CallExpression(node) {
        const options = optionsOf(node);
        if (!options || options.properties.length < 2) return;
        const groups = orderOf(context, node)?.groups;
        if (!groups) return;
        // A spread can bring any option, so nothing moves across it.
        if (options.properties.some(({ type }) => type !== "Property")) return;
        const placed = options.properties.flatMap((item) => {
          const name = item.type === "Property" ? keyOf(item) : undefined;
          const rank = groups.findIndex((group) => group.includes(name ?? ""));
          return rank < 0 ? [] : [{ item, name, rank }];
        });
        const wrong = placed.find(({ rank }, index) =>
          index > 0 && rank < (placed[index - 1]?.rank ?? 0)
        );
        if (!wrong) return;
        const sorted = placed.toSorted((left, right) => left.rank - right.rank);
        const edits: Edit[] = placed.flatMap(({ item }, index) => {
          const next = sorted[index];
          if (!next || next.item === item) return [];
          return [{ range: item.range, text: sourceCode.getText(next.item) }];
        });
        // A comment above an option would stay behind.
        const hasComment = sourceCode.getCommentsInside(options).length > 0;
        report(context, {
          at: wrong.item,
          message:
            `Put "${wrong.name}" higher. TypeScript reads the types of the later options from it.`,
          edits: hasComment ? undefined : edits,
        });
      },
    };
  },
};
