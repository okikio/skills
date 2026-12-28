import { report } from "../../engine/report.ts";
import type { Context, Edit, ESTree, Rule } from "../../engine/rule.ts";
import { keyOf } from "../../engine/tree.ts";

type Member = ESTree.MethodDefinition | ESTree.PropertyDefinition;

const keyword = "public";
/** With one of these in front, a line can join the line above it. */
const joins = new Set(["[", "(", "*"]);

const skipSpace = (text: string, start: number): number => {
  let at = start;
  while (at < text.length && text.charCodeAt(at) <= 32) at++;
  return at;
};

/** Return the edit that removes `public`. It stands after the decorators, and before
 * every other word. A comment in that place needs a person. */
function removal({ sourceCode }: Context, node: Member): Edit[] | undefined {
  const { text } = sourceCode;
  const after = node.decorators.at(-1)?.range[1] ?? node.range[0];
  const start = skipSpace(text, after);
  if (!text.startsWith(keyword, start)) return;
  const end = skipSpace(text, start + keyword.length);
  if (joins.has(text[end] ?? "") || text[end] === "/") return;
  return [{ range: [start, end], text: "" }];
}

/** Remove `public`, which is the default, and report `private`, which stops nobody
 * when the program runs. `#name` does. */
export const memberAccess: Rule = {
  meta: { type: "suggestion", fixable: "code" },
  create(context) {
    function check(node: Member) {
      if (node.accessibility === "public") {
        report(context, {
          at: node,
          message: "Leave out public. It is the default.",
          edits: removal(context, node),
        });
      } else if (
        node.accessibility === "private" && keyOf(node) !== "constructor"
      ) {
        report(context, {
          at: node.key,
          message:
            "Use #name. The keyword private is gone when the program runs.",
        });
      }
    }
    return {
      MethodDefinition: check,
      PropertyDefinition: check,
      // Here the word makes the field, so it cannot go alone.
      TSParameterProperty: (node) =>
        report(context, {
          at: node,
          message:
            "Declare the field in the class, and set it in the constructor. Node does not run a parameter property.",
        }),
    };
  },
};
