import { bare } from "../../engine/calls.ts";
import { isFunction } from "../../engine/components.ts";
import { report } from "../../engine/report.ts";
import type { Rule } from "../../engine/rule.ts";
import { variableOf } from "../../engine/scopes.ts";
import { outer, pathOf, propertyOf } from "../../engine/tree.ts";
import { below } from "../../engine/walk.ts";

/** Report the database itself inside its own transaction:
 * `database.transaction(async (transaction) => { await database.insert(…) })`. That write
 * is outside. It stays when the transaction fails, and it can wait forever for a row that
 * the transaction has locked.
 *
 * From `noDrizzleDbObjectInsideTransaction` of Biome, which needs the name of the database
 * in its options. This one finds it: it is what `transaction` was called on. */
export const outerDatabase: Rule = {
  meta: { type: "problem" },
  create: (context) => ({
    CallExpression(node) {
      const callee = bare(node.callee);
      if (callee.type !== "MemberExpression") return;
      if (propertyOf(callee) !== "transaction") return;
      const [first] = node.arguments;
      const run = first && bare(first);
      // Without a parameter, there is no other database to use.
      if (!isFunction(run) || !run.body || run.params.length === 0) return;
      const path = pathOf(callee.object);
      const root = [...below(callee.object)].find((part) =>
        part.type === "Identifier" || part.type === "ThisExpression"
      );
      if (!path || !root) return;
      const own = variableOf(context, root);
      for (const part of below(run.body)) {
        if (part.type !== "Identifier" && part.type !== "MemberExpression") {
          continue;
        }
        if (pathOf(part) !== path) continue;
        const start = [...below(part)].find((item) => item.type === root.type);
        // A name inside can hide the one outside.
        if (!start || variableOf(context, start) !== own) continue;
        const around = outer(part);
        const isUsed = around?.type === "MemberExpression"
          ? around.object === part
          : around?.type === "CallExpression";
        if (!isUsed) continue;
        report(context, {
          at: part,
          message:
            `\`${path}\` works outside this transaction. Use the one that the function receives.`,
        });
      }
    },
  }),
};
