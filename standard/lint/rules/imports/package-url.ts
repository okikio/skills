import { dirname, resolve, sep } from "node:path";
import { report } from "../../engine/report.ts";
import type { Rule } from "../../engine/rule.ts";
import { pathOf, stringOf } from "../../engine/tree.ts";
import { packageOf } from "../../project/packages.ts";

/** Report `new URL("../../other/file", import.meta.url)` when it leaves the package. */
export const packageUrl: Rule = {
  meta: { type: "problem" },
  create(context) {
    return {
      NewExpression(node) {
        if (pathOf(node.callee) !== "URL") return;
        const [path, base] = node.arguments;
        const value = stringOf(path);
        if (!value?.startsWith(".")) return;
        if (pathOf(base) !== "import.meta.url") return;
        const folder = dirname(context.filename);
        const from = packageOf(folder);
        const target = resolve(folder, value);
        // The root of the package, and of the workspace around it, is a place to start.
        if (!from || `${from.root}${sep}`.startsWith(target + sep)) return;
        if (packageOf(target) === from) return;
        report(context, {
          at: node,
          message:
            "This path leaves the package. Import what you need from the package that owns the file.",
        });
      },
    };
  },
};
