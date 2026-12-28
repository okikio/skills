import { dirname } from "node:path";
import type { Context, Ranged } from "../../engine/rule.ts";
import { widthOf } from "../../project/width.ts";

/** Longer than this is hard to read, whatever the formatter allows. */
const longest = 100;

/** Whether text spans more than one line. */
export const isTall = (text: string): boolean => text.includes("\n");

/** Whether flat text fits on its line, with what is before and after the place. A
 * tab counts as four. */
export function fits(context: Context, { range }: Ranged, flat: string) {
  const { text } = context.sourceCode;
  const [start, end] = range;
  const before = text.slice(text.lastIndexOf("\n", start - 1) + 1, start)
    .replaceAll("\t", "    ");
  const stop = text.indexOf("\n", end);
  const after = text.slice(end, stop < 0 ? text.length : stop).trimEnd();
  const width = before.length + flat.length + after.length;
  return width <= Math.min(widthOf(dirname(context.filename)), longest);
}
