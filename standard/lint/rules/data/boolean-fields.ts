import { bare } from "../../engine/calls.ts";
import { isSupport } from "../../engine/files.ts";
import { report } from "../../engine/report.ts";
import type { Rule } from "../../engine/rule.ts";
import { keyOf } from "../../engine/tree.ts";
import { schemaOf, usesZod } from "../../engine/zod.ts";

/** Two can be a pair, such as `read` and `seen`. A third one starts to look like a list. */
const least = 3;
const objects = new Set(["looseObject", "object", "strictObject"]);

/** Report a schema that is mostly yes/no fields:
 * `z.object({ money: z.boolean(), events: z.boolean(), groups: z.boolean() })`. When each field
 * is one of a kind, the product will want another one, and that changes the contract and
 * every client. Rows with a key can grow without that.
 *
 * The code cannot prove what the fields mean. A record with a few facts among many other
 * fields is therefore left alone, and the message says when to leave the rest. */
export const booleanFields: Rule = {
  meta: { type: "suggestion" },
  create(context) {
    if (!usesZod(context) || isSupport(context.filename)) return {};
    return {
      CallExpression(node) {
        const [first] = node.arguments;
        const shape = first && bare(first);
        if (shape?.type !== "ObjectExpression") return;
        const schema = schemaOf(context, node);
        if (schema?.first !== node || !objects.has(schema.factory)) return;
        const switches = shape.properties.flatMap((item) => {
          if (item.type !== "Property") return [];
          const name = keyOf(item);
          const isSwitch = name &&
            schemaOf(context, item.value)?.factory === "boolean";
          return isSwitch ? [name] : [];
        });
        const others = shape.properties.length - switches.length;
        if (switches.length < least || switches.length < others) return;
        report(context, {
          at: node.callee,
          message: `This schema has ${switches.length} yes/no fields: ${
            switches.join(", ")
          }. If the product can add another one, use rows with a key: "Do not freeze a list that the product will extend" in build-apis/references/contracts.md. Leave it when each is a fact of its own.`,
        });
      },
    };
  },
};
