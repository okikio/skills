import { report } from "../../engine/report.ts";
import type { Rule } from "../../engine/rule.ts";
import { stringOf } from "../../engine/tree.ts";

const focus = new Set(["focus", "focus-visible", "focus-within"]);
const touch = new Set([
  "touch",
  "pointer-coarse",
  "any-pointer-coarse",
  "not-hover",
]);
const displays = new Set([
  "block",
  "inline",
  "inline-block",
  "flex",
  "inline-flex",
  "grid",
]);

/** Match a reveal to its hiding utility. Changing opacity cannot undo display:none. */
function reveals(hidden: string, utility: string): boolean {
  if (hidden === "hidden") return displays.has(utility);
  if (hidden === "invisible") return utility === "visible";
  return /^opacity-[1-9][0-9]*$/.test(utility);
}

/** Check only single variants with a known effect. The rendered page still
 * needs a keyboard and touch test, including the target of group focus. */
function missingAccess(classes: string[], hidden: string): boolean {
  let onHover = false;
  let onFocus = false;
  let onTouch = false;
  for (const token of classes) {
    const [variant, utility, more] = token.split(":");
    if (
      !variant || !utility || more !== undefined || !reveals(hidden, utility)
    ) continue;
    const [name] = variant.split("/");
    if (!name) continue;
    const event = name.replace(/^(?:group|peer|in)-/, "");
    if (event === "hover") onHover = true;
    if (focus.has(event)) onFocus = true;
    if (touch.has(event)) onTouch = true;
  }
  return onHover && !(onFocus && onTouch);
}

/** Flag JSX controls hidden until hover when the same class list has no
 * equivalent for focus or a coarse pointer. Leave dynamic classes to review. */
export const hoverOnly: Rule = {
  meta: { type: "problem" },
  create(context) {
    return {
      JSXAttribute(node) {
        if (
          node.name.type !== "JSXIdentifier" ||
          (node.name.name !== "className" && node.name.name !== "class")
        ) return;
        const value = node.value?.type === "JSXExpressionContainer"
          ? node.value.expression
          : node.value;
        // Deno omits TemplateElement.value. Read only the literal parts and
        // keep a marker inside words that an expression finishes at runtime.
        const text = value?.type === "TemplateLiteral"
          ? value.quasis.map((item) =>
            context.sourceCode.getText(item).replace(/^(`|})|(?:`|\${)$/g, "")
          ).join("_")
          : stringOf(value);
        if (!text) return;
        const classes = text.split(/\s+/);
        for (const hidden of ["opacity-0", "invisible", "hidden"]) {
          if (!classes.includes(hidden) || !missingAccess(classes, hidden)) {
            continue;
          }
          return report(context, {
            at: node,
            message:
              "Show this control for keyboard and touch users too. Check focus-within on the parent and pointer-coarse styles.",
          });
        }
      },
    };
  },
};
