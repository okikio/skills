/** Read the text that a value carries for its readers: the `description` of an endpoint,
 * or the words in `.describe(…)` of a schema.
 * @module
 * Such a text is data. It reaches the API page, the client and the tool list, and a
 * comment does not.
 */
import { bare, propertyIn } from "./calls.ts";
import type { Context, ESTree, Node } from "./rule.ts";
import { propertyOf, stringOf } from "./tree.ts";

/** Return a text that stands completely in the code. A long one can be joined with `+`,
 * and one with a value in it is unknown. */
function textOf(context: Context, value: Node): string | undefined {
  const node = bare(value);
  if (node.type === "TemplateLiteral") {
    if (node.expressions.length > 0) return;
    // The two linters keep the text of a template in different fields, so read the source.
    return context.sourceCode.getText(node).slice(1, -1);
  }
  if (node.type !== "BinaryExpression" || node.operator !== "+") {
    return stringOf(node);
  }
  const start = textOf(context, node.left);
  const end = textOf(context, node.right);
  if (start !== undefined && end !== undefined) return start + end;
}

/** Return the description that one call receives: `description` in an object, or the
 * text of `.describe(…)`. */
function describedBy(
  context: Context,
  call: ESTree.CallExpression,
): string | undefined {
  const callee = bare(call.callee);
  const isDescribe = callee.type === "MemberExpression" &&
    propertyOf(callee) === "describe";
  const [first] = call.arguments;
  if (isDescribe) return first && textOf(context, first);
  for (const item of call.arguments) {
    const object = bare(item);
    if (object.type !== "ObjectExpression") continue;
    const description = propertyIn(object, "description");
    if (description) return textOf(context, description.value);
  }
}

/** Return the description of a value that calls make: `endpoint.get({ description })`,
 * `response.ok(schema, { description })` and `z.string().describe("…").optional()`. The
 * last call of a chain wins, as it does in Zod. An empty text is no description. */
export function descriptionOf(
  context: Context,
  value: Node | null | undefined,
): string | undefined {
  let at = value && bare(value);
  while (at?.type === "CallExpression") {
    const text = describedBy(context, at)?.trim();
    if (text) return text;
    const callee = bare(at.callee);
    if (callee.type !== "MemberExpression") return;
    at = bare(callee.object);
  }
}
