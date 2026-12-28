/** Tell a name that says which part of something from a name that is a variable.
 * @module
 */
import type { Node } from "./rule.ts";
import { outer } from "./tree.ts";

/** Whether a name only says which part of something: `b` in `a.b` and in `{ b: 1 }`. */
export function isLabel(node: Node): boolean {
  const around = outer(node);
  switch (around?.type) {
    case "MemberExpression":
      return around.property === node && !around.computed;
    case "AccessorProperty":
    case "MethodDefinition":
    case "Property":
    case "PropertyDefinition":
    case "TSAbstractAccessorProperty":
    case "TSAbstractMethodDefinition":
    case "TSAbstractPropertyDefinition":
    case "TSMethodSignature":
    case "TSPropertySignature":
      // `{ row }` has one name in two places. The value is the variable.
      return around.key === node && !around.computed;
    case "TSQualifiedName":
      return around.right === node;
    case "ImportSpecifier":
      return around.local !== node;
    case "ExportSpecifier": {
      // `export { a } from "./a.ts"` names nothing in this file.
      const from = outer(around);
      const isElsewhere = from?.type === "ExportNamedDeclaration" &&
        from.source !== null;
      return isElsewhere || around.local !== node;
    }
    case "BreakStatement":
    case "ContinueStatement":
    case "ExportAllDeclaration":
    case "ImportAttribute":
    case "LabeledStatement":
    case "MetaProperty":
    case "TSEnumMember":
    case "TSNamedTupleMember":
      return true;
    default:
      return false;
  }
}
