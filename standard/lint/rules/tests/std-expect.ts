import { isTest } from "../../engine/files.ts";
import { specifierOf } from "../../engine/imports.ts";
import { report } from "../../engine/report.ts";
import type { Rule } from "../../engine/rule.ts";

const others = new Set(["@std/assert", "assert", "chai"]);

/** Report a second assertion library in a test. Two of them compare the same values
 * in two ways. */
export const stdExpect: Rule = {
  meta: { type: "suggestion" },
  create(context) {
    if (!isTest(context.filename)) return {};
    return {
      ImportDeclaration({ source }) {
        if (!others.has(specifierOf(source.value).name)) return;
        report(context, {
          at: source,
          message: "Use expect from @std/expect.",
        });
      },
    };
  },
};
