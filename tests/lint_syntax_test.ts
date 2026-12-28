/** Prove that syntax of tomorrow does not break a rule, and does not make one wrong.
 *
 * TC39 and TypeScript add nodes that no rule knows. The first test uses what the parsers
 * read today. The second one puts a node of an unknown type into the tree of every case,
 * at every place where an expression can stand.
 */
import { test } from "node:test";
import { expect } from "@std/expect";
import engineering from "@okikio/engineering-lint";
import type {
  Context,
  Edit,
  Node,
  Ranged,
} from "@okikio/engineering-lint/engine";
import { childrenOf, variablesOf } from "@okikio/engineering-lint/engine";
import { cases } from "./lint_cases.ts";

const recent = `
import defer * as late from "./late.ts";
import source wasm from "./a.wasm";
import text from "./a.txt" with { type: "text" };
export * as rows from "./rows.ts";
type First<T> = T extends [infer Head extends string, ...unknown[]] ? Head : never;
interface Reader { <Row>(rows: Row[]): Row; new (): Reader }
export async function read(this: Window, ...values: number[]) {
  using file = open();
  await using database = await connect();
  for await (using row of rows()) values.push(row.total);
  return [...values, late.total, wasm, text, file.size, database.name];
}
class Row<const T> {
  accessor size = 1;
  static { Row.last = 1; }
  static last: number;
  #total = 1;
  has(row: object) { return #total in row; }
}
const part = /(?i:a)[\\p{L}--[a-z]]/v;
export const wait = await import.source("./a.wasm") satisfies unknown;
label: for (const [a, { b: c = a, ...rest }] of []) { if (c) continue label; else break label; }
export { Row as "a row", part as default, read };
`;

/** Read the tree of a file as plain objects, so a test can change it. */
function treeOf(path: string, source: string): Context {
  let found: Context | undefined;
  /** Deno makes each node when somebody reads it. This reads all of them once. */
  function copy(node: Node, parent: Node | null): Node {
    const own: Record<string, unknown> = { type: node.type, parent };
    const self = own as unknown as Node;
    for (const field in node) {
      if (field === "parent" || field === "type") continue;
      const value: unknown = node[field as keyof Node];
      const read = (item: unknown) => isNode(item) ? copy(item, self) : item;
      own[field] = Array.isArray(value) ? value.map(read) : read(value);
    }
    return self;
  }
  const plugin = {
    name: "copy",
    rules: {
      tree: {
        create: ({ filename, sourceCode }: Context) => ({
          Program(node: Node) {
            const comments = sourceCode.getAllComments();
            const { text } = sourceCode;
            found = {
              filename,
              sourceCode: {
                ast: copy(node, null) as never,
                text,
                getAllComments: () => comments,
                getText: (at) => at ? text.slice(...at.range) : text,
                getCommentsInside: ({ range }) =>
                  comments.filter((item) =>
                    item.range[0] >= range[0] && item.range[1] <= range[1]
                  ),
              },
              report() {},
            };
          },
        }),
      },
    },
  };
  Deno.lint.runPlugin(plugin as unknown as Deno.lint.Plugin, path, source);
  if (!found) throw new Error("Deno did not read the file.");
  return found;
}

const isNode = (value: unknown): value is Node =>
  typeof value === "object" && value !== null && "type" in value &&
  "range" in value;

/** One finding of a rule. */
interface Finding extends Ranged {
  rule: string;
  edit: Edit | undefined;
}

/** Run every rule over a tree, as a linter does. */
function run(context: Context): Finding[] {
  const found: Finding[] = [];
  const visitors = Object.entries(engineering.rules).map(([rule, { create }]) =>
    create({
      ...context,
      report: ({ node, fix }) =>
        found.push({ rule, range: node.range, edit: fix?.() }),
    })
  );
  /** Rules can wait for several types in one key: `A, B`. */
  const calls = new Map<string, ((node: Node) => void)[]>();
  for (const visitor of visitors) {
    for (const [names, call] of Object.entries(visitor)) {
      for (const name of names.split(",").map((part) => part.trim())) {
        const list = calls.get(name) ?? [];
        list.push(call as (node: Node) => void);
        calls.set(name, list);
      }
    }
  }
  function visit(node: Node) {
    for (const call of calls.get(node.type) ?? []) call(node);
    for (const child of childrenOf(node)) visit(child);
    for (const call of calls.get(`${node.type}:exit`) ?? []) call(node);
  }
  visit(context.sourceCode.ast);
  return found;
}

/** Types that can stand where an expression can. */
const isExpression = ({ type }: Node): boolean =>
  type.endsWith("Expression") || type === "Identifier" || type === "Literal" ||
  type === "TemplateLiteral" || type === "JSXElement";

/** Places where an unknown expression can stand: a value, an argument or a result. */
function* placesOf(node: Node): Generator<[Node, string, number | undefined]> {
  for (const field of ["init", "argument", "arguments", "test", "elements"]) {
    const value: unknown = field in node ? node[field as keyof Node] : null;
    if (Array.isArray(value)) {
      for (const [index, item] of value.entries()) {
        if (isNode(item) && isExpression(item)) yield [node, field, index];
      }
    } else if (isNode(value) && isExpression(value)) {
      yield [node, field, undefined];
    }
  }
  for (const child of childrenOf(node)) yield* placesOf(child);
}

test("each rule reads the newest syntax without an error", () => {
  const context = treeOf("/demo/recent.ts", recent);
  expect(() => run(context)).not.toThrow();
  const names = [...variablesOf(context)].map(({ name }) => name);
  for (const name of ["late", "wasm", "file", "database", "row", "Head"]) {
    expect(names).toContain(name);
  }
});

test("a node that nobody knows breaks no rule, and adds no finding", () => {
  const wrong: string[] = [];
  let count = 0;
  for (const [index, item] of cases.entries()) {
    const source = item.bad;
    const context = treeOf(`/demo/${index}/${item.path}`, source);
    const before = new Set(
      run(context).map(({ rule, range }) => `${rule} ${range[0]}`),
    );
    for (const [node, field, place] of [...placesOf(context.sourceCode.ast)]) {
      count++;
      const around = node as unknown as Record<string, unknown>;
      const list = around[field];
      const old =
        (place === undefined ? list : (list as Node[])[place]) as Node;
      // \`match (row) { … }\` or \`row |> read(%)\` could stand here one day.
      const future = {
        type: "FutureExpression",
        range: old.range,
        parent: node,
        subject: old,
      } as unknown as Node;
      const change = (value: Node) => {
        if (place === undefined) around[field] = value;
        else (list as Node[])[place] = value;
      };
      change(future);
      old.parent = future;
      // The rules keep what they know about a tree, so this is another tree.
      const ast = Object.assign({}, context.sourceCode.ast);
      try {
        for (
          const { rule, range } of run({
            ...context,
            sourceCode: { ...context.sourceCode, ast },
          })
        ) {
          if (before.has(`${rule} ${range[0]}`)) continue;
          wrong.push(
            `${index} ${item.rule}: ${rule} is new at ${
              source.slice(...range).slice(0, 60)
            }`,
          );
        }
      } catch (error) {
        wrong.push(
          `${index} ${item.rule}: ${String(error)} at ${
            source.slice(...old.range).slice(0, 60)
          }`,
        );
      }
      change(old);
      old.parent = node;
    }
  }
  expect(count).toBeGreaterThan(300);
  expect(wrong).toEqual([]);
});
