import type { LintCase } from "../lint_cases.ts";
import { zod } from "./manifests.ts";

/** Rules about data, resources and speed. */
export const data: LintCase[] = [
  {
    rule: "zod-trap",
    path: "query.ts",
    bad: `import { z } from "zod";
export const QuerySchema = z.object({ isOpen: z.coerce.boolean().optional() });
`,
    good: `import { z } from "zod";
export const QuerySchema = z.object({ isOpen: z.stringbool(), page: z.coerce.number(), all: z.boolean() });
`,
  },
  {
    rule: "zod-trap",
    path: "row.ts",
    bad: `import * as z from "zod";
const RowSchema = z.object({ from: z.int(), to: z.int() }).refine((row) => row.from < row.to);
export const FromSchema = RowSchema.pick({ from: true });
`,
    good: `import * as z from "zod";
const RowSchema = z.object({ from: z.int(), to: z.int() });
export const FromSchema = RowSchema.pick({ from: true }).refine((row) => row.from > 0);
export const ListSchema = RowSchema.refine(Boolean).extend({ name: z.string() });
export const near = list.refine(Boolean).pick({ from: true });
`,
  },
  {
    rule: "zod-trap",
    path: "row.ts",
    bad: `import { z } from "zod";
export const EvenSchema = z.number().refine((value) => {
  if (value % 2) throw new Error("Odd.");
  return true;
});
`,
    good: `import { z } from "zod";
export const EvenSchema = z.number().refine((value) => value % 2 === 0);
export const other = rule.refine(() => { throw new Error("Not a schema."); });
`,
  },
  {
    rule: "zod-trap",
    path: "row.ts",
    bad: `import { z } from "zod";
export const TotalsSchema = z.record(z.string().trim(), z.number());
`,
    good: `import { z } from "zod";
export const TotalsSchema = z.record(z.string().min(1), z.string().trim());
`,
  },
  {
    rule: "zod-form",
    path: "person.ts",
    files: zod,
    bad: `import { z } from "zod";
export const EmailSchema = z.string().email("Write an address.").max(200);
`,
    suggested: `import { z } from "zod";
export const EmailSchema = z.email("Write an address.").max(200);
`,
    good: `import { z } from "zod";
export const EmailSchema = z.email();
export const text = person.string().email();
`,
  },
  {
    rule: "zod-form",
    path: "person.ts",
    files: zod,
    bad: `import { z } from "zod";
export const DaySchema = z.string().date();
`,
    fixed: `import { z } from "zod";
export const DaySchema = z.iso.date();
`,
  },
  {
    rule: "zod-form",
    path: "person.ts",
    files: zod,
    bad: `import { z } from "zod";
export const PersonSchema = z.object({
  age: z.int(),
}).strict();
`,
    fixed: `import { z } from "zod";
export const PersonSchema = z.strictObject({
  age: z.int(),
});
`,
  },
  {
    // Zod 3 has no \`z.int\`. With two messages, a person chooses.
    rule: "zod-form",
    path: "person.ts",
    files: zod,
    bad: `import { z } from "zod";
export const AgeSchema = z.number("Write a number.").int("Without a part.");
`,
  },
  {
    rule: "schema-place",
    path: "read.ts",
    bad: `import { z } from "zod";
export function read(value: unknown) {
  return z.object({ name: z.string() }).parse(value);
}
`,
    good: `import { z } from "zod";
const TreeSchema = z.object({ get rows() { return z.array(z.object({ name: z.string() })); } });
export const list = (size: number) => z.object({ rows: z.array(z.string()).max(size) });
export const text = () => z.string();
`,
  },
  {
    rule: "outer-database",
    path: "pay.ts",
    bad: `export const pay = (database: Database) =>
  database.transaction(async (transaction) => {
    await transaction.insert(Payment).values(row);
    await database.insert(Receipt).values(row);
  });
`,
    good: `export class Payments {
  pay = (database: Database) =>
    database.transaction(async (database) => {
      await database.insert(Payment).values(row);
    });
  end = () => database.transaction(() => database.vacuum());
  log = () => database.transaction(async (tx) => { await tx.run({ database: "main" }); audit.database.write(); });
}
`,
  },
  {
    rule: "outer-database",
    path: "pay.ts",
    bad: `export class Payments {
  pay() {
    return this.store.database.transaction(async (tx) => {
      await this.store.database.insert(Receipt).values(tx.row);
    });
  }
}
`,
  },
  {
    rule: "using-escape",
    path: "file.ts",
    bad: `export async function open() {
  await using file = await Deno.open("a.txt");
  return { file };
}
`,
    good: `export async function read() {
  await using file = await Deno.open("a.txt");
  const size = () => file.statSync().size;
  return { size: size(), text: await text(file.readable) };
}
export const open = () => {
  return () => {
    using file = Deno.openSync("a.txt");
    return file.statSync().size;
  };
};
`,
  },
  {
    rule: "using-escape",
    path: "file.ts",
    bad: `export function reader() {
  using file = Deno.openSync("a.txt");
  return () => file.statSync();
}
`,
  },
  {
    rule: "abort-timeout",
    path: "load.ts",
    bad: `export function load(url: string) {
  const controller = new AbortController();
  setTimeout(() => controller.abort(), 5000);
  return fetch(url, { signal: controller.signal });
}
`,
    good: `export function load(url: string) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  const other = new AbortController();
  setTimeout(() => other.abort(), 5000);
  onClose(() => other.abort());
  return [timer, controller.signal, AbortSignal.timeout(5000)];
}
`,
  },
  {
    rule: "kept-format",
    path: "money.ts",
    bad: `const currency = "CAD";
export const money = (cents: number) =>
  new Intl.NumberFormat("en-CA", { style: "currency", currency }).format(cents / 100);
`,
    good: `const format = new Intl.NumberFormat("en-CA");
let later: Intl.DateTimeFormat | undefined;
export const money = (cents: number) => format.format(cents);
export const other = (locale: string) => new Intl.NumberFormat(locale);
export const day = () => (later ??= new Intl.DateTimeFormat("en-CA"));
export const place = () => new Intl.Locale("en-CA");
`,
  },
  {
    rule: "bench-setup",
    path: "sort.bench.ts",
    bad: `import { bench, do_not_optimize } from "mitata";
bench("sort", () => {
  const rows = Array.from({ length: 1000 }, (_, index) => index).reverse();
  do_not_optimize(rows.toSorted());
});
`,
    good: `import { bench, do_not_optimize } from "mitata";
bench("sort", function* () {
  const rows = Array.from({ length: 1000 }, () => Math.random());
  yield () => {
    const sorted = rows.toSorted();
    do_not_optimize(sorted);
  };
});
bench("copy", () => do_not_optimize(structuredClone(rows)));
`,
  },
];
