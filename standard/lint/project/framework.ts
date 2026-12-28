/** Find out which library draws the elements of a file.
 * @module
 * React and Solid write the same JSX and need opposite advice: a Solid component must
 * not take its props apart, and a React component may. So no rule guesses. When the
 * file and its manifest do not tell, there is no answer, and the rules are silent.
 */
import { dirname, join } from "node:path";
import type { Context } from "../engine/rule.ts";
import { fields, readFields } from "./jsonc.ts";
import { packageOf } from "./packages.ts";

/** A library that turns JSX into a page. */
export type Framework = "react" | "solid";

const files = new WeakMap<object, Framework | undefined>();

const starts = (module: string, names: readonly string[]): boolean =>
  names.some((name) => module === name || module.startsWith(`${name}/`));

function ofModule(module: string): Framework | undefined {
  if (starts(module, ["react", "react-dom", "@base-ui/react"])) return "react";
  if (starts(module, ["solid-js", "@solidjs", "@kobalte"])) return "solid";
  if (module.startsWith("@tanstack/react-")) return "react";
  if (module.startsWith("@tanstack/solid-")) return "solid";
}

/** Read `@jsxImportSource solid-js` in a comment. TypeScript obeys it before a config. */
function ofPragma({ sourceCode }: Context): Framework | undefined {
  const mark = "@jsxImportSource";
  if (!sourceCode.text.includes(mark)) return;
  for (const { value } of sourceCode.getAllComments()) {
    const words = value.replaceAll("\n", " ").split(" ").filter(Boolean);
    const found = ofModule(words[words.indexOf(mark) + 1] ?? "");
    if (words.includes(mark)) return found;
  }
}

/** Return the library of a file. */
export function frameworkOf(context: Context): Framework | undefined {
  const { ast } = context.sourceCode;
  if (files.has(ast)) return files.get(ast);
  let found = ofPragma(context);
  if (!found) {
    const used = new Set(
      ast.body.flatMap((item) =>
        item.type === "ImportDeclaration"
          ? ofModule(item.source.value) ?? []
          : []
      ),
    );
    if (used.size === 1) [found] = used;
    if (used.size === 0) found = ofPackage(context.filename);
  }
  files.set(ast, found);
  return found;
}

function ofPackage(path: string): Framework | undefined {
  const names = packageOf(dirname(path))?.dependencies;
  if (!names) return;
  const isReact = names.has("react");
  if (isReact === names.has("solid-js")) return;
  return isReact ? "react" : "solid";
}

const versions = new Map<string, number | undefined>();

/** Return the major version of a package that a file gets: the installed one, or the
 * one that the manifest asks for. `catalog:` alone does not tell. */
export function majorOf(path: string, name: string): number | undefined {
  const folder = dirname(path);
  const key = `${name} ${folder}`;
  if (versions.has(key)) return versions.get(key);
  let found: number | undefined;
  for (let at = folder; found === undefined; at = dirname(at)) {
    const installed = readFields(
      join(at, "node_modules", name, "package.json"),
    );
    const manifest = readFields(join(at, "package.json"));
    const asked = {
      ...fields(manifest.devDependencies),
      ...fields(manifest.dependencies),
      ...fields(manifest.peerDependencies),
    };
    found = major(installed.version) ?? major(asked[name]);
    if (dirname(at) === at) break;
  }
  versions.set(key, found);
  return found;
}

/** Return `19` for `19.3.1`, `^19.0.0`, `npm:react@19` and `>=19`. */
function major(version: unknown): number | undefined {
  if (typeof version !== "string") return;
  const text = version.slice(version.lastIndexOf("@") + 1);
  let start = 0;
  while (start < text.length && !isDigit(text[start])) start++;
  const value = Number.parseInt(text.slice(start), 10);
  return Number.isNaN(value) ? undefined : value;
}

const isDigit = (letter = ""): boolean => letter >= "0" && letter <= "9";
