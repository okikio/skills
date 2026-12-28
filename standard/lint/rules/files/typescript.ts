import { isJavaScript, nameOf } from "../../engine/files.ts";
import { reportFile } from "../../engine/report.ts";
import type { Rule } from "../../engine/rule.ts";

/** Report a JavaScript file. Nothing checks its types. */
export const typescript: Rule = {
  meta: { type: "suggestion" },
  create(context) {
    return {
      Program() {
        if (!isJavaScript(context.filename)) return;
        const { base, extension } = nameOf(context.filename);
        const name = base.slice(0, -extension.length) +
          (extension === ".jsx" ? ".tsx" : ".ts");
        reportFile(
          context,
          `Write ${name}. Deno, Node and Vite run TypeScript as it is.`,
        );
      },
    };
  },
};
