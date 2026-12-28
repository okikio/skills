import { hasReason } from "../../engine/comments.ts";
import { isSupport } from "../../engine/files.ts";
import { report } from "../../engine/report.ts";
import type { ESTree, Rule } from "../../engine/rule.ts";
import { lastName, outer, pathOf, propertyOf } from "../../engine/tree.ts";

/** What a project calls its database, or the transaction of it. */
const databases = new Set(["database", "db", "transaction", "trx", "tx"]);
const writes = new Set(["delete", "update"]);

/** Return the names that follow a call: `set` and `where` for
 * `database.update(Event).set(…).where(…)`. */
function* stepsAfter(node: ESTree.CallExpression): Generator<string> {
  let call: ESTree.CallExpression = node;
  for (;;) {
    const member = outer(call);
    if (member?.type !== "MemberExpression" || member.object !== call) return;
    yield propertyOf(member) ?? "";
    const next = outer(member);
    if (next?.type !== "CallExpression") return;
    call = next;
  }
}

/** Report `database.delete(Event)` and `database.update(Event).set(…)` without
 * `where`. One forgotten line then changes every row of the table. When that is the
 * plan, say it above: `Every row: a new key signs each session again.` */
export const everyRow: Rule = {
  meta: { type: "problem" },
  create(context) {
    if (isSupport(context.filename)) return {};
    return {
      CallExpression(node) {
        const { callee } = node;
        if (callee.type !== "MemberExpression") return;
        const write = propertyOf(callee) ?? "";
        if (!writes.has(write) || node.arguments.length !== 1) return;
        if (!databases.has(lastName(pathOf(callee.object)) ?? "")) return;
        const steps = [...stepsAfter(node)];
        if (steps.includes("where")) return;
        if (hasReason(context, node, "every row:")) return;
        report(context, {
          at: callee,
          message:
            `This ${write} has no where, so it changes every row. Add one, or give the reason above: \`Every row: …\`.`,
        });
      },
    };
  },
};
