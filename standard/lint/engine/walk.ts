/** Walk the tree without a list of what each node contains.
 * @module
 * The language grows. A list of child fields misses a node that a later version of
 * ECMAScript or TypeScript adds, and the code inside it. So this reads each field.
 */
import type { Node } from "./rule.ts";

const isNode = (value: unknown): value is Node =>
  typeof value === "object" && value !== null && "type" in value &&
  typeof value.type === "string";

/** Fields that do not lead down: `parent` leads up, and the others repeat the text. */
const skipped = new Set(["parent", "comments", "tokens", "range", "loc"]);

/** Return the nodes directly below a node. */
export function* childrenOf(node: Node): Generator<Node> {
  for (const field in node) {
    if (skipped.has(field)) continue;
    const value: unknown = node[field as keyof Node];
    if (!Array.isArray(value)) {
      if (isNode(value)) yield value;
      continue;
    }
    for (const item of value) if (isNode(item)) yield item;
  }
}

/** Return a node and everything below it. `enter` can keep the walk out of a part. */
export function* below(
  node: Node,
  enter: (node: Node) => boolean = () => true,
): Generator<Node> {
  yield node;
  for (const child of childrenOf(node)) {
    if (enter(child)) yield* below(child, enter);
  }
}
