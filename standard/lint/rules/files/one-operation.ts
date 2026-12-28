import { nameOf } from "../../engine/files.ts";
import { report } from "../../engine/report.ts";
import type { Rule } from "../../engine/rule.ts";
import { pathOf } from "../../engine/tree.ts";

const definitions = new Set([
  "job.define",
  "endpoint.define",
  "endpoint.get",
  "endpoint.post",
  "endpoint.put",
  "endpoint.patch",
  "endpoint.delete",
]);
const handlers = new Set([
  "job.handle",
  "job.handler",
  "endpoint.handle",
  "endpoint.handler",
]);

/** Report a second operation or a handler in its definition file. Only the
 * definition and handler suffixes opt into this convention. A test can use both. */
export const oneOperation: Rule = {
  meta: { type: "suggestion" },
  create(context) {
    const role = nameOf(context.filename).roles.at(-1);
    if (role !== "definition" && role !== "handler") return {};
    let declared = false;
    return {
      CallExpression(node) {
        const path = pathOf(node.callee);
        if (!path || !(definitions.has(path) || handlers.has(path))) return;
        const expected = handlers.has(path) ? "handler" : "definition";
        if (expected !== role) {
          return report(context, {
            at: node.callee,
            message: `Put ${path} in the matching .${expected} file.`,
          });
        }
        if (declared) {
          return report(context, {
            at: node.callee,
            message:
              `Move the second ${role} to its own file so callers can import either operation.`,
          });
        }
        declared = true;
      },
    };
  },
};
