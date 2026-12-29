import { bare } from "../../engine/calls.ts";
import { report } from "../../engine/report.ts";
import type { Rule } from "../../engine/rule.ts";
import { propertyOf } from "../../engine/tree.ts";
import { schemaOf, usesZod } from "../../engine/zod.ts";
import { majorOf } from "../../project/framework.ts";

/** Formats that have a factory of their own in Zod 4. */
const formats = new Set([
  "base64",
  "base64url",
  "cidrv4",
  "cidrv6",
  "cuid",
  "cuid2",
  "e164",
  "email",
  "emoji",
  "guid",
  "ipv4",
  "ipv6",
  "jwt",
  "ksuid",
  "nanoid",
  "ulid",
  "url",
  "uuid",
  "xid",
]);
const times = new Set(["date", "datetime", "duration", "time"]);

/** What to write for a method that stands directly after its factory. */
function formOf(factory: string, method: string): string | undefined {
  if (factory === "string") {
    if (formats.has(method)) return method;
    if (times.has(method)) return `iso.${method}`;
  }
  if (factory === "number" && method === "int") return "int";
  if (factory === "object" && method === "strict") return "strictObject";
  if (factory === "object" && method === "passthrough") return "looseObject";
}

/** Write the form of Zod 4: `z.email()` in place of `z.string().email()`, `z.int()`,
 * `z.strictObject({ … })` and `z.enum(Status)` in place of `z.nativeEnum(Status)`. The old
 * forms are deprecated, and the new ones are smaller in a bundle.
 *
 * From `prefer-top-level-string-formats`, `no-number-schema-with-int`,
 * `prefer-strict-object` and `no-native-enum` of eslint-plugin-zod. */
export const zodForm: Rule = {
  meta: { type: "suggestion", fixable: "code", hasSuggestions: true },
  create(context) {
    if (!usesZod(context)) return {};
    return {
      CallExpression(node) {
        const callee = bare(node.callee);
        if (callee.type !== "MemberExpression") return;
        const method = propertyOf(callee) ?? "";
        if (method === "nativeEnum") {
          if (schemaOf(context, node)?.factory !== method) return;
          if ((majorOf(context.filename, "zod") ?? 4) < 4) return;
          return report(context, {
            at: callee.property,
            message: "Zod 4 reads an enum with `z.enum`.",
            edits: [{ range: callee.property.range, text: "enum" }],
          });
        }
        const first = bare(callee.object);
        if (first.type !== "CallExpression") return;
        const schema = schemaOf(context, first);
        if (!schema || schema.first !== first || schema.steps.length) return;
        const form = formOf(schema.factory, method);
        if (!form || (majorOf(context.filename, "zod") ?? 4) < 4) return;
        const factory = bare(first.callee);
        if (factory.type !== "MemberExpression") return;
        // Both calls can have a message, and then a person chooses.
        const values = [first, node].filter((call) => call.arguments.length);
        const text = values[0]
          ? context.sourceCode.text.slice(
            values[0].arguments[0]?.range[0],
            values[0].arguments.at(-1)?.range[1],
          )
          : "";
        const root = context.sourceCode.getText(factory.object);
        // `z.string().email("No address")` says it only for text. `z.email("No address")`
        // says it for a number too.
        const isLast = node.arguments.length > 0;
        const isSafe = values.length < 2 &&
          context.sourceCode.getCommentsInside(node).length === 0;
        report(context, {
          at: callee.property,
          message: `Zod 4 has \`z.${form}()\` for this.`,
          edits: isSafe
            ? [{ range: node.range, text: `${root}.${form}(${text})` }]
            : undefined,
          changes: isLast
            ? `Write \`z.${form}(…)\`. A value of another type then gets this message too.`
            : undefined,
        });
      },
    };
  },
};
