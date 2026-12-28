import { report } from "../../engine/report.ts";
import type { AnyFunction } from "../../engine/tree.ts";
import type { Identifier, Node, Rule } from "../../engine/rule.ts";
import { isPascal, isUpper, wordsOf } from "../../engine/words.ts";

/** Roles that hide what the thing is. */
const roles = [
  "Manager",
  "Helper",
  "Helpers",
  "Util",
  "Utils",
  "Processor",
  "Thing",
  "Stuff",
  "Misc",
];

/** Shortened names that make the reader look up. */
const short = new Set([
  "arr",
  "cb",
  "foo",
  "obj",
  "res",
  "resp",
  "str",
  "stuff",
  "thing",
  "tmp",
  "tx",
  "txn",
  "val",
]);

/** Whether a type has the old mark of an interface: `IUser`. `IPAddress` has not. */
function isMarked(name: string): boolean {
  const [first = ""] = wordsOf(name.slice(1));
  const isWord = first.length > 1 && isPascal(first) && !isUpper(first);
  return name.startsWith(`I${first}`) && isWord;
}

/** Return the name without a number at its end: `res2` is `res` again. */
function withoutNumber(name: string): string {
  let end = name.length;
  while (end > 0 && Number.isInteger(Number(name[end - 1]))) end--;
  return name.slice(0, end);
}

/** Report a name that needs its implementation to be understood. A verb such as
 * `run` is fine: the module that exports it is its namespace, as in `workflow.run`. */
export const exactName: Rule = {
  meta: { type: "suggestion" },
  create(context) {
    const add = (at: Identifier, message: string) =>
      report(context, { at, message });

    function type({ id }: { id?: Node | null }) {
      if (id?.type !== "Identifier") return;
      const role = roles.find((item) => id.name.endsWith(item));
      if (role) {
        add(
          id,
          `Name the concrete thing. "${role}" does not say what it owns or does.`,
        );
      } else if (isMarked(id.name)) {
        add(id, `Leave out the "I". The reader sees that it is a type.`);
      }
    }
    function local(node: Node) {
      if (node.type !== "Identifier") return;
      if (!short.has(withoutNumber(node.name))) return;
      add(node, `Write what "${node.name}" holds.`);
    }
    const parameters = ({ params }: AnyFunction) => params.forEach(local);
    return {
      ClassDeclaration: type,
      TSInterfaceDeclaration: type,
      TSTypeAliasDeclaration: type,
      VariableDeclarator: ({ id }) => local(id),
      ArrowFunctionExpression: parameters,
      FunctionDeclaration: parameters,
      FunctionExpression: parameters,
    };
  },
};
