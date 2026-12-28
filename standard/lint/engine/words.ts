/** Split a name into its words.
 * @module
 * A name has no tree, so the patterns here read letters. Each one is a fixed
 * pattern with one way to match, so its time grows with the length of the name.
 */

/** Return the words of a name: `parseHTTPRow2` has `parse`, `HTTP`, `Row` and `2`. */
export function wordsOf(name: string): string[] {
  const runs = name.match(/[A-Z]+|[a-z]+|\d+|[^A-Za-z\d]+/g) ?? [];
  const words: string[] = [];
  /** The capital that starts the next word: `R` of `Row` in the run `HTTPR`. */
  let start = "";
  for (const [index, run] of runs.entries()) {
    const next = runs[index + 1] ?? "";
    if (isUpper(run) && /^[a-z]/.test(next)) {
      if (run.length > 1) words.push(run.slice(0, -1));
      start = run.slice(-1);
    } else if (/^[A-Za-z\d]/.test(run)) {
      words.push(start + run);
      start = "";
    }
  }
  return words;
}

/** Whether a name is in `kebab-case`. */
export const isKebab = (name: string): boolean =>
  /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name);

/** Whether a name is in `PascalCase`. */
export const isPascal = (name: string): boolean =>
  /^[A-Z][A-Za-z0-9]*$/.test(name);

/** Whether a name is in `UPPER_CASE`. One word counts too. */
export const isUpper = (name: string): boolean => /^[A-Z0-9_]+$/.test(name);

/** Whether a name has small letters on both sides of a `_`. */
export const isSnake = (name: string): boolean => /[a-z]_[a-z]/.test(name);
