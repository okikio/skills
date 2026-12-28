import { report } from "../../engine/report.ts";
import type { ESTree, Node, Rule } from "../../engine/rule.ts";
import { fits, isTall } from "./fits.ts";

/** How many values a reader takes in at once. */
const most = { call: 5, array: 3, object: 2 };

/** Whether a reader takes in a value without stopping. */
function isSimple(node: Node | null): boolean {
  switch (node?.type) {
    case "Identifier":
    case "Literal":
    case "ThisExpression":
      return true;
    case "MemberExpression":
      return !node.computed && isSimple(node.object);
    case "UnaryExpression":
    case "SpreadElement":
      return isSimple(node.argument);
    case "Property":
      return !node.computed && !node.method && isSimple(node.value);
    default:
      return false;
  }
}

/** Whether an object is the last argument of a call. The call decides about it. */
function isLastArgument(node: ESTree.ObjectExpression): boolean {
  const { parent } = node;
  return (parent.type === "CallExpression" ||
    parent.type === "NewExpression") &&
    parent.arguments.at(-1) === node;
}

/** Put a short call, object, array, import or signature on one line. A list stays
 * tall when it has a comment, a nested group, or more values than a reader takes in
 * at once: five in a call, three in an array, two in an object of its own. */
export const compact: Rule = {
  meta: { type: "layout", fixable: "code" },
  create(context) {
    const { sourceCode } = context;

    // Deno ends the range of `...rows` after its dots.
    const textOf = (node: Node): string =>
      node.type === "SpreadElement"
        ? `...${sourceCode.getText(node.argument)}`
        : sourceCode.getText(node);

    /** Whether a break is worth a look. A comment needs its own line. */
    const isOpen = (node: Node): boolean =>
      isTall(sourceCode.getText(node)) &&
      sourceCode.getCommentsInside(node).length === 0;

    function offer(node: Node, flat: string, message: string) {
      if (isTall(flat) || !fits(context, node, flat)) return;
      report(context, {
        at: node,
        message,
        edits: [{ range: node.range, text: flat }],
      });
    }
    function group(
      node: Node,
      parts: readonly Node[],
      [open, close]: readonly [string, string],
    ) {
      if (!isOpen(node)) return;
      offer(
        node,
        `${open}${parts.map(textOf).join(", ")}${close}`,
        "Write this on one line. It is short enough to read at once.",
      );
    }
    const object = (node: ESTree.ObjectExpression) =>
      group(node, node.properties, ["{ ", " }"]);

    function call(node: ESTree.CallExpression | ESTree.NewExpression) {
      const last = node.arguments.at(-1);
      if (last?.type !== "ObjectExpression") return;
      const { properties } = last;
      if (properties.length === 0 || properties.length > most.call) return;
      if (properties.every(isSimple)) object(last);
    }
    function list(
      node: ESTree.ImportDeclaration | ESTree.ExportNamedDeclaration,
      start: string,
      items: readonly Node[],
    ) {
      if (!node.source || !items.length || !isOpen(node)) return;
      if (node.attributes?.length) return;
      const end = sourceCode.getText(node).endsWith(";") ? ";" : "";
      offer(
        node,
        `${start}{ ${items.map(textOf).join(", ")} } from ${
          textOf(node.source)
        }${end}`,
        "Write this import on one line. It fits.",
      );
    }
    return {
      ImportDeclaration(node) {
        const kind = node.importKind === "type" ? "import type " : "import ";
        const main = node.specifiers.find(({ type }) =>
          type === "ImportDefaultSpecifier"
        );
        list(
          node,
          main ? `${kind}${textOf(main)}, ` : kind,
          node.specifiers.filter(({ type }) => type === "ImportSpecifier"),
        );
      },
      ExportNamedDeclaration(node) {
        const kind = node.exportKind === "type" ? "export type " : "export ";
        list(node, kind, node.specifiers);
      },
      CallExpression: call,
      NewExpression: call,
      ObjectExpression(node) {
        const { length } = node.properties;
        if (length === 0 || length > most.object || isLastArgument(node)) {
          return;
        }
        if (node.properties.every(isSimple)) object(node);
      },
      ArrayExpression(node) {
        const items = node.elements.filter((item) => item !== null);
        if (items.length === 0 || items.length > most.array) return;
        // `[, second]` has a hole.
        if (items.length !== node.elements.length) return;
        if (items.every(isSimple)) group(node, items, ["[", "]"]);
      },
    };
  },
};
