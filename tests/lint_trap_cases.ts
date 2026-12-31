/** Cases where the letters mislead: text in a string or a comment, a name that hides
 * another one, and a repair that would change what the program does.
 *
 * Most of them failed when the rules searched the text with patterns.
 */
import type { LintCase } from "./lint_cases.ts";

/** Each rule reports `bad`, and accepts `good`. */
export const traps: LintCase[] = [
  {
    rule: "bare-import",
    path: "a.ts",
    files: {
      "deno.jsonc":
        `{\n  // The registry: https://jsr.io\n  "imports": { "@std/expect": "jsr:@std/expect@^1", /* one */ },\n}\n`,
    },
    bad: `import { fn } from "jsr:/@std/expect@1.0.20/fn";\n`,
    suggested: `import { fn } from "@std/expect/fn";\n`,
  },
  {
    rule: "benchmark-only",
    path: "rows.bench.ts",
    // The word is in a comment, so the option is still absent.
    bad:
      `import { run } from "mitata";\nawait run({ /* throw */ colors: false });\n`,
    suggested:
      `import { run } from "mitata";\nawait run({ throw: true, /* throw */ colors: false });\n`,
  },
  {
    rule: "blind-equal",
    path: "a.test.ts",
    bad:
      `import { expect } from "@std/expect";\nexpect(row).toEqual([new Uint8Array(4).buffer]);\n`,
    // `String` reads the date, so the two texts differ.
    good:
      `import { expect } from "@std/expect";\nexpect(String(day)).toEqual(String(Temporal.PlainDate.from("2026-01-01")));\n`,
  },
  {
    rule: "boolean-fields",
    path: "a.ts",
    // The inner object is the list. The outer one has only one switch.
    bad:
      `import * as zod from "zod";\nconst On = zod.boolean();\nconst PageSchema = zod.object({ open: On, news: zod.strictObject({ money: On, events: On, groups: On }) });\n`,
    // Three facts of a record that has more to say, and a `z` that is not Zod.
    good:
      `import { z } from "zod";\nconst DebtSchema = z.object({ id: z.uuid(), from: z.uuid(), to: z.uuid(), amount: z.int(), disputed: z.boolean(), closed: z.boolean(), yours: z.boolean() });\nfunction own(z: Own) { return z.object({ a: z.boolean(), b: z.boolean(), c: z.boolean() }); }\n`,
  },
  {
    rule: "copied-docs",
    path: "a.ts",
    // The text is in two parts, and the comment has only the first sentence of it.
    bad:
      `/**\n * Post the chosen\n * rows.\n */\nexport const Post = endpoint.post({ description: "Post the chosen rows. " + "One bad row posts none." });\n`,
    suggested:
      `export const Post = endpoint.post({ description: "Post the chosen rows. " + "One bad row posts none." });\n`,
    // A tag, a value in the text, a note about the file, and one comment for two names.
    good:
      "/** Tags.\n * @deprecated */\nconst a = get({ description: `Tags.` });\n/** Tags of. */\nconst b = get({ description: `Tags of ${place}.` });\n/** Tags. */\n\nconst c = get({ description: `Tags.` });\n/** Tags. */\nconst d = get({ description: `Tags.` }), e = 1;\n",
  },
  {
    rule: "compact",
    path: "a.ts",
    // `//` in a string is not a comment.
    bad: `const page = read(id, {\n  url: "https://demo.test",\n});\n`,
    fixed: `const page = read(id, { url: "https://demo.test" });\n`,
    good: `import {\n  // The first one.\n  one,\n} from "./a.ts";\n`,
  },
  {
    rule: "compact",
    path: "a.ts",
    bad: `import rows, {\n  Column as Field,\n} from "./a.ts";\n`,
    fixed: `import rows, { Column as Field } from "./a.ts";\n`,
  },
  {
    rule: "delay",
    path: "a.ts",
    bad:
      `await new Promise(function ($done) {\n  setTimeout($done, 10);\n});\n`,
    good: `await new Promise((resolve) => setTimeout(() => resolve(1), 10));\n`,
  },
  {
    rule: "guard",
    path: "a.ts",
    // Without the brace and without a semicolon, `return` would take `close()`.
    bad: `function a() { if (done) { return } close(); }\n`,
    fixed: `function a() { if (done) return; close(); }\n`,
  },
  {
    rule: "inert-module",
    path: "a.ts",
    bad:
      `// A program asks import.meta.main.\nconst port = Deno.env.get("PORT");\n`,
    good: `if (import.meta.main) console.log(Deno.env.get("PORT"));\n`,
  },
  {
    rule: "member-access",
    path: "a.ts",
    bad: `class Queue {\n  @role("public") public size = 0;\n}\n`,
    fixed: `class Queue {\n  @role("public") size = 0;\n}\n`,
  },
  {
    rule: "member-access",
    path: "a.ts",
    // The two lines would become one: `size = 1[key] = 2`.
    bad: `class Queue {\n  size = 1\n  public [key] = 2\n}\n`,
  },
  {
    rule: "member-access",
    path: "a.ts",
    // The word makes the field. Without it, the field is gone.
    bad: `class Queue {\n  constructor(public size: number) {}\n}\n`,
    good: `class Queue {\n  constructor(size: number) {}\n}\n`,
  },
  {
    rule: "named-types",
    path: "a.ts",
    // `//` in the address hid the name after it.
    bad:
      `import * as row from "./row.ts";\nconst home = "https://demo.test"; interface Row {}\nconst own = (value: row.Row): unknown => value;\n`,
  },
  {
    rule: "named-types",
    path: "a.ts",
    // The parameter `row` is another thing, so `row.XSchema` stays.
    bad:
      `import * as row from "./row.ts";\nconst own = (value: row.Row) => value;\nconst read = (row: Rows) => row.XSchema;\n`,
    good:
      `import * as row from "./row.ts";\nconst read = (row: Rows) => row.XSchema;\n`,
  },
  {
    rule: "named-types",
    path: "a.ts",
    bad:
      `import * as $row from "./row.ts";\nconst text = "Row";\nconst own = (value: $row.Row) => $row.open(value, { Row: 1 });\n`,
    fixed:
      `import * as $row from "./row.ts";\nimport type { Row } from "./row.ts";\nconst text = "Row";\nconst own = (value: Row) => $row.open(value, { Row: 1 });\n`,
  },
  {
    rule: "named-types",
    path: "a.tsx",
    // The file imports the type already, under a name of its own.
    bad:
      `import * as ui from "./ui.tsx";\nimport type { Props as Own } from "./ui.tsx";\nconst view = (props: ui.Props, own: Own) => <ui.Button {...props} />;\n`,
    fixed:
      `import * as ui from "./ui.tsx";\nimport type { Props as Own } from "./ui.tsx";\nconst view = (props: Own, own: Own) => <ui.Button {...props} />;\n`,
  },
  {
    rule: "namespace-export",
    path: "mod.ts",
    bad:
      `import * as pool from "./pool.ts";\n/** Text about pool. */\nexport const text = "pool";\nexport { pool };\n`,
    fixed:
      `/** Text about pool. */\nexport const text = "pool";\nexport * as pool from "./pool.ts";\n`,
  },
  {
    rule: "namespace-export",
    path: "mod.ts",
    // The file still uses the import.
    bad:
      `import * as $pool from "./pool.ts";\n$pool.start();\nexport { $pool };\n`,
  },
  {
    rule: "plain-comments",
    path: "a.ts",
    bad: "// Prior to a call of `leverage()`, wait.\nconst a = 1;\n",
    fixed: "// Before a call of `leverage()`, wait.\nconst a = 1;\n",
    good: "// Call `leverage()` first.\nconst a = 1;\n",
  },
  {
    rule: "portable-test",
    path: "a.test.ts",
    bad:
      `#!/usr/bin/env -S deno test\n/** Tests of the rows. */\nDeno.test("reads", () => {});\n`,
    suggested:
      `#!/usr/bin/env -S deno test\n/** Tests of the rows. */\nimport { test } from "node:test";\ntest("reads", () => {});\n`,
  },
  {
    rule: "portable-test",
    path: "a.test.ts",
    bad:
      `import { describe } from "node:test";\ndescribe("rows", () => {});\nDeno.test("reads", () => {});\n`,
    suggested:
      `import { describe, test } from "node:test";\ndescribe("rows", () => {});\ntest("reads", () => {});\n`,
  },
  {
    rule: "portable-test",
    path: "a.test.ts",
    // Oxlint repairs a file once in a run, so one repair has to do all of it.
    bad:
      `Deno.test("reads", () => {});\nDeno.test("writes", () => {});\nDeno.test("closes", () => {});\n`,
    suggested:
      `import { test } from "node:test";\ntest("reads", () => {});\ntest("writes", () => {});\ntest("closes", () => {});\n`,
  },
  {
    rule: "portable-test",
    path: "a.test.ts",
    // `test` is another function here.
    bad:
      `import { test } from "./own.ts";\nDeno.test("reads", () => test());\n`,
  },
  {
    rule: "raw-sql",
    path: "events.ts",
    bad:
      `const note = "see pgTable(";\nawait database.sql\`delete from event\`;\n`,
    good:
      `// Only raw SQL can do this:\n// Drizzle has no advisory locks.\nawait database.sql\`select pg_advisory_lock(1)\`;\n`,
  },
  {
    rule: "schema-name",
    path: "a.ts",
    // The transform parses JSON. The schema itself stays a schema.
    bad:
      `import { z } from "zod";\nconst row = z.string().transform((text) => JSON.parse(text));\n`,
    good:
      `import { z } from "zod";\ntype RowType = z.infer<typeof RowSchema>;\n`,
  },
  {
    rule: "schema-name",
    path: "a.ts",
    bad: `import { z } from "zod";\ntype Row = z.infer<typeof RowSchema>;\n`,
  },
  {
    rule: "task-arguments",
    path: "a.ts",
    bad: `const words = process.argv.slice(2);\n`,
    good: `await run(parser, { help: "both" });\n`,
  },
  {
    rule: "no-program",
    path: "a.ts",
    bad: `const git = new Deno.Command("git");\n`,
  },
];
