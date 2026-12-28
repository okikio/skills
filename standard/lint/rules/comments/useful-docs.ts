import { docOf } from "../../engine/comments.ts";
import { report } from "../../engine/report.ts";
import type { ESTree, Node, Rule } from "../../engine/rule.ts";
import { declared, isExported, outer } from "../../engine/tree.ts";
import { wordsOf } from "../../engine/words.ts";

/** Words that add nothing to a name. */
const filler = new Set(
  ("a an and are as by class component constant creates create defines define for from function get gets given " +
    "handle handles helper holds in instance interface into is it its method new object of on or public return returns " +
    "represents set sets that the this to type used utility value with").split(
      " ",
    ),
);

/** Marks of a comment that says more than words: a tag, a link or code. */
const marks = ["@", "{", "`"];

/** Return the word without a plural `s`. `us` and `is` keep theirs. */
function singular(word: string): string {
  if (word.length > 3 && word.endsWith("s")) return word.slice(0, -1);
  return word;
}

const plainWords = (text: string): string[] =>
  wordsOf(text).map((word) => singular(word.toLowerCase()));

/** Report "Gets the root" above `getRoot`. It repeats the name, so it hides that
 * the contract is not explained. */
export const usefulDocs: Rule = {
  meta: { type: "suggestion" },
  create(context) {
    function check(node: Node, names: readonly string[]) {
      const whole = isExported(node) ? outer(node) ?? node : node;
      const doc = docOf(context, whole);
      if (!doc || marks.some((mark) => doc.includes(mark))) return;
      const known = new Set(names.flatMap(plainWords));
      const says = plainWords(doc).some((word) =>
        !known.has(word) && !filler.has(word) && !filler.has(`${word}s`)
      );
      if (says) return;
      report(context, {
        at: whole,
        message:
          "This comment repeats the name. Say what the reader cannot see: the reason, the unit, the owner, the limit or the failure.",
      });
    }
    const named = (node: Node & { id?: Node | null }) =>
      check(node, declared(node.id));
    const keyed = (node: Node & { key: Node }) =>
      check(node, [context.sourceCode.getText(node.key)]);
    return {
      FunctionDeclaration: named,
      ClassDeclaration: named,
      TSInterfaceDeclaration: named,
      TSTypeAliasDeclaration: named,
      VariableDeclaration: (node: ESTree.VariableDeclaration) =>
        check(node, node.declarations.flatMap(({ id }) => declared(id))),
      MethodDefinition: keyed,
      PropertyDefinition: keyed,
      TSPropertySignature: keyed,
      TSMethodSignature: keyed,
    };
  },
};
