import { dirname } from "node:path";
import { nameOf } from "../../engine/files.ts";
import { reportFile } from "../../engine/report.ts";
import type { Rule } from "../../engine/rule.ts";
import { siblings } from "../../project/folders.ts";

/** Report `pay.handler.ts` without `pay.definition.ts`. The definition says what
 * comes in and goes out, and the handler does the work. A reader who has one looks
 * for the other in the same folder, under the same name. */
export const handlerPair: Rule = {
  meta: { type: "suggestion" },
  create(context) {
    return {
      Program() {
        const { stem, roles } = nameOf(context.filename);
        if (roles[0] !== "handler") return;
        const isPaired = siblings(dirname(context.filename)).some((name) => {
          const near = nameOf(name);
          return near.stem === stem && near.roles[0] === "definition";
        });
        if (isPaired) return;
        reportFile(
          context,
          `Put ${stem}.definition.ts beside it. It says what the handler takes and gives.`,
        );
      },
    };
  },
};
