import { report } from "../../engine/report.ts";
import type { Node, Rule } from "../../engine/rule.ts";
import { lastName, pathOf } from "../../engine/tree.ts";
import { isPascal, isSnake, isUpper } from "../../engine/words.ts";

const verbs = ["connect", "create", "get", "load", "open", "parse", "read"];
/** Methods that read or build something: `load`, `loadSync`, `loadAsync`. */
const work = new Set(
  verbs.flatMap((verb) => [verb, `${verb}Sync`, `${verb}Async`]),
);

/** Whether a value is the result of work, so it is no fixed constant. */
function isResult(node: Node | null): boolean {
  if (node?.type === "AwaitExpression") return true;
  if (node?.type === "ArrowFunctionExpression") return true;
  if (node?.type !== "CallExpression") return false;
  return node.callee.type === "MemberExpression" &&
    work.has(lastName(pathOf(node.callee)) ?? "");
}

/** Keep one case for each kind of name: `camelCase` for values, `PascalCase` for
 * types and schemas, and `UPPER_CASE` only for a fixed constant. */
export const nameCase: Rule = {
  meta: { type: "suggestion" },
  create(context) {
    function value(id: Node | null | undefined) {
      if (id?.type !== "Identifier" || !isSnake(id.name)) return;
      report(context, {
        at: id,
        message:
          "Use camelCase. Keep the spelling of an outside format at the place that reads it.",
      });
    }
    function type({ id }: { id?: Node | null }) {
      if (id?.type !== "Identifier" || isPascal(id.name)) return;
      report(context, { at: id, message: "Use PascalCase for a type." });
    }
    return {
      ClassDeclaration: type,
      TSInterfaceDeclaration: type,
      TSTypeAliasDeclaration: type,
      FunctionDeclaration: ({ id }) => value(id),
      VariableDeclarator({ id, init }) {
        value(id);
        if (id.type !== "Identifier" || !isUpper(id.name)) return;
        if (!id.name.slice(1, -1).includes("_") || !isResult(init)) return;
        report(context, {
          at: id,
          message:
            "Use camelCase. UPPER_CASE says that the value is a fixed constant.",
        });
      },
    };
  },
};
