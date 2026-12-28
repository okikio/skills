/** Read the line width of the project's formatter, so a repair never fights it.
 * @module
 */
import { dirname, join } from "node:path";
import { fields, readFields } from "./jsonc.ts";

const files = ["deno.json", "deno.jsonc", ".oxfmtrc.json", ".oxfmtrc.jsonc"];
const widths = new Map<string, number>();

/** Return the width for a folder. A project without a width has 80, the default of
 * `deno fmt`. */
export function widthOf(folder: string): number {
  const known = widths.get(folder);
  if (known) return known;
  const own = files.map((name) => readFields(join(folder, name)))
    .map((config) => fields(config.fmt).lineWidth ?? config.printWidth)
    .find((value) => typeof value === "number");
  const parent = dirname(folder);
  const width = own ?? (parent === folder ? 80 : widthOf(parent));
  widths.set(folder, width);
  return width;
}
