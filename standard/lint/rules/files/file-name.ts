import { basename, dirname } from "node:path";
import { nameOf } from "../../engine/files.ts";
import { reportFile } from "../../engine/report.ts";
import type { Rule } from "../../engine/rule.ts";
import { isKebab, isPascal } from "../../engine/words.ts";
import { isVague } from "./vague.ts";

/** Characters that a router reads at the start of a file name. */
const routeMarks = new Set(["[", "(", "$", "+"]);
/** Deno's own suffixes for a test and a benchmark. */
const denoSuffixes = ["_test", "_bench"];

/** Return the name without what a framework adds: a `_` before it, and `_test`. */
function ownName(stem: string): string {
  let name = stem;
  while (name.startsWith("_")) name = name.slice(1);
  const suffix = denoSuffixes.find((item) => name.endsWith(item));
  return suffix ? name.slice(0, -suffix.length) : name;
}

/** Return what is wrong with the name of a file. */
function wrong(path: string): string | undefined {
  const { base, stem, roles, extension } = nameOf(path);
  const own = ownName(stem);
  if (routeMarks.has(base[0] ?? "") || own === "") return;
  if (roles.includes("spec")) {
    const name = base.replace(".spec.", ".test.");
    return `Name it ${name}. One suffix finds every test.`;
  }
  // An Astro component has the name that a page writes: `<ButtonLink />`.
  const isComponent = extension === ".astro" && isPascal(own);
  if (!isComponent && !isKebab(own)) {
    return `Use kebab-case for the file name ${base}.`;
  }
  if (isVague(own)) {
    return `"${own}" can hold anything. Name the file after what it does.`;
  }
  const folder = basename(dirname(path));
  const concept = folder.endsWith("s") ? folder.slice(0, -1) : folder;
  if (concept.length > 2 && own.startsWith(`${concept}-`)) {
    const name = base.slice(base.indexOf(concept) + concept.length + 1);
    return `The folder already says "${folder}". Name the file ${name}.`;
  }
}

/** Name a file after its one concept, in kebab-case, without its folder's name.
 * A route file keeps the characters that its framework reads. */
export const fileName: Rule = {
  meta: { type: "suggestion" },
  create(context) {
    return {
      Program() {
        const message = wrong(context.filename);
        if (message) reportFile(context, message);
      },
    };
  },
};
