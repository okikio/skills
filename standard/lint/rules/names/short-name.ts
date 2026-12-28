import { report } from "../../engine/report.ts";
import type { ESTree, Node, Rule } from "../../engine/rule.ts";
import { isExported } from "../../engine/tree.ts";
import { isUpper, wordsOf } from "../../engine/words.ts";

const limit = 4;
/** A role at the end of a name is free. */
const roles = new Set(["Schema", "Type", "Error", "Options"]);
/** Products with a capital inside. Each one is one word. */
const products = new Set([
  "ClickHouse",
  "GitHub",
  "JavaScript",
  "LogTape",
  "OpenApi",
  "OpenTelemetry",
  "PostHog",
  "TypeScript",
]);

/** Count the words of a name. An acronym is one word too. */
function count(name: string): number {
  const words = wordsOf(name);
  if (words.length > 1 && roles.has(words.at(-1) ?? "")) words.pop();
  return words.filter((word, index) =>
    !products.has(`${words[index - 1]}${word}`)
  ).length;
}

/** Report an exported name of more than four words. One is best, and three is the
 * point to look again. The package, the file and the namespace already tell the
 * rest: `storage.open`, not `openStorageDatabase`. */
export const shortName: Rule = {
  meta: { type: "suggestion" },
  create(context) {
    function check(id: Node | null | undefined) {
      if (id?.type !== "Identifier" || isUpper(id.name)) return;
      const words = count(id.name);
      if (words <= limit) return;
      report(context, {
        at: id,
        message:
          `${words} words. Let the file and the import namespace carry the context, or split the responsibility.`,
      });
    }
    const own = (node: Node & { id?: Node | null }) => {
      if (isExported(node)) check(node.id);
    };
    return {
      FunctionDeclaration: own,
      ClassDeclaration: own,
      TSInterfaceDeclaration: own,
      TSTypeAliasDeclaration: own,
      VariableDeclaration(node: ESTree.VariableDeclaration) {
        if (isExported(node)) node.declarations.forEach(({ id }) => check(id));
      },
    };
  },
};
