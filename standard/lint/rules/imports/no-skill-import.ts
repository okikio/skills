import { partsOf } from "../../engine/files.ts";
import { eachImport } from "../../engine/imports.ts";
import { report } from "../../engine/report.ts";
import type { Rule } from "../../engine/rule.ts";

const agents = new Set([".agents", ".claude"]);

/** Keep application imports independent of an agent's local installation. */
export const noSkillImport: Rule = {
  meta: { type: "problem" },
  create(context) {
    return eachImport((source) => {
      const parts = partsOf(source.value);
      const isSkill = parts.some((part, index) =>
        agents.has(part) && parts[index + 1] === "skills"
      );
      if (!isSkill) return;
      report(context, {
        at: source,
        message:
          "Use a declared project dependency instead of importing from an installed skill.",
      });
    });
  },
};
