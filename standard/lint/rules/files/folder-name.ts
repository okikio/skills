import { basename, dirname, relative } from "node:path";
import { partsOf } from "../../engine/files.ts";
import { reportFile } from "../../engine/report.ts";
import type { Rule } from "../../engine/rule.ts";
import { siblings } from "../../project/folders.ts";
import { packageOf } from "../../project/packages.ts";
import { isVague } from "./vague.ts";

/** Folders that group code by the kind of syntax. */
const syntax = new Set(["classes", "functions", "interfaces", "enums"]);
/** Folders whose tree is the address of a page. */
const routes = new Set(["pages", "routes", "app"]);
const testFolders = new Set(["test", "tests"]);
const limit = 4;

/** Whether a tree of tests repeats the tree of the source: `tests/unit/src/…`. */
function copiesSource(parts: readonly string[]): boolean {
  return parts.some((part, index) => {
    if (!testFolders.has(part)) return false;
    const next = parts[index + 1];
    return next === "src" || next === "unit" && parts[index + 2] === "src";
  });
}

/** Return what is wrong with a folder, from its path in the package. */
function wrong(parts: readonly string[]): string | undefined {
  const last = parts.at(-1) ?? "";
  const bad = parts.find(isVague);
  if (bad) {
    return `The folder "${bad}" can hold anything. Name the capability, or move each file to its owner.`;
  }
  if (syntax.has(last)) {
    return `Group by capability, not by kind of syntax ("${last}").`;
  }
  if (last === "__tests__" || last === "__mocks__") {
    return "Put the test beside its source as `name.test.ts`.";
  }
  if (copiesSource(parts)) {
    return "Do not copy the source tree under tests. Put the test beside its source.";
  }
  if (parts.length > limit && !parts.some((part) => routes.has(part))) {
    return `${parts.length} folders deep in its package. Four is the limit; let a parent carry less.`;
  }
}

/** Give a folder one capability. Only the first code file of a folder reports, so
 * one wrong folder is one finding. */
export const folderName: Rule = {
  meta: { type: "suggestion" },
  create(context) {
    return {
      Program() {
        const folder = dirname(context.filename);
        const [first] = siblings(folder);
        if (first && first !== basename(context.filename)) return;
        const root = packageOf(folder)?.root;
        if (!root) return;
        const message = wrong(partsOf(relative(root, folder)));
        if (message) reportFile(context, message);
      },
    };
  },
};
