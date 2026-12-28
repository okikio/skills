import { hasReason } from "../../engine/comments.ts";
import { isSupport } from "../../engine/files.ts";
import { report } from "../../engine/report.ts";
import type { Node, Rule } from "../../engine/rule.ts";
import { lastName, outer, pathOf } from "../../engine/tree.ts";

/** Tags that send their text to a database. */
const tags = new Set(["sql", "tx", "transaction", "client", "$client"]);

/** Calls that declare a table. A constraint, a default and an index take SQL there. */
const tables = new Set([
  "pgTable",
  "pgSchema",
  "mysqlTable",
  "sqliteTable",
  "clickhouseTable",
]);

const isSql = (node: Node): boolean =>
  node.type === "TaggedTemplateExpression" &&
  tags.has(lastName(pathOf(node.tag)) ?? "");

/** Whether a call declares a table: `pgTable(…)`, or `auditSchema.table(…)`. */
function isTable(path: string | undefined): boolean {
  if (!path) return false;
  if (tables.has(path)) return true;
  const [owner = "", method, ...more] = path.split(".");
  return method === "table" && more.length === 0 &&
    owner.toLowerCase().endsWith("schema");
}

/** Whether SQL text is a piece of other SQL text. The outer one answers for it. */
function isPiece(node: Node): boolean {
  let around = outer(node);
  while (around && !isSql(around)) around = outer(around);
  return around !== undefined;
}

/** Report SQL text without a reason. A query builder knows the tables and the
 * columns, so a renamed one is an error at once; text fails on the day that it
 * runs. When the builder cannot say it, write why above: `Only raw SQL can do
 * this: Drizzle has no full-text search.` */
export const rawSql: Rule = {
  meta: { type: "suggestion" },
  create(context) {
    if (isSupport(context.filename)) return {};
    const found: Node[] = [];
    let hasTables = false;
    return {
      TaggedTemplateExpression(node) {
        if (isSql(node)) found.push(node);
      },
      CallExpression(node) {
        const path = pathOf(node.callee);
        if (path === "sql.raw") found.push(node);
        else hasTables ||= isTable(path);
      },
      "Program:exit"() {
        if (hasTables) return;
        for (const node of found) {
          if (isPiece(node) || hasReason(context, node, "only raw sql")) {
            continue;
          }
          report(context, {
            at: node,
            message:
              "Write this with the query builder. If it cannot, give the reason above: `Only raw SQL can do this: …`.",
          });
        }
      },
    };
  },
};
