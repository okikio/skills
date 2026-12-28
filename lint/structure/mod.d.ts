/** One replacement in a file. */
interface Edit {
  start: number;
  end: number;
  text: string;
}
/** One problem, at a line that starts at 1. */
interface Finding {
  rule: string;
  path: string;
  line: number;
  message: string;
  fix?: Edit | undefined;
}
/** What to leave out. */
export interface Options {
  /** The names of the rules to leave out. */
  off?: readonly string[];
}
/** Return every finding of a repository, in the order of its files. It writes
 * nothing. `root` is the folder with the root manifest. */
export declare function check(root: string, { off }?: Options): Finding[];
/** Repair what has one right answer, and return what is left for a person. Each
 * round applies one repair to a file, because a repair moves the text after it. */
export declare function fix(root: string, options?: Options): Finding[];
export type { Finding };