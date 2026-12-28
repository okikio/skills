import { dirname, relative, resolve } from "node:path";
import { eachImport, quoted } from "../../engine/imports.ts";
import { report } from "../../engine/report.ts";
import type { Rule } from "../../engine/rule.ts";
import { packageOf, shortName } from "../../project/packages.ts";

/** Rewrite `../resources/rows.ts` as `#/resources/rows.ts` inside a package. The
 * reader sees where the file is, and it can move without a change to its imports.
 * The manifest names the root: `#/*`, or `#src/*` for Bun, which does not read `#/`.
 * Without such a name, one step up may stay. */
export const rootImport: Rule = {
  meta: { type: "suggestion", fixable: "code" },
  create(context) {
    const folder = dirname(context.filename);
    return eachImport((source) => {
      if (!source.value.startsWith("../")) return;
      const from = packageOf(folder);
      const path = resolve(folder, source.value);
      if (!from || packageOf(dirname(path)) !== from) return;
      const name = shortName(from, path);
      if (name) {
        return report(context, {
          at: source,
          message: `Import it from the package root: ${name}`,
          edits: [{ range: source.range, text: quoted(source, name) }],
        });
      }
      if (!source.value.startsWith("../../")) return;
      const rest = relative(from.root, path).replaceAll("\\", "/");
      const owner = from.name || "this package";
      report(context, {
        at: source,
        message:
          `Map "#/*" to "./*" in the imports of ${owner}, and import #/${rest}.`,
      });
    });
  },
};
