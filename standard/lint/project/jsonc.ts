/** Read JSON that may have comments and trailing commas.
 * @module
 * The plugin has no dependency, so it runs from a folder of skills too. The checks
 * in `structure/` use `jsonc-parser`, because they also repair a file.
 */
import { readFileSync } from "node:fs";

/** Return the position after the string that starts at `start`. */
function stringEnd(text: string, start: number): number {
  for (let at = start + 1; at < text.length; at++) {
    if (text[at] === "\\") at++;
    else if (text[at] === '"') return at + 1;
  }
  return text.length;
}

/** Return the position after the comment that starts at `start`. */
function commentEnd(text: string, start: number): number {
  const isLine = text[start + 1] === "/";
  const end = text.indexOf(isLine ? "\n" : "*/", start + 2);
  if (end < 0) return text.length;
  return isLine ? end : end + 2;
}

/** Remove what JSON does not have. It reads each character once. */
export function plainJson(text: string): string {
  let plain = "";
  /** Where the last comma is in `plain`, when nothing came after it. */
  let comma = -1;
  for (let at = 0; at < text.length;) {
    const letter = text[at] ?? "";
    const next = text[at + 1];
    if (letter === "/" && (next === "/" || next === "*")) {
      at = commentEnd(text, at);
      continue;
    }
    const end = letter === '"' ? stringEnd(text, at) : at + 1;
    if (comma >= 0 && (letter === "}" || letter === "]")) {
      plain = plain.slice(0, comma) + plain.slice(comma + 1);
    }
    if (letter === ",") comma = plain.length;
    else if (letter.trim()) comma = -1;
    plain += text.slice(at, end);
    at = end;
  }
  return plain;
}

/** Any object of a file. Nobody checked its values yet. */
export type Fields = Record<string, unknown>;

/** Return the fields of an object. Anything else has none. */
export function fields(value: unknown): Fields {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return value as Fields;
}

/** Read a JSON file. A file that is absent or invalid counts as empty, because
 * another tool reports it. */
export function readFields(path: string): Fields {
  try {
    return fields(JSON.parse(plainJson(readFileSync(path, "utf8"))));
  } catch {
    return {};
  }
}
