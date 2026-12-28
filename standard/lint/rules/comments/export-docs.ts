import { docOf } from "../../engine/comments.ts";
import { isGenerated, nameOf } from "../../engine/files.ts";
import { report } from "../../engine/report.ts";
import type { ESTree, Node, Rule } from "../../engine/rule.ts";
import { declared } from "../../engine/tree.ts";

/** List the names that a statement at the top of a module declares. */
function namesOf(node: Node): string[] {
  if (node.type === "VariableDeclaration") {
    return node.declarations.flatMap(({ id }) => declared(id));
  }
  return "id" in node ? declared(node.id) : [];
}

/** List the names that `export { a }` and `export default a` make public later. */
function exportedLater(node: ESTree.Program["body"][number]): string[] {
  if (node.type === "ExportNamedDeclaration" && !node.source) {
    return node.specifiers.flatMap(({ local }) => declared(local));
  }
  if (node.type !== "ExportDefaultDeclaration") return [];
  return declared(node.declaration);
}

/** Require a TSDoc comment on each public declaration. A later export list can
 * make an earlier declaration public, a destructured variable included. */
export const exportDocs: Rule = {
  meta: { type: "suggestion" },
  create(context) {
    const { filename } = context;
    if (nameOf(filename).roles.at(-1) === "d" || isGenerated(filename)) {
      return {};
    }
    function check(node: Node) {
      const doc = docOf(context, node);
      if (doc && !doc.startsWith("@")) return;
      report(context, {
        at: node,
        message:
          "Explain this export’s public contract in an attached TSDoc comment.",
      });
    }
    return {
      Program({ body }) {
        const later = new Set(body.flatMap(exportedLater));
        for (const node of body) {
          if (node.type === "ExportNamedDeclaration") {
            if (node.declaration) check(node);
          } else if (node.type === "ExportDefaultDeclaration") {
            if (node.declaration.type !== "Identifier") check(node);
          } else if (namesOf(node).some((name) => later.has(name))) {
            check(node);
          }
        }
      },
    };
  },
};
