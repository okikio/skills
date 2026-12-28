import { report } from "../../engine/report.ts";
import type { Node, Rule } from "../../engine/rule.ts";
import { fits, isTall } from "./fits.ts";

/** Exits that say everything in one line. */
const exits = new Set<Node["type"]>([
  "ReturnStatement",
  "ThrowStatement",
  "ContinueStatement",
  "BreakStatement",
]);

/** Write `if (signal.aborted) return;` without braces. A branch that does more than
 * leave keeps them. */
export const guard: Rule = {
  meta: { type: "layout", fixable: "code" },
  create(context) {
    const { sourceCode } = context;
    return {
      IfStatement(node) {
        const { consequent, alternate, parent } = node;
        if (alternate || parent.type === "IfStatement") return;
        if (consequent.type !== "BlockStatement") return;
        const [only, ...more] = consequent.body;
        if (!only || more.length || !exits.has(only.type)) return;
        if (sourceCode.getCommentsInside(consequent).length) return;
        const text = sourceCode.getText(only);
        // Without the `}`, `return` would take the code after it as its value.
        const exit = text.endsWith(";") ? text : `${text};`;
        // A condition of several lines needs the brace to show where it ends.
        const head = sourceCode.text.slice(node.range[0], consequent.range[0]);
        if (isTall(exit) || isTall(head)) return;
        if (!fits(context, consequent, exit)) return;
        report(context, {
          at: consequent,
          message: "Write this guard on one line, without braces.",
          edits: [{ range: consequent.range, text: exit }],
        });
      },
    };
  },
};
