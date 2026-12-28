import { report } from "../../engine/report.ts";
import type { Ranged, Rule } from "../../engine/rule.ts";

/** Long or fashionable words, and the plain word for each one. */
const plain = new Map([
  ["utilize", "use"],
  ["utilizes", "uses"],
  ["utilized", "used"],
  ["utilizing", "using"],
  ["leverage", "use"],
  ["leverages", "uses"],
  ["leveraged", "used"],
  ["leveraging", "using"],
  ["in order to", "to"],
  ["prior to", "before"],
  ["subsequent to", "after"],
  ["due to the fact that", "because"],
  ["at this point in time", "now"],
  ["functionality", "feature"],
  ["facilitates", "helps"],
  ["seamlessly", ""],
]);

/** Prose has no tree, so this reads letters. It is a fixed list of words without a
 * repeat, so its time grows with the length of the comment and not faster. */
const pattern = new RegExp(`\\b(?:${[...plain.keys()].join("|")})\\b`, "gi");

/** Whether a place is between two backticks. A name there is code. */
const isInCode = (text: string, place: number): boolean =>
  text.slice(0, place).split("`").length % 2 === 0;

/** Keep the first letter large when it was. */
const likeFirst = (found: string, word: string): string =>
  found[0] === found[0]?.toLowerCase()
    ? word
    : `${word[0]?.toUpperCase()}${word.slice(1)}`;

/** Replace long words in comments, and report an em dash. A name between backticks
 * is code, so it stays. */
export const plainComments: Rule = {
  meta: { type: "suggestion", fixable: "code" },
  create(context) {
    const { sourceCode } = context;
    const at = (start: number, length: number): Ranged => ({
      range: [start, start + length],
    });
    return {
      Program() {
        for (const comment of sourceCode.getAllComments()) {
          if (comment.type === "Shebang") continue;
          const first = comment.range[0] + 2;
          for (const { 0: found, index } of comment.value.matchAll(pattern)) {
            if (isInCode(comment.value, index)) continue;
            const phrase = found.toLowerCase();
            const word = plain.get(phrase);
            const where = at(first + index, found.length);
            report(context, {
              at: where,
              message: word
                ? `Write "${word}", not "${phrase}".`
                : `Leave out "${phrase}".`,
              edits: word
                ? [{ ...where, text: likeFirst(found, word) }]
                : undefined,
            });
          }
          const dash = comment.value.indexOf("\u2014");
          if (dash < 0) continue;
          report(context, {
            at: at(first + dash, 1),
            message:
              "Use a full stop, a colon or a comma. An em dash joins two sentences that are easier to read apart.",
          });
        }
      },
    };
  },
};
