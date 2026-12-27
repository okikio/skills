/** Rules for comments: each export has one, and it says more than the name.
 * @module
 */
import { at, generated, outer } from "./report.js";

/** @typedef {Deno.lint.RuleContext} Context */

/** Return the attached TSDoc text of a declaration. A blank line separates a
 * note about the file from the declaration under it.
 * @param {Context} context
 * @param {Deno.lint.Node} node
 * @returns {string | undefined} */
function attached(context, node) {
  const comment = context.sourceCode.getCommentsBefore(node).at(-1);
  if (comment?.type !== "Block" || !comment.value.startsWith("*")) return;
  const gap = context.sourceCode.text.slice(comment.range[1], node.range[0]);
  if (/\r?\n[ \t]*\r?\n/.test(gap)) return;
  return comment.value.replace(/^\s*\*+\s?/gm, "").trim();
}

/** List the names that a pattern such as `{ a, b: [c] }` declares.
 * @param {Deno.lint.Node | null} node
 * @returns {string[]} */
function declared(node) {
  switch (node?.type) {
    case "Identifier":
      return [node.name];
    case "AssignmentPattern":
      return declared(node.left);
    case "RestElement":
      return declared(node.argument);
    case "ArrayPattern":
      return node.elements.flatMap(declared);
    case "ObjectPattern":
      return node.properties.flatMap((item) =>
        declared(item.type === "Property" ? item.value : item)
      );
    default:
      return [];
  }
}

/** List the names that a statement at the top of a module declares.
 * @param {Deno.lint.Node} node */
function named(node) {
  if (node.type === "VariableDeclaration") {
    return node.declarations.flatMap(({ id }) => declared(id));
  }
  if (!("id" in node)) return [];
  return declared(/** @type {Deno.lint.Node | null} */ (node.id));
}

/** Require a TSDoc comment on each public declaration. A later export list can
 * make an earlier declaration public, a destructured variable included.
 * @type {Deno.lint.Rule} */
export const exportDocs = {
  create(context) {
    if (
      /\.d\.[cm]?ts$/.test(context.filename) || generated.test(context.filename)
    ) return {};
    /** @param {Deno.lint.Node} node */
    function check(node) {
      const prose = attached(context, node);
      if (prose && !prose.startsWith("@")) return;
      context.report({
        node,
        message:
          "Explain this export’s public contract in an attached TSDoc comment.",
      });
    }
    return {
      Program({ body }) {
        const later = new Set(body.flatMap((node) => {
          if (node.type === "ExportNamedDeclaration" && !node.source) {
            return node.specifiers.flatMap(({ local }) => declared(local));
          }
          if (
            node.type !== "ExportDefaultDeclaration" ||
            node.declaration.type !== "Identifier"
          ) return [];
          return [node.declaration.name];
        }));
        for (const node of body) {
          if (node.type === "ExportNamedDeclaration") {
            if (node.declaration) check(node);
          } else if (node.type === "ExportDefaultDeclaration") {
            if (node.declaration.type !== "Identifier") check(node);
          } else {
            if (named(node).some((name) => later.has(name))) check(node);
          }
        }
      },
    };
  },
};

/** Words that add nothing to a name. */
const filler = new Set(
  ("a an and are as by class component constant creates create defines define for from function get gets given " +
    "handle handles helper holds in instance interface into is it its method new object of on or public return returns " +
    "represents set sets that the this to type used utility value with").split(
      " ",
    ),
);

/** Split a name or a sentence into its words, without a plural `s`.
 * @param {string} text */
const words = (text) =>
  (text.replace(/([a-z0-9])([A-Z])/g, "$1 $2").toLowerCase().match(
    /[a-z0-9]+/g,
  ) ?? []).map((word) => word.replace(/(?<=\w{3})s$/, ""));

/** Report "Gets the root" above `getRoot`. It repeats the name, so it hides that
 * the contract is not explained.
 * @type {Deno.lint.Rule} */
export const usefulDocs = {
  create(context) {
    /** @param {Deno.lint.Node} node
     * @param {string[]} names */
    function check(node, names) {
      const around = outer(node);
      const whole = around?.type.startsWith("Export") ? around : node;
      const prose = attached(context, whole);
      if (!prose || /[@{`]/.test(prose)) return;
      const known = new Set(names.flatMap(words));
      if (
        words(prose).every((word) =>
          known.has(word) || filler.has(word) || filler.has(`${word}s`)
        )
      ) {
        context.report({
          node: whole,
          message:
            "This comment repeats the name. Say what the reader cannot see: the reason, the unit, the owner, the limit or the failure.",
        });
      }
    }
    /** @param {Deno.lint.Node & { id?: Deno.lint.Node | null }} node */
    const named = (node) => check(node, declared(node.id ?? null));
    /** @param {Deno.lint.Node & { key: Deno.lint.Node }} node */
    const keyed = (node) => check(node, [context.sourceCode.getText(node.key)]);
    return {
      FunctionDeclaration: named,
      ClassDeclaration: named,
      TSInterfaceDeclaration: named,
      TSTypeAliasDeclaration: named,
      VariableDeclaration: (node) =>
        check(node, node.declarations.flatMap(({ id }) => declared(id))),
      MethodDefinition: keyed,
      PropertyDefinition: keyed,
      TSPropertySignature: keyed,
      TSMethodSignature: keyed,
    };
  },
};

/** Long or fashionable words, and the plain word for each one. */
const plain = new Map([
  ["utilize", "use"],
  ["utilizes", "uses"],
  ["utilized", "used"],
  ["utilizing", "using"],
  ["leverage", "use"],
  ["leverages", "uses"],
  ["leveraged", "used"],
  ["leveraging", "using"],
  ["in order to", "to"],
  ["prior to", "before"],
  ["subsequent to", "after"],
  ["due to the fact that", "because"],
  ["at this point in time", "now"],
  ["functionality", "feature"],
  ["facilitates", "helps"],
  ["seamlessly", ""],
]);
const pattern = new RegExp(`\\b(?:${[...plain.keys()].join("|")})\\b`, "gi");

/** Replace long words in comments, and report an em dash. The plain word keeps
 * the first letter, so a sentence still starts with a capital.
 * @type {Deno.lint.Rule} */
export const plainComments = {
  create(context) {
    return {
      Program() {
        for (const comment of context.sourceCode.getAllComments()) {
          for (const match of comment.value.matchAll(pattern)) {
            const [found] = match;
            const word = plain.get(found.toLowerCase());
            const start = comment.range[0] + 2 + match.index;
            const capital = found[0] !== found[0]?.toLowerCase();
            context.report({
              ...at(context, start, start + found.length),
              message: word
                ? `Write "${word}", not "${found.toLowerCase()}".`
                : `Leave out "${found.toLowerCase()}".`,
              fix: word
                ? (fixer) =>
                  fixer.replaceTextRange(
                    [start, start + found.length],
                    capital ? word[0]?.toUpperCase() + word.slice(1) : word,
                  )
                : undefined,
            });
          }
          const dash = comment.value.indexOf("\u2014");
          if (dash >= 0) {
            const start = comment.range[0] + 2 + dash;
            context.report({
              ...at(context, start, start + 1),
              message:
                "Use a full stop, a colon or a comma. An em dash joins two sentences that are easier to read apart.",
            });
          }
        }
      },
    };
  },
};
