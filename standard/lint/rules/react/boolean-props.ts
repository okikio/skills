import {
  isFunction,
  nameOfFunction,
  rendersJsx,
} from "../../engine/components.ts";
import { report } from "../../engine/report.ts";
import type { Context, ESTree, Node, Rule } from "../../engine/rule.ts";
import { variableOf } from "../../engine/scopes.ts";
import { type AnyFunction, keyOf, outer } from "../../engine/tree.ts";
import { isPascal } from "../../engine/words.ts";

/** Four switches make sixteen components. The fifth makes thirty-two. */
const most = 4;

/** States that a native element or a primitive has. They do not choose what a component
 * is, so each combination makes sense. */
const states = new Set([
  "active",
  "asChild",
  "autoFocus",
  "busy",
  "checked",
  "defaultChecked",
  "defaultOpen",
  "defaultPressed",
  "disabled",
  "expanded",
  "hidden",
  "indeterminate",
  "invalid",
  "loading",
  "modal",
  "multiple",
  "open",
  "pending",
  "pressed",
  "readOnly",
  "required",
  "selected",
]);

type Member = ESTree.TSSignature;

/** Return the members of the props of a component, when the file declares them. */
function membersOf(context: Context, node: AnyFunction): readonly Member[] {
  const [first] = node.params;
  if (!first || !("typeAnnotation" in first)) return [];
  let type: Node | undefined = first.typeAnnotation?.typeAnnotation;
  if (type?.type === "TSTypeReference") {
    const [name] = variableOf(context, type.typeName)?.declarations ?? [];
    const declaration = name && outer(name);
    if (declaration?.type === "TSInterfaceDeclaration") {
      return declaration.body.body;
    }
    type = declaration?.type === "TSTypeAliasDeclaration"
      ? declaration.typeAnnotation
      : undefined;
  }
  return type?.type === "TSTypeLiteral" ? type.members : [];
}

/** Report a component with more than four switches of its own, such as `isCompact`,
 * `withIcon`, `showTotal`, `isDraft` and `isLast`. Most combinations were never drawn. Write one
 * component for each real case, and share its parts.
 *
 * No public lint had this. It follows the rule "avoid boolean props" of our composition
 * guide. */
export const booleanProps: Rule = {
  meta: { type: "suggestion" },
  create(context) {
    function check(node: AnyFunction) {
      if (!isFunction(node) || !isPascal(nameOfFunction(node) ?? "")) return;
      const switches = membersOf(context, node).flatMap((member) => {
        if (member.type !== "TSPropertySignature") return [];
        const name = keyOf(member);
        const type = member.typeAnnotation?.typeAnnotation.type;
        const isSwitch = type === "TSBooleanKeyword" && name &&
          !states.has(name);
        return isSwitch ? [name] : [];
      });
      if (switches.length <= most || !rendersJsx(node)) return;
      report(context, {
        at: node.id ?? node.params[0] ?? node,
        message: `This component has ${switches.length} switches: ${
          switches.join(", ")
        }. Write one component for each real case, and share its parts.`,
      });
    }
    return {
      ArrowFunctionExpression: check,
      FunctionDeclaration: check,
      FunctionExpression: check,
    };
  },
};
