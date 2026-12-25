/** Small helpers that hide where Deno lint and Oxlint differ.
 * @module
 */
/** @typedef {Deno.lint.RuleContext} Context */

/** Point at a part of a comment or a file. Deno reads `range` and Oxlint reads `loc`.
 * @param {Context} context
 * @param {number} start
 * @param {number} end */
export function at(context, start, end) {
  const source =
    /** @type {{ getLocFromIndex?: (index: number) => unknown }} */ (
      /** @type {unknown} */ (context.sourceCode)
    );
  /** @type {[number, number]} */
  const range = [start, end];
  if (!source.getLocFromIndex) return { range };
  return {
    range,
    loc: {
      start: source.getLocFromIndex(start),
      end: source.getLocFromIndex(end),
    },
  };
}

/** Report one problem about the whole file at its first line.
 * @param {Context} context
 * @param {string} message */
export function file(context, message) {
  const { text } = context.sourceCode;
  const end = text.search(/\r?\n|$/);
  context.report({ ...at(context, 0, Math.max(end, 0)), message });
}

/** Tell whether a file is a test, a benchmark, or something that supports them.
 * @param {string} path */
export const support = (path) =>
  /\.(?:test|spec|bench|types)\.[cm]?[jt]sx?$|_(?:test|bench)\.[cm]?[jt]sx?$|\/(?:tests?|bench|fixtures|testing)\//
    .test(path.replaceAll("\\", "/"));

/** Return the node around a node. The root of the file has none.
 * @param {Deno.lint.Node} node */
export const outer = (node) =>
  /** @type {{ parent?: Deno.lint.Node }} */ (/** @type {unknown} */ (node))
    .parent;

/** A file that a tool writes. Its generator owns the size and the comments. */
export const generated = /\.(?:generated|gen)\.[cm]?[jt]sx?$/;
