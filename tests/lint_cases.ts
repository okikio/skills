/** One wrong and one right file for each lint rule, for both engines. */
import { frameworks } from "./lint_framework_cases.ts";
import { layout } from "./lint_layout_cases.ts";
import { traps } from "./lint_trap_cases.ts";

/** A rule that must report `bad` once, and stay silent about `good`. */
export interface LintCase {
  /** Name without the `okikio/` prefix. */
  rule: string;
  /** File name of the wrong code. Path rules read it. */
  path: string;
  /** Source that the rule reports. */
  bad: string;
  /** The same source after `--fix`. A rule without a repair has none. */
  fixed?: string;
  /** The same source after `--fix-suggestions`, when the repair changes what the program
   * does. `--fix` must leave it alone. */
  suggested?: string;
  /** Source that the rule accepts, at `goodPath` or at `path`. */
  good?: string;
  /** Place of `good`, for a rule about names. */
  goodPath?: string;
  /** Other files that the rule reads. */
  files?: Record<string, string>;
}

const manifest = JSON.stringify({
  name: "@demo/app",
  imports: { "#/*": "./*" },
  exports: { ".": "./mod.ts" },
  dependencies: { zod: "catalog:" },
});

/** Every rule of the plugin has at least one case here; the test checks it. */
export const cases: LintCase[] = [
  {
    rule: "bare-import",
    path: "a.ts",
    files: { "package.json": manifest },
    bad: `import { z } from "npm:zod@4.6.6/mini";\n`,
    suggested: `import { z } from "zod/mini";\n`,
    good: `import { z } from "zod";\n`,
  },
  {
    rule: "benchmark-only",
    path: "rows.bench.ts",
    bad: `import { bench, run } from "mitata";\nawait run();\n`,
    suggested:
      `import { bench, run } from "mitata";\nawait run({ throw: true });\n`,
    good: `import { bench, run } from "mitata";\nawait run({ throw: true });\n`,
  },
  {
    rule: "benchmark-only",
    path: "rows.bench.ts",
    bad: `import { expect } from "@std/expect";\n`,
    // The host starts the benchmarks, so its options decide.
    good: `import { run } from "@demo/tools/bench";\nawait run();\n`,
  },
  {
    rule: "benchmark-only",
    path: "rows.bench.ts",
    bad: `const only = process.argv.includes("--check");\n`,
  },
  {
    rule: "blind-equal",
    path: "a.test.ts",
    bad:
      `import { expect } from "@std/expect";\nexpect(row).toEqual({ day: Temporal.PlainDate.from("2026-01-01") });\n`,
    good:
      `import { expect } from "@std/expect";\nexpect(await read(new Response("a"))).toEqual("2026-01-01");\n`,
  },
  {
    rule: "delay",
    path: "a.ts",
    bad: `await new Promise((resolve) => setTimeout(resolve, 10));\n`,
    good:
      `import { setTimeout } from "node:timers/promises";\nawait setTimeout(10, undefined, { signal });\n`,
  },
  {
    rule: "exact-name",
    path: "a.ts",
    bad: `class QueueManager {}\n`,
    good: `class Queue {}\n`,
  },
  {
    rule: "exact-name",
    path: "a.ts",
    bad: `interface IUser {}\n`,
    good: `interface Identity {}\n`,
  },
  {
    rule: "exact-name",
    path: "a.ts",
    bad: `const res = await fetch(url);\n`,
    good: `const response = await fetch(url);\n`,
  },
  {
    rule: "boolean-fields",
    path: "a.ts",
    bad:
      `import { z } from "zod";\nconst ChoicesSchema = z.object({ money: z.boolean(), events: z.boolean().default(true), groups: z.boolean() });\n`,
    good:
      `import { z } from "zod";\nconst ChoiceSchema = z.object({ topic: z.string(), enabled: z.boolean() });\n`,
  },
  {
    rule: "copied-docs",
    path: "tags.ts",
    bad:
      `/** Rename a tag. */\nexport const EditTag = endpoint.patch({ description: "Rename a tag." });\n`,
    suggested:
      `export const EditTag = endpoint.patch({ description: "Rename a tag." });\n`,
    good:
      `/** A typo in a tag must not cost a person its history. */\nexport const EditTag = endpoint.patch({ description: "Rename a tag." });\n`,
  },
  {
    rule: "copied-docs",
    path: "tags.ts",
    bad:
      `const TagSchema = z.object({ /** The name of the tag */ name: z.string().describe("The name of the tag.").optional() });\n`,
    suggested:
      `const TagSchema = z.object({ name: z.string().describe("The name of the tag.").optional() });\n`,
    good:
      `const TagSchema = z.object({\n  /** Null in rows from before 2024. */\n  name: z.string().describe("The name of the tag."),\n});\n`,
  },
  {
    rule: "export-docs",
    path: "a.ts",
    // An empty description explains nothing.
    bad:
      `export const Tags = endpoint.get({ path: "/tags", description: "" });\n`,
    good:
      `export const Tags = endpoint.get({ description: "List the tags of a group." });\nconst NameSchema = z.string().describe("The name of a tag.");\nexport { NameSchema };\n`,
  },
  {
    rule: "export-docs",
    path: "a.ts",
    bad: `export function open() {}\n`,
    good:
      `/** Open the queue. The caller closes it. */\nexport function open() {}\n`,
  },
  {
    rule: "export-docs",
    path: "a.ts",
    bad: `const { item } = { item: 1 };\nexport { item };\n`,
    good: `/** The first item. */\nconst item = 1;\nexport { item };\n`,
  },
  {
    rule: "export-docs",
    path: "a.ts",
    bad: `/** @returns a value */\nexport function open() {}\n`,
  },
  {
    rule: "export-docs",
    path: "a.ts",
    bad: `/** A note about the file. */\n\nexport function open() {}\n`,
  },
  {
    rule: "file-extension",
    path: "a.ts",
    files: { "rows.ts": "" },
    bad: `import { rows } from "./rows.js";\n`,
    fixed: `import { rows } from "./rows.ts";\n`,
    good: `import { rows } from "./rows.ts";\nimport "./absent.css";\n`,
  },
  {
    rule: "file-extension",
    path: "a.ts",
    files: { "rows/index.ts": "" },
    bad: `import { rows } from "./rows";\n`,
    fixed: `import { rows } from "./rows/index.ts";\n`,
  },
  {
    rule: "file-name",
    path: "queueStore.ts",
    bad: `const a = 1;\n`,
    good: `const a = 1;\n`,
    goodPath: "queue-store.ts",
  },
  {
    rule: "file-name",
    path: "queue/utils.ts",
    bad: `const a = 1;\n`,
    good: `const a = 1;\n`,
    goodPath: "queue/claim.ts",
  },
  {
    rule: "file-name",
    path: "queue/queue-claim.ts",
    bad: `const a = 1;\n`,
    good: `const a = 1;\n`,
    goodPath: "pages/[id].ts",
  },
  {
    rule: "file-name",
    path: "queue.spec.ts",
    bad: `const a = 1;\n`,
    good: `const a = 1;\n`,
    goodPath: "queue.test.ts",
  },
  {
    rule: "file-size",
    path: "a.ts",
    bad: "// line\n".repeat(501),
    good: "// line\n".repeat(500),
  },
  {
    rule: "folder-name",
    path: "helpers/a.ts",
    files: { "package.json": manifest },
    bad: `const a = 1;\n`,
    good: `const a = 1;\n`,
    goodPath: "queue/a.ts",
  },
  {
    rule: "folder-name",
    path: "a/b/c/d/e/f.ts",
    files: { "package.json": manifest },
    bad: `const a = 1;\n`,
    good: `const a = 1;\n`,
    goodPath: "a/b/c/d/f.ts",
  },
  {
    rule: "folder-prefix",
    path: "preview-page.ts",
    files: { "preview-size.ts": "", "preview-theme.ts": "" },
    bad: `const a = 1;\n`,
    good: `const a = 1;\n`,
    goodPath: "oauth-page.ts",
  },
  {
    rule: "inert-module",
    path: "a.ts",
    bad: `const port = Deno.env.get("PORT");\n`,
    good:
      `const port = () => Deno.env.get("PORT");\nclass Host {\n  port = Deno.env.get("PORT");\n}\n`,
  },
  {
    rule: "inert-module",
    path: "a.ts",
    bad: `const socket = new WebSocket("wss://demo.test");\n`,
    good: `const port = process.env.PORT;\n`,
    goodPath: "hosts/api.ts",
  },
  {
    rule: "kept-result",
    path: "rows.bench.ts",
    bad:
      `import { bench } from "mitata";\nbench("parse", () => parse(text));\n`,
    good:
      `import { bench } from "mitata";\nbench("load", async () => await load());\n`,
  },
  {
    rule: "kept-result",
    path: "rows.bench.ts",
    bad:
      `import { bench, do_not_optimize } from "mitata";\nbench("get", function* () {\n  yield { 0: () => 1, bench: (key) => index.get(key) };\n});\n`,
    good:
      `import { bench, do_not_optimize } from "mitata";\nbench("get", function* () {\n  yield () => do_not_optimize(index.get(1));\n});\n`,
  },
  {
    rule: "kept-result",
    path: "rows.bench.ts",
    bad:
      `import { bench } from "mitata";\nbench("sum", () => sum(rows));\nfunction sum(list) {\n  return list.length;\n}\n`,
    good:
      `import { bench } from "mitata";\nbench("load", () => load());\nasync function load() {\n  await 1;\n}\n`,
  },
  {
    rule: "name-case",
    path: "a.ts",
    bad: `const max_items = 3;\n`,
    good: `const MAX_ITEMS = 3;\n`,
  },
  {
    rule: "name-case",
    path: "a.ts",
    bad: `const START_PAGE = await load();\n`,
    good: `const startPage = await load();\n`,
  },
  {
    rule: "named-types",
    path: "a.ts",
    bad:
      `import * as storage from "./storage.ts";\nconst open = (store: storage.Store) => storage.open(store);\n`,
    fixed:
      `import * as storage from "./storage.ts";\nimport type { Store } from "./storage.ts";\nconst open = (store: Store) => storage.open(store);\n`,
    good:
      `import * as storage from "./storage.ts";\nconst store = storage.open();\n`,
  },
  {
    rule: "named-types",
    path: "a.ts",
    bad:
      `import * as row from "./row.ts";\nconst read = (text: string): row.RowType => row.RowSchema.parse(text);\n`,
    fixed:
      `import { RowSchema, type RowType } from "./row.ts";\nconst read = (text: string): RowType => RowSchema.parse(text);\n`,
    good:
      `import * as React from "react";\nconst view = (node: React.ReactNode) => node;\n`,
  },
  {
    rule: "named-types",
    path: "a.ts",
    // The name exists, so a person chooses the new one.
    bad:
      `import * as row from "./row.ts";\ninterface Row {}\nconst own = (value: row.Row): Row => value;\n`,
  },
  {
    rule: "namespace-export",
    path: "mod.ts",
    bad: `import * as pool from "./pool.ts";\nexport { pool };\n`,
    fixed: `export * as pool from "./pool.ts";\n`,
    good: `export * as pool from "./pool.ts";\n`,
  },
  {
    // The move lets `first.ts` start before `pool.ts`.
    rule: "namespace-export",
    path: "mod.ts",
    bad:
      `import * as pool from "./pool.ts";\nimport "./first.ts";\nexport { pool };\n`,
    suggested: `import "./first.ts";\nexport * as pool from "./pool.ts";\n`,
  },
  {
    rule: "no-enum",
    path: "a.ts",
    bad: `enum Status {\n  Open,\n}\n`,
    good: `const Status = { Open: "open" } as const;\n`,
  },
  {
    rule: "no-program",
    path: "a.ts",
    bad: `import { spawn } from "node:child_process";\n`,
    good: `import { build } from "tsdown";\n`,
  },
  {
    rule: "task-arguments",
    path: "a.ts",
    bad: `const [name] = Deno.args;\n`,
    good: `const { usage_name } = Arguments.parseSync(env.ambient);\n`,
  },
  {
    rule: "no-skill-import",
    path: "a.ts",
    bad: `export * from "./.agents/skills/example.ts";\n`,
    good: `const path = "./.agents/skills/example.ts";\n`,
  },
  {
    rule: "package-import",
    path: "packages/app/a.ts",
    files: {
      "packages/app/package.json": manifest,
      "packages/db/package.json": JSON.stringify({
        name: "@demo/db",
        exports: { ".": "./mod.ts", "./rows": "./rows.ts" },
      }),
      "packages/db/rows.ts": "",
    },
    bad: `import { rows } from "../db/rows.ts";\n`,
    fixed: `import { rows } from "@demo/db/rows";\n`,
    good: `import { rows } from "@demo/db/rows";\n`,
  },
  {
    rule: "package-url",
    path: "packages/app/a.ts",
    files: {
      "packages/app/package.json": manifest,
      "packages/db/package.json": `{"name":"@demo/db"}`,
    },
    bad: `const file = new URL("../db/rows.sql", import.meta.url);\n`,
    good: `const file = new URL("./rows.sql", import.meta.url);\n`,
  },
  {
    rule: "plain-comments",
    path: "a.ts",
    bad: `// Utilize the pool.\nconst a = 1;\n`,
    fixed: `// Use the pool.\nconst a = 1;\n`,
    good: `// Use the pool.\nconst text = "utilize";\n`,
  },
  {
    rule: "plain-comments",
    path: "a.ts",
    bad: `// One pool \u2014 one owner.\nconst a = 1;\n`,
    good: `const text = "one \u2014 two";\n`,
  },
  {
    rule: "portable-test",
    path: "a.test.ts",
    bad: `import { describe, it } from "@std/testing/bdd";\n`,
    suggested: `import { describe, it } from "node:test";\n`,
    good: `import { test } from "node:test";\n`,
  },
  {
    rule: "portable-test",
    path: "a.test.ts",
    bad: `Deno.test("reads", () => {});\n`,
    suggested: `import { test } from "node:test";\ntest("reads", () => {});\n`,
  },
  {
    rule: "portable-test",
    path: "a.test.ts",
    bad: `import { test } from "bun:test";\n`,
  },
  {
    rule: "portable-test",
    path: "a.test.ts",
    bad: `import { test } from "node:test";\ntest.only("reads", () => {});\n`,
    good: `import { test } from "node:test";\ntest("reads", () => {});\n`,
  },
  {
    rule: "root-import",
    path: "queue/claim/a.ts",
    files: { "package.json": manifest },
    bad: `import { rows } from "../../store/rows.ts";\n`,
    fixed: `import { rows } from "#/store/rows.ts";\n`,
    good: `import { rows } from "./rows.ts";\n`,
  },
  {
    rule: "root-import",
    path: "queue/claim/a.ts",
    files: { "package.json": manifest },
    bad: `import { rows } from "../rows.ts";\n`,
    fixed: `import { rows } from "#/queue/rows.ts";\n`,
  },
  {
    rule: "root-import",
    path: "queue/claim/a.ts",
    // Bun does not read `#/`, so a portable package names its folders.
    files: {
      "package.json": JSON.stringify({
        name: "@demo/portable",
        imports: { "#all/*": "./*", "#store/*": "./store/*" },
      }),
    },
    bad: `import { rows } from "../../store/rows.ts";\n`,
    fixed: `import { rows } from "#store/rows.ts";\n`,
  },
  {
    rule: "root-import",
    path: "queue/claim/a.ts",
    files: { "package.json": `{"name":"@demo/plain"}` },
    bad: `import { rows } from "../../store/rows.ts";\n`,
    good: `import { rows } from "../rows.ts";\n`,
  },
  {
    rule: "schema-name",
    path: "a.ts",
    bad:
      `import { z } from "zod";\nconst row = z.strictObject({ id: z.string() });\n`,
    good: `import { z } from "zod";\nconst row = z.string().parse(value);\n`,
  },
  {
    rule: "schema-name",
    path: "a.ts",
    bad:
      `import { z } from "zod";\nconst day = z.codec(z.string(), z.date(), rules);\n`,
    good:
      `import { z } from "zod";\nconst DayCodec = z.codec(z.string(), z.date(), rules);\n`,
  },
  {
    rule: "schema-name",
    path: "a.ts",
    bad:
      `import { z } from "zod";\nconst RowSchema = z.strictObject({ id: z.string() });\ninterface RowType {\n  id: string;\n}\n`,
    good:
      `import { z } from "zod";\ninterface Row {\n  id: string;\n}\nconst RowSchema: z.ZodType<Row> = z.strictObject({ id: z.string() });\n`,
  },
  {
    rule: "short-name",
    path: "a.ts",
    bad:
      `/** Open it. */\nexport const createDefaultQueueStorageDatabase = 1;\n`,
    good: `/** Open it. */\nexport const createQueueStore = 1;\n`,
  },
  {
    rule: "std-expect",
    path: "a.test.ts",
    bad: `import assert from "node:assert/strict";\n`,
    good: `import { expect } from "@std/expect";\n`,
  },
  {
    rule: "typescript",
    path: "a.js",
    bad: `const a = 1;\n`,
    good: `const a = 1;\n`,
    goodPath: "a.ts",
  },
  {
    rule: "useful-docs",
    path: "a.ts",
    bad: `/** Gets the root. */\nexport function getRoot() {}\n`,
    good:
      `/** Gets the root, without a slash at its end. */\nexport function getRoot() {}\n`,
  },
  ...layout,
  ...traps,
  ...frameworks,
];
