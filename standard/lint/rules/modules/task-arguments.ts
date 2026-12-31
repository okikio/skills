import { report } from "../../engine/report.ts";
import type { Rule } from "../../engine/rule.ts";
import { pathOf } from "../../engine/tree.ts";

/** The places where a runtime keeps the words of a command line. */
const commandLines = new Set(["Deno.args", "Bun.argv", "process.argv"]);

/** Report code that reads the words of its own command line. A task describes its
 * arguments in `#USAGE` lines, and Mise then checks them, writes the help and completes
 * them in the shell. A published command gets the same from Optique, whose `run` reads
 * the command line itself. */
export const taskArguments: Rule = {
  meta: { type: "suggestion" },
  create(context) {
    return {
      MemberExpression(node) {
        if (!commandLines.has(pathOf(node) ?? "")) return;
        report(context, {
          at: node,
          message:
            "Describe the arguments in `#USAGE` lines of the Mise task and read `usage_*` through `@okikio/env`. In a published command, let `run` of Optique read them.",
        });
      },
    };
  },
};
