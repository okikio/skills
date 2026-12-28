import { bare, hasImport, importOf, propertyIn } from "../../engine/calls.ts";
import { componentAround, runsWith } from "../../engine/components.ts";
import { report } from "../../engine/report.ts";
import type { Context, Node, Rule } from "../../engine/rule.ts";
import { isFixed, variableOf } from "../../engine/scopes.ts";
import { optionsOf } from "../../engine/tanstack.ts";
import { outer, propertyOf } from "../../engine/tree.ts";

/** Methods that make a new list. */
const copies = new Set([
  "concat",
  "filter",
  "flat",
  "flatMap",
  "map",
  "slice",
  "toReversed",
  "toSorted",
]);

/** Return the part of a value that is new in each render: `[]` in `data ?? []`. */
function freshIn(context: Context, value: Node): Node | undefined {
  const node = bare(value);
  switch (node.type) {
    case "ArrayExpression":
      return node;
    case "LogicalExpression":
      return freshIn(context, node.right);
    case "ConditionalExpression":
      return freshIn(context, node.consequent) ??
        freshIn(context, node.alternate);
    case "CallExpression": {
      const callee = bare(node.callee);
      if (callee.type !== "MemberExpression") return;
      const name = propertyOf(callee) ?? "";
      return copies.has(name) ? node : undefined;
    }
    case "Identifier": {
      const variable = variableOf(context, node);
      const [name] = variable?.declarations ?? [];
      const declaration = name && outer(name);
      if (!variable || !isFixed(variable)) return;
      if (declaration?.type !== "VariableDeclarator") return;
      if (declaration.id !== name || !declaration.init) return;
      const component = componentAround(declaration);
      // A list at the top of the file is made once.
      if (!component || !runsWith(declaration, component)) return;
      return freshIn(context, declaration.init);
    }
    default:
  }
}

const isTable = (module: string): boolean => module === "@tanstack/react-table";

/** Ask for one `data` and one `columns` across renders. TanStack Table compares them by
 * identity. A new list in each render makes it calculate every row again, and with some
 * options it never stops.
 *
 * TanStack says this in its guide about data, and no lint of theirs checks it. */
export const stableRows: Rule = {
  meta: { type: "problem" },
  create(context) {
    if (!hasImport(context, isTable)) return {};
    return {
      CallExpression(node) {
        const name = importOf(context, node.callee, isTable)?.name;
        if (name !== "useTable" && name !== "useReactTable") return;
        const options = optionsOf(node);
        for (const name of ["data", "columns"]) {
          const value = options && propertyIn(options, name)?.value;
          const fresh = value && freshIn(context, value);
          if (!fresh) continue;
          report(context, {
            at: fresh,
            message:
              `This makes a new list in each render, and the table then calculates every row again. Keep it outside the component, or in useMemo.`,
          });
        }
      },
    };
  },
};
