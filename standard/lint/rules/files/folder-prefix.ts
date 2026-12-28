import { dirname } from "node:path";
import { nameOf } from "../../engine/files.ts";
import { reportFile } from "../../engine/report.ts";
import type { Rule } from "../../engine/rule.ts";
import { siblings } from "../../project/folders.ts";

/** Words that many sibling files share for a good reason: a protocol, and React hooks. */
const families = new Set(["oauth", "use"]);
/** A folder with two files is not worth a level. */
const smallest = 3;

/** Report `preview-page.ts`, `preview-size.ts` and `preview-theme.ts`. A prefix
 * that three files share is a folder that nobody made. */
export const folderPrefix: Rule = {
  meta: { type: "suggestion" },
  create(context) {
    return {
      Program() {
        const { stem, roles } = nameOf(context.filename);
        const [prefix, ...rest] = stem.split("-");
        if (!prefix || !rest.length || families.has(prefix)) return;
        if (roles.includes("test") || roles.includes("bench")) return;
        const names = siblings(dirname(context.filename))
          .map((name) => nameOf(name).stem)
          .filter((name) => name.startsWith(`${prefix}-`));
        const family = [...new Set(names)];
        // The first file reports for all of them.
        if (family.length < smallest || family[0] !== stem) return;
        reportFile(
          context,
          `${family.length} files here start with "${prefix}-". Make the folder ${prefix}/ and drop the prefix.`,
        );
      },
    };
  },
};
