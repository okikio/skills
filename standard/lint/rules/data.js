/** Rules for the code that talks to a database.
 * @module
 */
import { outer, support } from "./report.js";

/** Tags that send their text to a database. */
const tags = /^(?:sql|tx|transaction|client|\$client)$/;
/** A comment that gives the reason. */
const reason = /only raw sql/i;
/** A file that declares tables. A constraint, a default and an index take SQL there. */
const tables =
  /\b(?:pgTable|pgSchema|mysqlTable|sqliteTable|clickhouseTable|\w*[sS]chema\.table)\(/;

/** Get the comment that stands directly above a position.
 * @param {string} text
 * @param {number} start */
function above(text, start) {
  const before = text.slice(Math.max(0, start - 4000), start).trimEnd();
  if (before.endsWith("*/")) return before.slice(before.lastIndexOf("/*"));
  return before.match(/(?:^|\n)((?:[ \t]*\/\/[^\n]*(?:\n|$))+)$/)?.[1] ?? "";
}

/** Report SQL text without a reason. A query builder knows the tables and the
 * columns, so a renamed one is an error at once; text fails on the day that it
 * runs. When the builder cannot say it, write why above: `Only raw SQL can do
 * this: Drizzle has no full-text search.` The comment can stand above the text, its
 * statement or its function.
 * @type {Deno.lint.Rule} */
export const rawSql = {
  create(context) {
    const { text } = context.sourceCode;
    if (support(context.filename) || tables.test(text)) return {};
    /** @param {Deno.lint.Node} node */
    const isSql = (node) => {
      if (node.type !== "TaggedTemplateExpression") return false;
      const { tag } = node;
      const name = tag.type === "MemberExpression" ? tag.property : tag;
      return name.type === "Identifier" && tags.test(name.name);
    };
    /** @param {Deno.lint.Node} node */
    function check(node) {
      /** @type {Deno.lint.Node | undefined} */
      let up = node;
      while (up) {
        // The outer text answers for the pieces inside it.
        if (up !== node && isSql(up)) return;
        if (reason.test(above(text, up.range[0]))) return;
        up = outer(up);
      }
      context.report({
        node,
        message:
          "Write this with the query builder. If it cannot, give the reason above: `Only raw SQL can do this: …`.",
      });
    }
    return {
      TaggedTemplateExpression(node) {
        if (isSql(node)) check(node);
      },
      CallExpression(node) {
        const { callee } = node;
        if (
          callee.type === "MemberExpression" &&
          callee.property.type === "Identifier" &&
          callee.property.name === "raw" &&
          callee.object.type === "Identifier" && callee.object.name === "sql"
        ) check(node);
      },
    };
  },
};
