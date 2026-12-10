// @deno-types="./vendor/types/index.d.ts"
import { createMemo } from "./vendor/solid.js";

export interface FilterPropsType {
  readonly items: readonly string[];
  readonly query: string;
}

/** Return visible rows for the current parent-provided state. */
export function createFilter(props: FilterPropsType): () => readonly string[] {
  const { items, query } = props;
  return createMemo(() => items.filter((item) => item.includes(query)));
}
