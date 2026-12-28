import { isGenerated } from "../../engine/files.ts";
import { reportFile } from "../../engine/report.ts";
import type { Rule } from "../../engine/rule.ts";

const limit = 500;

/** Count the lines. The break at the end of the last line starts no new one. */
function linesOf(text: string): number {
  let lines = 1;
  let at = text.indexOf("\n");
  while (at >= 0 && at < text.length - 1) {
    lines++;
    at = text.indexOf("\n", at + 1);
  }
  return lines;
}

/** Report a file of more than 500 lines. From about 300 lines, look for a second
 * responsibility: keep the main idea in the file and move the details out. */
export const fileSize: Rule = {
  meta: { type: "suggestion" },
  create(context) {
    return {
      Program() {
        if (isGenerated(context.filename)) return;
        const lines = linesOf(context.sourceCode.text);
        if (lines <= limit) return;
        reportFile(
          context,
          `${lines} lines exceed ${limit}. Split by responsibility.`,
        );
      },
    };
  },
};
