/** Split a name into its words.
 * @module
 * A name has no tree, so this reads its letters. It asks each letter if it has a large
 * and a small form. A pattern such as `[a-z]` takes the `ä` of `Länge` for a sign.
 */

/** What one character of a name is. */
type Kind = "digit" | "large" | "sign" | "small";

function kindOf(letter: string): Kind {
  if (letter >= "0" && letter <= "9") return "digit";
  const small = letter.toLowerCase();
  const large = letter.toUpperCase();
  // A letter of a script without large letters, such as Hebrew, counts as small.
  if (small === large) return isLetter(letter) ? "small" : "sign";
  return letter === small ? "small" : "large";
}

/** The signs that a name can have are all in ASCII: `_`, `$`, `-` and `.`. */
const isLetter = (letter: string): boolean => letter > "\u007f";

/** Return the words of a name: `parseHTTPRow2` has `parse`, `HTTP`, `Row` and `2`. */
export function wordsOf(name: string): string[] {
  const letters = [...name];
  const kinds = letters.map(kindOf);
  const words: string[] = [];
  let word = "";
  for (const [index, letter] of letters.entries()) {
    const kind = kinds[index];
    const before = kinds[index - 1];
    // The last capital of `HTTPRow` starts the next word.
    const isNext = kind === "large" && before === "large" &&
      kinds[index + 1] === "small";
    const isSame = kind === before || (kind === "small" && before === "large");
    if (word && (isNext || !isSame)) {
      words.push(word);
      word = "";
    }
    if (kind !== "sign") word += letter;
  }
  if (word) words.push(word);
  return words;
}

/** Whether each character of a name is one of these kinds. */
const hasOnly = (name: string, kinds: readonly Kind[]): boolean =>
  name !== "" && [...name].every((letter) => kinds.includes(kindOf(letter)));

/** Whether a name is in `kebab-case`. */
export const isKebab = (name: string): boolean =>
  name.split("-").every((part) => hasOnly(part, ["small", "digit"]));

/** Whether a name is in `PascalCase`. */
export const isPascal = (name: string): boolean =>
  kindOf(name[0] ?? "") === "large" &&
  hasOnly(name, ["large", "small", "digit"]);

/** Whether a name is in `UPPER_CASE`. One word counts too. */
export const isUpper = (name: string): boolean =>
  name.split("_").every((part) =>
    part === "" || hasOnly(part, ["large", "digit"])
  ) && name !== "";

/** Whether a name has small letters on both sides of a `_`. */
export const isSnake = (name: string): boolean =>
  [...name].some((letter, index) =>
    letter === "_" && kindOf(name[index - 1] ?? "") === "small" &&
    kindOf(name[index + 1] ?? "") === "small"
  );
