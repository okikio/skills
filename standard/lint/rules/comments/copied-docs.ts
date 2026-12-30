import { docAbove, docOf } from "../../engine/comments.ts";
import { descriptionOf } from "../../engine/descriptions.ts";
import { report } from "../../engine/report.ts";
import type { Node, Rule } from "../../engine/rule.ts";
import { isExported, outer } from "../../engine/tree.ts";
import { wordsOf } from "../../engine/words.ts";

/** Return the words of a text with one space around each. The end of a sentence, a line
 * break and a capital then make no difference. */
const spaced = (text: string): string =>
  ` ${wordsOf(text).join(" ").toLowerCase()} `;

/** Report a comment that says again what `description` or `.describe(…)` says below it, such
 * as "Rename a tag." above `endpoint.patch({ description: "Rename a tag." })`.
 *
 * A caller of the API reads the description, and somebody who changes this code reads both.
 * That person learns nothing from the second one, and the two differ after the next edit.
 * A comment with one more fact stays. So does one with a tag such as `@deprecated`,
 * because the description does not have that word. */
export const copiedDocs: Rule = {
  meta: { type: "suggestion", hasSuggestions: true },
  create(context) {
    function check(node: Node, value: Node | null) {
      const comment = docAbove(context, node);
      const doc = docOf(context, node);
      const description = comment && doc && descriptionOf(context, value);
      if (!description) return;
      if (!spaced(description).includes(spaced(doc))) return;
      report(context, {
        at: comment,
        message:
          "This comment repeats the description below it. Remove it, or say what the description cannot: when the product needs this, and what runs before and after it.",
        changes:
          "Removes the comment. An editor and `deno doc` then show no text for this name, and the description stays.",
        edits: [{ range: [comment.range[0], node.range[0]], text: "" }],
      });
    }
    return {
      VariableDeclaration(node) {
        const [only, ...more] = node.declarations;
        // One comment above two values belongs to neither of them.
        if (!only || more.length > 0) return;
        check(isExported(node) ? outer(node) ?? node : node, only.init);
      },
      ExportDefaultDeclaration: (node) => check(node, node.declaration),
      Property: (node) => check(node, node.value),
    };
  },
};
