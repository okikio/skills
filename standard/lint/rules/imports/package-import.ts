import { dirname, resolve, sep } from "node:path";
import { eachImport, quoted } from "../../engine/imports.ts";
import { report } from "../../engine/report.ts";
import type { Rule } from "../../engine/rule.ts";
import { packageOf } from "../../project/packages.ts";

/** Rewrite a relative path into another package as that package's import name. */
export const packageImport: Rule = {
  meta: { type: "suggestion", fixable: "code" },
  create(context) {
    const folder = dirname(context.filename);
    return eachImport((source) => {
      if (!source.value.startsWith(".")) return;
      const path = resolve(folder, source.value);
      const to = packageOf(dirname(path));
      const from = packageOf(folder);
      if (!to?.name || !from || to === from) return;
      // A member may read the config of the workspace around it.
      if (from.root.startsWith(to.root + sep)) return;
      const name = to.exported.get(path);
      report(context, {
        at: source,
        message: name
          ? `Import the package by its name: ${name}`
          : `${to.name} does not export this file. Export it there, or import what it exports.`,
        edits: name
          ? [{ range: source.range, text: quoted(source, name) }]
          : undefined,
      });
    });
  },
};
