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

/** One word of a comment, and where it stands. */
interface Word {
  text: string;
  start: number;
}

/** Phrases by their first word, so most words need one look. */
const phrases = Map.groupBy(plain.keys(), (phrase) => phrase.split(" ")[0]);

/** Read the words of a comment. Prose has no tree, so this reads letters. A character is
 * a letter when it has a large and a small form. */
function* wordsIn(text: string): Generator<Word> {
  let start = -1;
  for (let at = 0; at <= text.length; at++) {
    const letter = text[at] ?? "";
    const isLetter = letter.toLowerCase() !== letter.toUpperCase();
    if (isLetter && start < 0) start = at;
    if (isLetter || start < 0) continue;
    yield { text: text.slice(start, at), start };
    start = -1;
  }
}

/** Return each long phrase of a comment, as it stands there. */
function* found(text: string): Generator<Word> {
  let end = 0;
  for (const word of wordsIn(text)) {
    if (word.start < end) continue;
    const phrase = phrases.get(word.text.toLowerCase())?.find((item) => {
      const place = text.slice(word.start, word.start + item.length);
      const next = text[word.start + item.length] ?? "";
      return place.toLowerCase() === item &&
        next.toLowerCase() === next.toUpperCase();
    });
    if (!phrase) continue;
    end = word.start + phrase.length;
    yield { text: text.slice(word.start, end), start: word.start };
  }
}

/** Whether a place is between two backticks. A name there is code. */
const isInCode = (text: string, place: number): boolean =>
  text.slice(0, place).split("`").length % 2 === 0;

/** Keep the first letter large when it was. */
const likeFirst = (old: string, word: string): string =>
  old[0] === old[0]?.toLowerCase()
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
          for (const { text, start } of found(comment.value)) {
            if (isInCode(comment.value, start)) continue;
            const phrase = text.toLowerCase();
            const word = plain.get(phrase);
            const where = at(first + start, text.length);
            report(context, {
              at: where,
              message: word
                ? `Write "${word}", not "${phrase}".`
                : `Leave out "${phrase}".`,
              edits: word
                ? [{ ...where, text: likeFirst(text, word) }]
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
