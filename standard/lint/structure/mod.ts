/** Check the files that a code linter cannot read: manifests, the pnpm catalog,
 * Deno and Mise configs, tasks and workflows.
 * @module
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import * as packages from "./packages.ts";
import { type Finding, read } from "./project.ts";
import * as tasks from "./tasks.ts";

export { checkIslands } from "./islands.ts";
export type { Finding };

/** What to leave out. */
export interface Options {
  /** The names of the rules to leave out. */
  off?: readonly string[];
}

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
 * nothing. `root` is the folder with the root manifest. */
export function check(root: string, { off = [] }: Options = {}): Finding[] {
  const project = read(resolve(root));
  const found = [...project.invalid, ...rules.flatMap((rule) => rule(project))];
  return found.filter(({ rule }) => !off.includes(rule)).sort((left, right) =>
    left.path.localeCompare(right.path) || left.line - right.line
  );
}

/** Repair what has one right answer, and return what is left for a person. Each
 * round applies one repair to a file, because a repair moves the text after it. */
export function fix(root: string, options?: Options): Finding[] {
  for (;;) {
    const found = check(root, options);
    const next = new Map<string, Finding>();
    for (const item of found) {
      if (item.fix && !next.has(item.path)) next.set(item.path, item);
    }
    if (next.size === 0) return found;
    for (const { path, fix: edit } of next.values()) {
      if (!edit) continue;
      const file = join(resolve(root), path);
      const text = readFileSync(file, "utf8");
      writeFileSync(
        file,
        text.slice(0, edit.start) + edit.text + text.slice(edit.end),
      );
    }
  }
}
