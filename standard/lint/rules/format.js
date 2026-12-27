/** Rules for the shape of code that a formatter leaves to the author.
 * @module
 * A formatter keeps a line break that somebody typed. These rules take back the
 * breaks that add height and no information. They read the width of the project's
 * formatter, so both agree about the result.
 */
import { dirname } from "node:path";
import { width } from "./owners.js";

/** @typedef {Deno.lint.RuleContext} Context */

/** Whether a node spans more than one line.
 * @param {string} text */
const tall = (text) => text.includes("\n");

/** Values that a reader takes in without stopping.
 * @param {Deno.lint.Node | null} node
 * @returns {boolean} */
function simple(node) {
  switch (node?.type) {
    case "Identifier":
    case "Literal":
    case "ThisExpression":
      return true;
    case "MemberExpression":
      return !node.computed && simple(node.object);
    case "UnaryExpression":
      return simple(node.argument);
    case "SpreadElement":
      return simple(node.argument);
    case "Property":
      return !node.computed && !node.method && simple(node.value);
    default:
      return false;
  }
}

/** Whether the flat text fits after the code that is before it on its line.
 * @param {Context} context
 * @param {[number, number]} range
 * @param {string} flat */
function fits(context, [start, end], flat) {
  const { text } = context.sourceCode;
  const before = text.slice(text.lastIndexOf("\n", start - 1) + 1, start)
    .replaceAll("\t", "    ");
  const after = /^[^\n]*/.exec(text.slice(end))?.[0] ?? "";
  // A tab counts as four. Longer than 100 is hard to read, whatever the formatter allows.
  return before.length + flat.length + after.trimEnd().length <=
    Math.min(width(dirname(context.filename)), 100);
}

/** Put a short call, object, array, import or signature on one line. A list stays
 * tall when it has a comment, a nested group, or more values than a reader takes in
 * at once: five in a call, three in an array, two in an object of its own.
 * @type {Deno.lint.Rule} */
export const compact = {
  create(context) {
    /** @param {Deno.lint.Node} node
     * @param {readonly Deno.lint.Node[]} parts
     * @param {[string, string]} brackets */
    function flatten(node, parts, [open, close]) {
      const text = context.sourceCode.getText(node);
      if (!tall(text) || /\/\/|\/\*/.test(text)) return;
      // Deno ends the range of `...rows` after its dots.
      const items = parts.map((part) =>
        part.type === "SpreadElement"
          ? `...${context.sourceCode.getText(part.argument)}`
          : context.sourceCode.getText(part)
      );
      if (items.some(tall)) return;
      const flat = `${open}${items.join(", ")}${close}`;
      if (!fits(context, node.range, flat)) return;
      context.report({
        node,
        message: "Write this on one line. It is short enough to read at once.",
        fix: (fixer) => fixer.replaceText(node, flat),
      });
    }
    /** @param {Deno.lint.ImportDeclaration | Deno.lint.ExportNamedDeclaration} node */
    function specifiers(node) {
      const text = context.sourceCode.getText(node);
      if (!tall(text) || !node.source || /\/\/|\/\*/.test(text)) return;
      const flat = text.replace(/\s*\n\s*/g, " ").replace(/,\s*\}/, " }");
      if (!fits(context, node.range, flat)) return;
      context.report({
        node,
        message: "Write this import on one line. It fits.",
        fix: (fixer) => fixer.replaceText(node, flat),
      });
    }
    /** @param {Deno.lint.CallExpression | Deno.lint.NewExpression} node */
    function call(node) {
      const last = node.arguments.at(-1);
      if (last?.type !== "ObjectExpression") return;
      const { properties } = last;
      if (
        properties.length > 0 && properties.length <= 5 &&
        properties.every(simple)
      ) flatten(last, properties, ["{ ", " }"]);
    }
    return {
      ImportDeclaration(node) {
        if (node.specifiers.some(({ type }) => type === "ImportSpecifier")) {
          specifiers(node);
        }
      },
      ExportNamedDeclaration: specifiers,
      CallExpression: call,
      NewExpression: call,
      ObjectExpression(node) {
        const count = node.properties.length;
        // A call decides about its own last argument.
        if (
          count === 0 || count > 2 || !node.properties.every(simple) ||
          ((node.parent?.type === "CallExpression" ||
            node.parent?.type === "NewExpression") &&
            node.parent.arguments.at(-1) === node)
        ) return;
        flatten(node, node.properties, ["{ ", " }"]);
      },
      ArrayExpression(node) {
        const items = node.elements.filter((item) => item !== null);
        if (
          items.length === 0 || items.length > 3 ||
          items.length !== node.elements.length || !items.every(simple)
        ) return;
        flatten(node, items, ["[", "]"]);
      },
    };
  },
};

/** Exits that say everything in one line. */
const exits = new Set([
  "ReturnStatement",
  "ThrowStatement",
  "ContinueStatement",
  "BreakStatement",
]);

/** Write `if (signal.aborted) return;` without braces. A branch that does more than
 * leave keeps them.
 * @type {Deno.lint.Rule} */
export const guard = {
  create(context) {
    return {
      IfStatement(node) {
        const { consequent } = node;
        if (
          node.alternate || node.parent?.type === "IfStatement" ||
          consequent.type !== "BlockStatement" || consequent.body.length !== 1
        ) return;
        const [only] = consequent.body;
        if (!only || !exits.has(only.type)) return;
        const text = context.sourceCode.getText(consequent);
        const exit = context.sourceCode.getText(only);
        if (tall(exit) || /\/\/|\/\*/.test(text)) return;
        // A condition of several lines needs the brace to show where it ends.
        const head = context.sourceCode.text.slice(
          node.range[0],
          consequent.range[0],
        );
        if (tall(head)) return;
        if (!fits(context, [consequent.range[0], consequent.range[1]], exit)) {
          return;
        }
        context.report({
          node: consequent,
          message: "Write this guard on one line, without braces.",
          fix: (fixer) => fixer.replaceText(consequent, exit),
        });
      },
    };
  },
};

/** Names a value directly: `event`, `event.owner`, `rows[0]`, `"open"`.
 * @param {Deno.lint.Node | null | undefined} node
 * @returns {boolean} */
function operand(node) {
  switch (node?.type) {
    case "Identifier":
    case "Literal":
    case "ThisExpression":
      return true;
    case "TemplateLiteral":
      return node.expressions.every(operand);
    case "ChainExpression":
    case "TSNonNullExpression":
    case "TSAsExpression":
      return operand(node.expression);
    case "UnaryExpression":
      return operand(node.argument);
    case "MemberExpression":
      return operand(node.object) &&
        (!node.computed || operand(node.property));
    // `index % 2`. A comparison inside a comparison is a second question.
    case "BinaryExpression":
      return /^[-+*/%]$/.test(node.operator) && operand(node.left) &&
        operand(node.right);
    // `isOpen(event)` says what it asks. A function inside the call does not.
    case "CallExpression":
      return operand(node.callee) && node.arguments.every(operand);
    default:
      return false;
  }
}

/** Whether a condition asks one thing.
 * @param {Deno.lint.Node} test */
const plain = (test) =>
  operand(test) ||
  test.type === "BinaryExpression" && operand(test.left) &&
    operand(test.right);

/** Report a ternary that a reader must work out. The condition asks one thing, so
 * its answer is clear at once, and no answer is another ternary. Give a longer
 * condition a name, or write `if` or `switch`.
 * @type {Deno.lint.Rule} */
export const plainTernary = {
  create(context) {
    return {
      ConditionalExpression(node) {
        const { test, consequent, alternate } = node;
        const nested = [test, consequent, alternate].find(({ type }) =>
          type === "ConditionalExpression"
        );
        if (nested) {
          context.report({
            node: nested,
            message:
              "One ternary inside another is hard to follow. Write `if` or `switch`.",
          });
        } else if (!plain(test)) {
          context.report({
            node: test,
            message:
              "Ask one thing before the `?`. Give this condition a name, or write `if`.",
          });
        }
      },
    };
  },
};

/** Remove `public`, which is the default, and report `private`, which stops nobody
 * when the program runs. `#name` does.
 * @type {Deno.lint.Rule} */
export const memberAccess = {
  create(context) {
    /** @param {Deno.lint.MethodDefinition | Deno.lint.PropertyDefinition} node */
    function check(node) {
      if (node.accessibility === "public") {
        const text = context.sourceCode.getText(node);
        const start = node.range[0] + text.search(/\bpublic\b/);
        context.report({
          node,
          message: "Leave out public. It is the default.",
          fix: (fixer) =>
            fixer.removeRange([
              start,
              start + (/^public\s*/.exec(text.slice(text.search(/\bpublic\b/)))
                ?.[0].length ?? 6),
            ]),
        });
      } else if (
        node.accessibility === "private" && "key" in node &&
        context.sourceCode.getText(node.key) !== "constructor"
      ) {
        context.report({
          node: node.key,
          message:
            "Use #name. The keyword private is gone when the program runs.",
        });
      }
    }
    return {
      MethodDefinition: check,
      PropertyDefinition: check,
      // A parameter such as `constructor(public name)` has the same field.
      TSParameterProperty: (node) =>
        check(
          /** @type {Deno.lint.PropertyDefinition} */ (
            /** @type {unknown} */ (node)
          ),
        ),
    };
  },
};
