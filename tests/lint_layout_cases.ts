/** Cases for the rules about layout and choices. `lint_cases.ts` has the others. */
import type { LintCase } from "./lint_cases.ts";

/** Each rule reports `bad`, and accepts `good`. */
export const layout: LintCase[] = [
  {
    rule: "compact",
    path: "a.ts",
    bad: `const page = read(id, {\n  signal,\n  limit: 20,\n});\n`,
    fixed: `const page = read(id, { signal, limit: 20 });\n`,
    good:
      `const page = read(id, {\n  // The first page only.\n  limit: 20,\n});\n`,
  },
  {
    rule: "compact",
    path: "a.ts",
    bad: `const pair = [\n  "a",\n  "b",\n];\n`,
    fixed: `const pair = ["a", "b"];\n`,
    good: `const settings = {\n  port: 80,\n  host: "a",\n  path: "/",\n};\n`,
  },
  {
    rule: "compact",
    path: "a.ts",
    bad: `import {\n  one,\n  two,\n} from "./a.ts";\n`,
    fixed: `import { one, two } from "./a.ts";\n`,
    good:
      `import {\n  aVeryLongImportedNameHere,\n  anotherVeryLongImportedNameToo,\n} from "./a.ts";\n`,
  },
  {
    rule: "compact",
    path: "a.ts",
    bad: `const all = [\n  ...first,\n  ...second,\n];\n`,
    fixed: `const all = [...first, ...second];\n`,
    good: `const all = [...first, ...second];\n`,
  },
  {
    rule: "guard",
    path: "a.ts",
    bad: `function a() {\n  if (done) {\n    return;\n  }\n}\n`,
    fixed: `function a() {\n  if (done) return;\n}\n`,
    good:
      `function a() {\n  if (\n    first || second\n  ) {\n    return;\n  }\n  if (done) {\n    close();\n    return;\n  }\n}\n`,
  },
  {
    rule: "member-access",
    path: "a.ts",
    bad: `class Queue {\n  public size = 0;\n}\n`,
    fixed: `class Queue {\n  size = 0;\n}\n`,
    good: `class Queue {\n  #size = 0;\n  private constructor() {}\n}\n`,
  },
  {
    rule: "member-access",
    path: "a.ts",
    bad: `class Queue {\n  private size = 0;\n}\n`,
  },
  {
    rule: "plain-ternary",
    path: "a.ts",
    bad: `const a = open && !draft ? 1 : 2;\n`,
    good:
      `const a = event.owner?.id === user ? 1 : 2;\nconst b = isOpen(event) ? 1 : 2;\nconst c = index % 2 === 0 ? 1 : 2;\n`,
  },
  {
    rule: "plain-ternary",
    path: "a.ts",
    bad: `const a = failed ? 1 : done ? 2 : 3;\n`,
    good: `const a = !failed ? 1 : 2;\n`,
  },
  {
    rule: "every-row",
    path: "events.ts",
    bad: `await this.database.delete(Event).returning({ id: Event.id });\n`,
    good:
      `await database.delete(Event).where(eq(Event.id, id));\nconst seen = new Set();\nseen.delete(id);\nheaders.delete(Cookie);\n`,
  },
  {
    rule: "every-row",
    path: "events.ts",
    bad:
      `await transaction.update(Event).set({ where: "Rome" }).returning();\n`,
    good:
      `// Every row: a new key ends each session.\nawait transaction.update(Session).set({ endedAt });\n`,
  },
  {
    rule: "raw-sql",
    path: "events.ts",
    bad:
      `const find = (id) => database.execute(sql\`select * from event where id = \${sql\`\${id}\`}\`);\n`,
    good:
      `/** Only raw SQL can do this: Drizzle has no full-text search. */\nconst has = (words) => sql\`search @@ \${words}\`;\nfunction total() {\n  // Only raw SQL can do this: Drizzle has no window functions.\n  return sql\`count(*) over ()\`;\n}\n`,
  },
  {
    rule: "raw-sql",
    path: "events.ts",
    bad: `await transaction\`delete from event\`;\n`,
    good:
      `const Event = pgTable("event", {}, (t) => [check("paid", sql\`\${t.amount} > 0\`)]);\n`,
  },
  {
    rule: "handler-pair",
    path: "pay.handler.ts",
    bad: `const a = 1;\n`,
    good: `const a = 1;\n`,
    goodPath: "open.handler.ts",
    files: { "open.definition.ts": `const a = 1;\n` },
  },
  {
    rule: "one-operation",
    path: "send.definition.ts",
    bad: "job.define(a);\njob.define(b);\n",
    good: "job.define(a);\nother.define(b);\n",
  },
  {
    rule: "one-operation",
    path: "send.handler.ts",
    bad: "endpoint.post(a);\n",
    good: "job.handler(a);\n",
  },
  {
    rule: "one-operation",
    path: "read.handler.ts",
    bad: 'job.handler(read);\nendpoint["handle"](write);\n',
    good: "job.handler(read);\n// endpoint.handle(write);\n",
  },
  {
    rule: "one-operation",
    path: "read.definition.ts",
    bad: "job.handler(read);\n",
    goodPath: "read.definition.test.ts",
    good: "job.define(read);\njob.handler(read);\n",
  },
  {
    rule: "plain-bench",
    path: "rows.bench.ts",
    bad:
      'import { bench as measure } from "mitata";\nfor (const n of sizes) measure("rows", () => load(n));\n',
    good:
      'import { bench } from "mitata";\nbench("rows", () => { for (const row of rows) read(row); });\n',
  },
  {
    rule: "plain-bench",
    path: "save.bench.ts",
    bad: 'import { bench } from "mitata";\nif (ready) bench("save", save);\n',
    good: 'import { bench } from "other";\nif (ready) bench("save", save);\n',
  },
  {
    rule: "plain-bench",
    path: "select.bench.ts",
    bad:
      'import * as m from "npm:mitata@1";\nsizes.forEach(n => m.bench("read", () => read(n)));\n',
    good:
      'import * as m from "mitata";\nm.bench("read", () => sizes.map(read));\n',
  },
  {
    rule: "plain-bench",
    path: "choice.bench.ts",
    bad: 'import { bench } from "mitata";\nready && bench("read", read);\n',
    good:
      'import { bench } from "mitata";\nbench("read", () => ready && read());\n',
  },
  {
    rule: "hover-only",
    path: "menu.tsx",
    bad: '<button className="opacity-0 group-hover:opacity-100" />;\n',
    good:
      '<button className="opacity-0 group-hover:opacity-100 focus:opacity-100 touch:opacity-100" />;\n',
  },
  {
    // Nobody can use a decoration, so only a mouse may show it.
    rule: "hover-only",
    path: "edge.tsx",
    bad: '<a href="#row" class="invisible hover:visible" />;\n',
    good:
      '<span aria-hidden="true" class="opacity-0 group-hover/edge:opacity-100" />;\n',
  },
  {
    rule: "hover-only",
    path: "tools.tsx",
    bad: "<div class={`invisible group-hover:visible ${size}`} />;\n",
    good: "<div class={`hidden${suffix} group-hover:flex`} />;\n",
  },
  {
    rule: "hover-only",
    path: "row.tsx",
    bad: '<div class="hidden group-hover:flex group-focus-within:flex" />;\n',
    good:
      '<div class="hidden group-hover:flex group-focus-within:flex pointer-coarse:flex" />;\n',
  },
  {
    rule: "hover-only",
    path: "edit.tsx",
    bad:
      '<button className="opacity-0 hover:opacity-100 touch:opacity-100" />;\n',
    good: '<button title="opacity-0 hover:opacity-100" className={style} />;\n',
  },
];
