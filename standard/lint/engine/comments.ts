/** Find the comment that belongs to a place in the code.
 * @module
 * `getCommentsBefore` has two meanings: Oxlint returns the comments that touch the
 * node, and Deno returns each comment from the start of the file. This index gives
 * both linters one answer, and it is built once for each file.
 */
import type { Context, Node, SourceCode } from "./rule.ts";
import { outer } from "./tree.ts";

type Comment = ReturnType<SourceCode["getAllComments"]>[number];

/** The comments of a file, and the index of the one that ends at a position. */
interface Index {
  comments: readonly Comment[];
  ends: ReadonlyMap<number, number>;
}

/** The tree of a file is one object for all rules, and it goes away with the file. */
const indexes = new WeakMap<object, Index>();

function indexOf({ sourceCode }: Context): Index {
  const known = indexes.get(sourceCode.ast);
  if (known) return known;
  const comments = sourceCode.getAllComments();
  const ends = new Map(comments.map(({ range }, place) => [range[1], place]));
  const index = { comments, ends };
  indexes.set(sourceCode.ast, index);
  return index;
}

/** Return the position after the last character before `end` that is not a space. */
function trimBack(text: string, end: number): number {
  let at = end;
  while (at > 0 && text.charCodeAt(at - 1) <= 32) at--;
  return at;
}

/** Return the comments that stand directly above a node, the first one first. */
export function commentsAbove(context: Context, node: Node): Comment[] {
  const { comments, ends } = indexOf(context);
  if (comments.length === 0) return [];
  const { text } = context.sourceCode;
  const found: Comment[] = [];
  let at = trimBack(text, node.range[0]);
  for (;;) {
    const comment = comments[ends.get(at) ?? -1];
    if (!comment) return found.reverse();
    found.push(comment);
    at = trimBack(text, comment.range[0]);
  }
}

/** Whether a comment above a node, its statement or its function starts a reason with
 * these words. The words are in small letters. */
export function hasReason(
  context: Context,
  node: Node,
  words: string,
): boolean {
  let around: Node | undefined = node;
  while (around) {
    const found = commentsAbove(context, around).some(({ value }) =>
      value.toLowerCase().includes(words)
    );
    if (found) return true;
    around = outer(around);
  }
  return false;
}

/** Remove the stars at the start of each line. */
const prose = (value: string): string =>
  value.split("\n").map((line) => {
    let text = line.trimStart();
    while (text.startsWith("*")) text = text.slice(1);
    return text.trim();
  }).join("\n").trim();

/** Return the TSDoc comment that belongs to a declaration. A blank line separates a
 * note about the file from the declaration under it. */
export function docAbove(context: Context, node: Node): Comment | undefined {
  const comment = commentsAbove(context, node).at(-1);
  if (comment?.type !== "Block" || !comment.value.startsWith("*")) return;
  const gap = context.sourceCode.text.slice(comment.range[1], node.range[0]);
  if (gap.indexOf("\n") !== gap.lastIndexOf("\n")) return;
  return comment;
}

/** Return the text of the TSDoc comment that belongs to a declaration. */
export function docOf(context: Context, node: Node): string | undefined {
  const comment = docAbove(context, node);
  return comment && prose(comment.value);
}
