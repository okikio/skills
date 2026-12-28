/** Read the name of a file: `pay.handler.test.ts` is `pay`, with two roles.
 * @module
 */
import { basename, extname } from "node:path";

/** The parts of a file name. */
export interface FileName {
  /** The whole name. */
  base: string;
  /** What is before the first dot. */
  stem: string;
  /** What is between the first dot and the extension. */
  roles: readonly string[];
  /** The extension, with its dot. */
  extension: string;
}

const javascript = new Set([".js", ".jsx", ".mjs", ".cjs"]);
const typescript = new Set([".ts", ".tsx", ".mts", ".cts"]);

/** Whether a linter reads this file as code. */
export const isCode = (path: string): boolean =>
  typescript.has(extname(path)) || javascript.has(extname(path));

/** Whether a file is JavaScript. */
export const isJavaScript = (path: string): boolean =>
  javascript.has(extname(path));

/** Read the name of a file. */
export function nameOf(path: string): FileName {
  const base = basename(path);
  const extension = extname(base);
  const [stem = "", ...roles] = base.slice(0, base.length - extension.length)
    .split(".");
  return { base, stem, roles, extension };
}

/** Split a path at each folder, on every system. */
export const partsOf = (path: string): string[] =>
  path.replaceAll("\\", "/").split("/").filter(Boolean);

/** Whether a file is a test: `queue.test.ts`, or `queue_test.ts` as Deno writes it. */
export function isTest(path: string): boolean {
  const { stem, roles } = nameOf(path);
  return isCode(path) &&
    (roles.at(-1) === "test" || stem.endsWith("_test"));
}

/** Whether a file is a benchmark. */
export const isBenchmark = (path: string): boolean =>
  isCode(path) && nameOf(path).roles.at(-1) === "bench";

/** Whether a tool writes this file. Its generator owns the size and the comments. */
export function isGenerated(path: string): boolean {
  const role = nameOf(path).roles.at(-1);
  return isCode(path) && (role === "generated" || role === "gen");
}

const supportRoles = new Set(["test", "spec", "bench", "types"]);
const supportFolders = new Set([
  "bench",
  "fixtures",
  "test",
  "testing",
  "tests",
]);

/** Whether a file is a test, a benchmark, or something that supports them. */
export function isSupport(path: string): boolean {
  const { stem, roles } = nameOf(path);
  if (isCode(path) && supportRoles.has(roles.at(-1) ?? "")) return true;
  if (stem.endsWith("_test") || stem.endsWith("_bench")) return true;
  return partsOf(path).slice(0, -1).some((part) => supportFolders.has(part));
}
