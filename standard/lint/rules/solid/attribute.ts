import { report } from "../../engine/report.ts";
import type { Rule } from "../../engine/rule.ts";
import { frameworkOf } from "../../project/framework.ts";

/** Names of React, and the name of HTML that Solid uses. */
const names = new Map([["className", "class"], ["htmlFor", "for"]]);

/** Write the names of HTML in Solid: `class` and `for`, and no `key`. Solid puts
 * `className` on the element as it is, so the style is not there.
 *
 * From `no-react-specific-props` of eslint-plugin-solid. */
export const solidAttribute: Rule = {
  meta: { type: "problem", fixable: "code" },
  create(context) {
    if (frameworkOf(context) !== "solid") return {};
    return {
      JSXOpeningElement({ name, attributes }) {
        if (name.type !== "JSXIdentifier") return;
        const [first = ""] = name.name;
        // A component names its own props.
        if (first < "a" || first > "z") return;
        const given = new Set(
          attributes.flatMap((item) => {
            if (item.type !== "JSXAttribute") return [];
            return item.name.type === "JSXIdentifier" ? [item.name.name] : [];
          }),
        );
        for (const item of attributes) {
          if (item.type !== "JSXAttribute") continue;
          if (item.name.type !== "JSXIdentifier") continue;
          const own = item.name.name;
          const right = names.get(own);
          if (right) {
            report(context, {
              at: item.name,
              message: `Solid uses the name of HTML: \`${right}\`.`,
              edits: given.has(right)
                ? undefined
                : [{ range: item.name.range, text: right }],
            });
          }
          if (own !== "key") continue;
          const before = context.sourceCode.text[item.range[0] - 1] === " ";
          report(context, {
            at: item,
            message: "Solid has no `key`. <For> knows each row by itself.",
            edits: [{
              range: [item.range[0] - (before ? 1 : 0), item.range[1]],
              text: "",
            }],
          });
        }
      },
    };
  },
};
