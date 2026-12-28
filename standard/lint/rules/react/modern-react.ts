import { isReact } from "../../engine/components.ts";
import { importOf } from "../../engine/calls.ts";
import { usesOf } from "../../engine/names.ts";
import { report } from "../../engine/report.ts";
import type { Context, Edit, ESTree, Node, Rule } from "../../engine/rule.ts";
import { isFixed, variableOf } from "../../engine/scopes.ts";
import { outer, propertyOf } from "../../engine/tree.ts";
import { majorOf } from "../../project/framework.ts";

const refMessage = "React 19 gives `ref` as a prop. Take it from the props.";
const hookMessage =
  "React 19 has `use`, which also works after an early return. Write `use(Context)`.";

/** Whether a name is a context: `createContext` made it here, or its name says so. */
function isContext(context: Context, node: Node): boolean {
  const [name] = variableOf(context, node)?.declarations ?? [];
  const around = name && outer(name);
  if (around?.type === "VariableDeclarator" && around.init) {
    if (around.init.type !== "CallExpression") return false;
    return importOf(context, around.init.callee)?.name === "createContext";
  }
  return importOf(context, node)?.name.endsWith("Context") ?? false;
}

/** Remove `.Provider` from both ends of an element. */
function shorten(node: ESTree.JSXElement): Edit[] {
  const { openingElement: { name }, closingElement } = node;
  return [name, closingElement?.name].flatMap((tag) =>
    tag?.type === "JSXMemberExpression"
      ? [{ range: [tag.object.range[1], tag.range[1]], text: "" }]
      : []
  );
}

/** Write what React 19 made simpler: `<Theme value>` in place of `<Theme.Provider value>`,
 * `use(Theme)` in place of `useContext(Theme)`, and `ref` as a prop in place of
 * `forwardRef`. It is silent when the project has an older React, or does not tell.
 *
 * From `no-context-provider`, `no-use-context` and `no-forward-ref` of @eslint-react. */
export const modernReact: Rule = {
  meta: { type: "suggestion", fixable: "code" },
  create(context) {
    const isNew = () => (majorOf(context.filename, "react") ?? 0) >= 19;
    return {
      JSXElement(node) {
        const { name } = node.openingElement;
        if (name.type !== "JSXMemberExpression") return;
        if (name.property.name !== "Provider" || !isNew()) return;
        if (!isContext(context, name.object)) return;
        report(context, {
          at: name,
          message:
            "React 19 renders the context itself. Leave out `.Provider`.",
          edits: shorten(node),
        });
      },
      MemberExpression(node) {
        // `React.useContext(Theme)` and `React.forwardRef(…)`.
        const name = propertyOf(node);
        if (name !== "useContext" && name !== "forwardRef") return;
        if (node.computed || !importOf(context, node, isReact)) return;
        if (!isNew()) return;
        const isHook = name === "useContext";
        report(context, {
          at: node,
          message: isHook ? hookMessage : refMessage,
          edits: isHook
            ? [{ range: node.property.range, text: "use" }]
            : undefined,
        });
      },
      ImportSpecifier(node) {
        const source = outer(node);
        if (source?.type !== "ImportDeclaration") return;
        if (source.source.value !== "react") return;
        const { imported } = node;
        const old = imported.type === "Identifier" ? imported.name : "";
        if (old !== "useContext" && old !== "forwardRef") return;
        if (!importOf(context, node.local) || !isNew()) return;
        if (old === "forwardRef") {
          return report(context, { at: node, message: refMessage });
        }
        const variable = variableOf(context, node.local);
        const isFree = node.local.name === old && !!variable &&
          isFixed(variable) && usesOf(context, "use").length === 0;
        report(context, {
          at: node,
          message: hookMessage,
          edits: isFree
            ? [node, ...variable.uses].map(({ range }) => ({
              range,
              text: "use",
            }))
            : undefined,
        });
      },
    };
  },
};
