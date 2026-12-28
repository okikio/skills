import { specifierOf } from "../../engine/imports.ts";
import { report } from "../../engine/report.ts";
import type { Node, Rule } from "../../engine/rule.ts";
import { lastName, pathOf } from "../../engine/tree.ts";

/** Checks that compare the fields of two values. */
const equals = new Set([
  "toContainEqual",
  "toEqual",
  "toMatchObject",
  "toStrictEqual",
]);
/** Classes whose values have no field that a program can list. */
const classes = new Set(["Blob", "File", "Request", "Response"]);

/** Whether a path makes a value of `Temporal`: `from`, `instant`, `plainDateISO`. */
function isTemporal(path: string | undefined): boolean {
  if (!path?.startsWith("Temporal.")) return false;
  const name = lastName(path) ?? "";
  return name === "from" || name === "instant" || name.endsWith("ISO");
}

/** Whether a value has a part that looks like an empty object. `String(date)` reads
 * the date, so what a call takes does not count. */
function isBlind(node: Node | null): boolean {
  switch (node?.type) {
    case "ArrayExpression":
      return node.elements.some(isBlind);
    case "ObjectExpression":
      return node.properties.some(isBlind);
    case "Property":
      return isBlind(node.value);
    case "CallExpression":
      return isTemporal(pathOf(node.callee));
    case "NewExpression":
      return classes.has(pathOf(node.callee) ?? "");
    // `new Uint8Array(bytes).buffer`
    case "MemberExpression":
      return node.property.type === "Identifier" &&
        node.property.name === "buffer" &&
        node.object.type === "NewExpression" &&
        pathOf(node.object.callee) === "Uint8Array";
    default:
      return false;
  }
}

/** Report `expect(date).toEqual(Temporal.PlainDate.from("2026-01-01"))`. It passes
 * for every date, because the values have no field that a program can list. */
export const blindEqual: Rule = {
  meta: { type: "problem" },
  create(context) {
    let isStd = false;
    /** The file can teach `expect` how to compare them. */
    let isTaught = false;
    const found: Node[] = [];
    return {
      ImportDeclaration({ source }) {
        if (specifierOf(source.value).name === "@std/expect") isStd = true;
      },
      CallExpression({ callee, arguments: values }) {
        if (!isStd || callee.type !== "MemberExpression") return;
        if (callee.property.type !== "Identifier") return;
        const { name } = callee.property;
        if (name === "addEqualityTesters") isTaught = true;
        if (equals.has(name) && values.some(isBlind)) {
          found.push(callee.property);
        }
      },
      "Program:exit"() {
        if (isTaught) return;
        for (const at of found) {
          report(context, {
            at,
            message:
              "This passes for different values. Compare their text, such as String(date), or their fields.",
          });
        }
      },
    };
  },
};
