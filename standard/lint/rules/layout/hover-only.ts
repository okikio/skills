import { report } from "../../engine/report.ts";
import type { Context, ESTree, Node, Rule } from "../../engine/rule.ts";
import { outer, stringOf } from "../../engine/tree.ts";

const focus = new Set(["focus", "focus-visible", "focus-within"]);
const touch = new Set([
  "touch",
  "pointer-coarse",
  "any-pointer-coarse",
  "not-hover",
]);
/** Whose state a class reads: `group-hover:` reads the one of a parent. */
const owners = ["group-", "peer-", "in-"];
const displays = new Set([
  "block",
  "inline",
  "inline-block",
  "flex",
  "inline-flex",
  "grid",
]);

/** Each class that hides an element, and what shows it again. Another opacity cannot
 * undo `display: none`. */
const reveals = new Map<string, (utility: string) => boolean>([
  ["hidden", (utility) => displays.has(utility)],
  ["invisible", (utility) => utility === "visible"],
  [
    "opacity-0",
    (utility) => utility.startsWith("opacity-") && utility !== "opacity-0",
  ],
]);

/** Return the state that a variant reads: `hover` for `group-hover/row`. */
function stateOf(variant: string): string {
  const [name = ""] = variant.split("/");
  const owner = owners.find((item) => name.startsWith(item)) ?? "";
  return name.slice(owner.length);
}

/** Whether only a mouse shows the element. It reads classes with one variant, because
 * their effect is certain. */
function needsMouse(
  classes: readonly string[],
  isShown: (utility: string) => boolean,
): boolean {
  const states = classes.flatMap((item) => {
    const [variant = "", utility, more] = item.split(":");
    if (!utility || more !== undefined || !isShown(utility)) return [];
    return [stateOf(variant)];
  });
  if (!states.includes("hover")) return false;
  return !states.some((state) => focus.has(state)) ||
    !states.some((state) => touch.has(state));
}

/** Return the fixed text of a template. Deno has the text of a part only in the source,
 * with the signs around it. */
function fixedText(context: Context, { quasis }: ESTree.TemplateLiteral) {
  const parts = quasis.map((part) => {
    const text = context.sourceCode.getText(part);
    const isOpen = text.startsWith("`") || text.startsWith("}");
    const own = isOpen ? text.slice(1) : text;
    if (own.endsWith("${")) return own.slice(0, -2);
    return own.endsWith("`") ? own.slice(0, -1) : own;
  });
  // `hidden${suffix}` is another class. The sign keeps the two together.
  return parts.join("_");
}

function classesOf(context: Context, value: Node | null): string[] {
  const own = value?.type === "JSXExpressionContainer"
    ? value.expression
    : value;
  const text = own?.type === "TemplateLiteral"
    ? fixedText(context, own)
    : stringOf(own) ?? "";
  return text.replaceAll("\n", " ").replaceAll("\t", " ").split(" ");
}

/** Whether nobody can use the element: `aria-hidden` marks a decoration. */
function isDecoration(attribute: Node): boolean {
  const element = outer(attribute);
  if (element?.type !== "JSXOpeningElement") return false;
  return element.attributes.some((item) =>
    item.type === "JSXAttribute" && item.name.name === "aria-hidden" &&
    stringOf(item.value) !== "false"
  );
}

/** Show a control to a keyboard and to a finger too. `opacity-0 group-hover:opacity-100`
 * needs a mouse. The rule cannot see whether the element is a control, so it only warns,
 * and it leaves out the classes that a function makes. */
export const hoverOnly: Rule = {
  meta: { type: "suggestion" },
  create: (context) => ({
    JSXAttribute(node) {
      const { name } = node;
      if (name.type !== "JSXIdentifier") return;
      if (name.name !== "className" && name.name !== "class") return;
      const classes = classesOf(context, node.value);
      const isHidden = [...reveals].some(([hidden, isShown]) =>
        classes.includes(hidden) && needsMouse(classes, isShown)
      );
      if (!isHidden || isDecoration(node)) return;
      report(context, {
        at: node,
        message:
          "Only a mouse shows this. Show it on `focus-within` and on `pointer-coarse` too, when a person can use it.",
      });
    },
  }),
};
