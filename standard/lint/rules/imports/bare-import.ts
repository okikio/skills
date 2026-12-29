import { dirname } from "node:path";
import { eachImport, quoted, specifierOf } from "../../engine/imports.ts";
import { report } from "../../engine/report.ts";
import type { Rule } from "../../engine/rule.ts";
import { packageOf } from "../../project/packages.ts";

/** Where a specifier says how to get a package. The manifest already does. */
const sources = new Set(["npm:", "jsr:", "http:", "https:"]);

/** Keep versions in the manifest. `npm:zod@4` in one file and `zod` in another can
 * load two copies of one library. */
export const bareImport: Rule = {
  meta: { type: "suggestion", hasSuggestions: true },
  create(context) {
    // A script with a shebang is a program of its own, so it names its versions.
    if (context.sourceCode.text.startsWith("#!")) return {};
    return eachImport((source) => {
      if (!source.value.includes(":")) return;
      const { scheme, name, path } = specifierOf(source.value);
      if (!sources.has(scheme)) return;
      const known = packageOf(dirname(context.filename))?.dependencies;
      report(context, {
        at: source,
        message:
          "Write the bare name. The manifest or the catalog owns the version.",
        edits: known?.has(name)
          ? [{ range: source.range, text: quoted(source, name + path) }]
          : undefined,
        changes: `Write \`${
          name + path
        }\`. The version then comes from the manifest.`,
      });
    });
  },
};
