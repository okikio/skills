/** Read one file, and find the line of a value in it.
 * @module
 * Each format has its own parser, and the parser knows where a value stands. A
 * search for the name would find it in a comment or under another key.
 */
import { findNodeAtLocation, getNodeValue, parseTree } from "jsonc-parser";
import type { ParseError } from "jsonc-parser";
import { parse as parseToml } from "smol-toml";
import { isMap, isScalar, parseDocument } from "yaml";
import { type Fields, fields } from "../project/jsonc.ts";

/** The way to a value: `["jobs", "test"]`. */
export type Path = readonly string[];

/** One file with its text and its parsed value. */
export interface Source {
  /** Path from the root, with `/`. */
  path: string;
  text: string;
  /** An empty object when the file is invalid. */
  value: Fields;
  /** Return the line of a value. Lines start at 1, and an absent value is there too. */
  lineOf(at: Path): number;
}

/** What a parser gives for one text. */
type Parsed = Pick<Source, "lineOf" | "value">;

/** Read a text. It throws when no tool can read the file. */
export type Parser = (text: string) => Parsed;

/** Return the line of a position. Lines start at 1. */
export const lineAt = (text: string, index: number): number =>
  text.slice(0, Math.max(index, 0)).split("\n").length;

/** Read JSON with comments. */
export const json: Parser = (text) => {
  const errors: ParseError[] = [];
  const tree = parseTree(text, errors, { allowTrailingComma: true });
  const [first] = errors;
  if (first) {
    throw new SyntaxError(`Line ${lineAt(text, first.offset)} is not JSON.`);
  }
  return {
    value: fields(tree && getNodeValue(tree)),
    lineOf(at) {
      const node = tree && findNodeAtLocation(tree, [...at]);
      return node ? lineAt(text, node.offset) : 1;
    },
  };
};

/** Read YAML. */
export const yaml: Parser = (text) => {
  const document = parseDocument(text);
  if (document.errors[0]) throw document.errors[0];
  return {
    value: fields(document.toJS()),
    lineOf(at) {
      const around = document.getIn(at.slice(0, -1), true);
      if (!isMap(around)) return 1;
      const key = around.items.map((item) => item.key).find((item) =>
        isScalar(item) && String(item.value) === at.at(-1)
      );
      return isScalar(key) ? lineAt(text, key.range?.[0] ?? 0) : 1;
    },
  };
};

/** Read TOML. Its parser gives no positions, so this finds the line that starts with
 * the last name of the path, or its table. */
export const toml: Parser = (text) => ({
  value: fields(parseToml(text)),
  lineOf(at) {
    const name = at.at(-1) ?? "";
    const starts = [`[${at.join(".")}]`, `${name} `, `${name}=`, `"${name}"`];
    const index = text.split("\n").findIndex((line) =>
      starts.some((start) => line.trimStart().startsWith(start))
    );
    return Math.max(index, 0) + 1;
  },
});

/** Read a script. It has lines and no values. */
export const script: Parser = () => ({ value: {}, lineOf: () => 1 });
