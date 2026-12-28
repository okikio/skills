import { componentAround, functionAround } from "../../engine/components.ts";
import { isSupport } from "../../engine/files.ts";
import { report } from "../../engine/report.ts";
import type { Context, Node, Rule } from "../../engine/rule.ts";
import { variableOf } from "../../engine/scopes.ts";
import { type AnyFunction, outer } from "../../engine/tree.ts";
import { below } from "../../engine/walk.ts";
import { schemaOf, usesZod } from "../../engine/zod.ts";

/** Schemas that cost time to make. `z.string()` in a function is nothing. */
const large = new Set([
  "discriminatedUnion",
  "intersection",
  "looseObject",
  "object",
  "strictObject",
  "union",
]);

/** Whether a schema uses something that its function knows. It then cannot leave. */
function usesInput(context: Context, node: Node, run: AnyFunction): boolean {
  for (const part of below(node)) {
    const variable = variableOf(context, part);
    if (!variable) {
      if (part.type === "ThisExpression") return true;
      continue;
    }
    for (let at: Node | undefined = variable.scope; at; at = outer(at)) {
      // A name that the schema declares itself moves with it.
      if (at === node) break;
      if (at === run) return true;
    }
  }
  return false;
}

/** Make a schema once, at the top of the file. In a function, Zod builds it again for each
 * request, and a compiled schema compiles again.
 *
 * From `no-function-scoped-schema` of eslint-plugin-zod. This one is silent when the
 * schema needs a value of the function. */
export const schemaPlace: Rule = {
  meta: { type: "suggestion" },
  create(context) {
    if (!usesZod(context) || isSupport(context.filename)) return {};
    return {
      CallExpression(node) {
        const run = functionAround(node);
        if (!run) return;
        const schema = schemaOf(context, node);
        if (schema?.first !== node || !large.has(schema.factory)) return;
        const around = outer(node);
        // Only the outermost schema counts, and `z.lazy(() => …)` needs its function.
        for (let at = around; at && at !== run; at = outer(at)) {
          if (at.type === "CallExpression" && schemaOf(context, at)) {
            if (schemaOf(context, at)?.first !== node) return;
          }
        }
        const owner = outer(run);
        if (owner?.type === "CallExpression" && schemaOf(context, owner)) {
          return;
        }
        if (owner?.type === "Property" && owner.kind === "get") return;
        // The outermost function decides what the schema can see.
        let outermost = run;
        for (let at = functionAround(run); at; at = functionAround(at)) {
          outermost = at;
        }
        if (usesInput(context, node, outermost)) return;
        const isPage = !!componentAround(node);
        report(context, {
          at: node.callee,
          message: isPage
            ? "Each render builds this schema again. Move it to the top of the file."
            : "Each call builds this schema again. Move it to the top of the file.",
        });
      },
    };
  },
};
