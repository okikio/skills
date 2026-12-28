import { specifierOf } from "../../engine/imports.ts";
import { report } from "../../engine/report.ts";
import type { Node, Rule } from "../../engine/rule.ts";
import { pathOf } from "../../engine/tree.ts";

/** Packages whose purpose is to start another program. */
const starters = new Set([
  "@david/dax",
  "child_process",
  "cross-spawn",
  "dax",
  "execa",
  "tinyexec",
  "zx",
]);

/** Report code that starts another program. A library call has types, errors and
 * cancellation; a command line has text. A task starts programs. */
export const noProgram: Rule = {
  meta: { type: "suggestion" },
  create(context) {
    const add = (at: Node) =>
      report(context, {
        at,
        message:
          "TypeScript does not start programs. Call the library, or let a Mise task run the command.",
      });
    return {
      ImportDeclaration({ source }) {
        if (starters.has(specifierOf(source.value).name)) add(source);
      },
      MemberExpression(node) {
        const { property } = node;
        if (property.type !== "Identifier" || property.name !== "Command") {
          return;
        }
        if (pathOf(node) === "Deno.Command") add(node);
      },
    };
  },
};
