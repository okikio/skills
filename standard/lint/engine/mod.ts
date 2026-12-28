/** What the test of a rule needs to read a tree as the rules do.
 * @module
 * Rules import from the file of each part, so a reader sees where a function lives.
 */
export type { Context, Edit, Node, Ranged } from "./rule.ts";
export { variablesOf } from "./scopes.ts";
export { childrenOf } from "./walk.ts";
