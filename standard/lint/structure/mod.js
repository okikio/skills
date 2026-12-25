/** Check the files that a code linter cannot read: manifests, the pnpm catalog,
 * Deno and Mise configs, tasks and workflows.
 * @module
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import * as packages from "./packages.js";
import { read } from "./project.js";
import * as tasks from "./tasks.js";

/** @typedef {import("./project.js").Finding} Finding */

const rules = [
  packages.catalog,
  packages.unusedCatalog,
  packages.denoImports,
  packages.manifest,
  tasks.oneConfig,
  tasks.toolVersion,
  tasks.taskFile,
  tasks.taskCache,
  tasks.glob,
  tasks.ownAction,
  tasks.workflow,
  tasks.benchTypes,
];

/** Return every finding of a repository, in the order of its files. It writes
 * nothing.
 * @param {string} root The folder with the root manifest.
 * @param {{ off?: readonly string[] }} [options] `off` names the rules to leave out.
 * @returns {Finding[]} */
export function check(root, { off = [] } = {}) {
  const project = read(resolve(root));
  const found = [...project.invalid, ...rules.flatMap((rule) => rule(project))];
  return found.filter(({ rule }) => !off.includes(rule)).sort((left, right) =>
    left.path.localeCompare(right.path) || left.line - right.line
  );
}

/** Repair what has one right answer, and return what is left for a person. Each
 * round applies one repair to a file, because a repair moves the text after it.
 * @param {string} root
 * @param {{ off?: readonly string[] }} [options]
 * @returns {Finding[]} */
export function fix(root, options) {
  for (;;) {
    const found = check(root, options);
    /** @type {Map<string, Finding>} */
    const next = new Map();
    for (const item of found) {
      if (item.fix && !next.has(item.path)) next.set(item.path, item);
    }
    if (next.size === 0) return found;
    for (const { path, fix: edit } of next.values()) {
      const file = join(resolve(root), path);
      const text = readFileSync(file, "utf8");
      if (!edit) continue;
      writeFileSync(
        file,
        text.slice(0, edit.start) + edit.text + text.slice(edit.end),
      );
    }
  }
}
