import { existsSync, statSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { isJavaScript } from "../../engine/files.ts";
import { eachImport, quoted } from "../../engine/imports.ts";
import { report } from "../../engine/report.ts";
import type { Rule } from "../../engine/rule.ts";

const code = [".ts", ".tsx", ".mts", ".js", ".jsx", ".mjs"];
const endings = [...code, ...code.map((item) => `/index${item}`)];

/** Return the path without a JavaScript extension or a `/` at its end. */
function plain(path: string): string {
  if (isJavaScript(path)) return path.slice(0, path.lastIndexOf("."));
  return path.endsWith("/") ? path.slice(0, -1) : path;
}

const isFile = (path: string): boolean =>
  statSync(path, { throwIfNoEntry: false })?.isFile() ?? false;

/** Write the real file in a relative import: `./rows.ts`, not `./rows` or
 * `./rows.js`. Deno, Node and a bundler then find the same file without a search. */
export const fileExtension: Rule = {
  meta: { type: "suggestion", fixable: "code" },
  create(context) {
    const folder = dirname(context.filename);
    return eachImport((source) => {
      const { value } = source;
      if (!value.startsWith(".")) return;
      // `./icon.svg?url` tells the bundler how to load it.
      if (value.includes("?") || value.includes("#")) return;
      if (isFile(resolve(folder, value))) return;
      const base = plain(value);
      const ending = endings.find((item) =>
        existsSync(resolve(folder, base) + item)
      );
      // A file that does not exist is for the type checker to report.
      if (!ending) return;
      const name = base + ending;
      report(context, {
        at: source,
        message: `Write the real file name: ${name}`,
        edits: [{ range: source.range, text: quoted(source, name) }],
      });
    });
  },
};
