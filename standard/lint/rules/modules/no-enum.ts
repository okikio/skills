import { report } from "../../engine/report.ts";
import type { Rule } from "../../engine/rule.ts";

/** Report an `enum`. It adds code that no type checker can remove, and a value from
 * JSON does not fit it. An object with `as const` gives the names and the type. */
export const noEnum: Rule = {
  meta: { type: "suggestion" },
  create(context) {
    return {
      TSEnumDeclaration(node) {
        report(context, {
          at: node,
          message:
            "Use an object with `as const`, and `(typeof Name)[keyof typeof Name]` for its type.",
        });
      },
    };
  },
};
