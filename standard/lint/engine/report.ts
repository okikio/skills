/** Report a problem, and repair it in one piece.
 * @module
 */
import type { Context, Edit, Ranged } from "./rule.ts";

/** One problem, with the edits that repair it. */
export interface Problem {
  at: Ranged;
  message: string;
  /** Leave it out when a person must decide. */
  edits?: readonly Edit[] | undefined;
  /** Say what the program does differently after these edits. They are then a suggestion,
   * and `--fix` leaves them alone. Without it, the edits must change nothing. */
  changes?: string | undefined;
}

/** Join edits into one, with the text between them as it is.
 *
 * Deno lint applies each edit of a repair by itself, and drops one that touches the
 * repair of another rule. An import could then disappear while its uses stay. One
 * edit is applied as a whole or not at all. Deno then tries again, up to five times;
 * Oxlint repairs a file once in a run, so the next run does the rest.
 * @throws {RangeError} When two edits change the same text. */
export function join(text: string, edits: readonly Edit[]): Edit {
  const sorted = edits.toSorted((left, right) =>
    left.range[0] - right.range[0] || left.range[1] - right.range[1]
  );
  const start = sorted[0]?.range[0] ?? 0;
  let end = start;
  let joined = "";
  for (const { range, text: next } of sorted) {
    if (range[0] < end) throw new RangeError("Two edits change the same text.");
    joined += text.slice(end, range[0]) + next;
    end = range[1];
  }
  return { range: [start, end], text: joined };
}

/** Report one problem. */
export function report(
  context: Context,
  { at, message, edits, changes }: Problem,
) {
  if (!edits?.length) return context.report({ node: at, message });
  const edit = join(context.sourceCode.text, edits);
  const fix = () => edit;
  if (!changes) return context.report({ node: at, message, fix });
  context.report({
    node: at,
    message,
    hint: changes,
    suggest: [{ desc: changes, fix }],
  });
}

/** Report a problem about the whole file, at its first line. */
export function reportFile(context: Context, message: string) {
  const { text } = context.sourceCode;
  const end = text.indexOf("\n");
  const range: Ranged["range"] = [0, end < 0 ? text.length : end];
  context.report({ node: { range }, message });
}
