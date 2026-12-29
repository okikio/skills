import { usesOf } from "../../engine/names.ts";
import { report } from "../../engine/report.ts";
import type { ESTree, Rule } from "../../engine/rule.ts";

/** The import and the export each say the name once. */
const own = 2;

/** Rewrite `import * as pool from "./pool.ts"; export { pool }` as one public
 * `export * as pool from "./pool.ts"`, so the decision is visible in one line. */
export const namespaceExport: Rule = {
  meta: { type: "suggestion", fixable: "code", hasSuggestions: true },
  create(context) {
    const { sourceCode } = context;
    const spaces = new Map<string, ESTree.ImportDeclaration>();
    const exports: ESTree.ExportNamedDeclaration[] = [];

    /** Whether another module loads between two places. Modules start in the order in
     * which a file names them, so a move changes that order. */
    const isBetween = (from: number, to: number): boolean =>
      sourceCode.ast.body.some((item) =>
        item.range[0] > from && item.range[0] < to &&
        "source" in item && !!item.source
      );

    function check(node: ESTree.ExportNamedDeclaration) {
      const [only, ...others] = node.specifiers;
      if (only?.local.type !== "Identifier") return;
      const from = spaces.get(only.local.name);
      if (!from) return;
      const name = sourceCode.getText(only.exported);
      const source = sourceCode.getText(from.source);
      const isAlone = others.length === 0 &&
        usesOf(context, only.local.name).length === own;
      const [start, end] = from.range;
      const line = sourceCode.text[end] === "\n" ? end + 1 : end;
      report(context, {
        at: node,
        message:
          `Write export * as ${name} from ${source}. It shows that the whole module becomes public.`,
        // Another use in the file still needs the import.
        edits: isAlone
          ? [
            { range: [start, line], text: "" },
            { range: node.range, text: `export * as ${name} from ${source};` },
          ]
          : undefined,
        changes: isBetween(start, node.range[0])
          ? "Export it here. The module then starts after the ones that this file imports in between."
          : undefined,
      });
    }
    return {
      ImportDeclaration(node) {
        const [first] = node.specifiers;
        if (first?.type !== "ImportNamespaceSpecifier") return;
        spaces.set(first.local.name, node);
      },
      ExportNamedDeclaration(node) {
        if (!node.source) exports.push(node);
      },
      "Program:exit": () => exports.forEach(check),
    };
  },
};
