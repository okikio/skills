/** Run the structure checker on small repositories with one defect each. */
import { dirname, join } from "node:path";
import { test } from "node:test";
import { expect } from "@std/expect";
import { check, checkIslands, fix } from "@okikio/engineering-lint/structure";

/** A repository that every rule accepts. Each test replaces a few files. */
const clean = {
  "package.json":
    `{\n  "name": "demo",\n  "private": true,\n  "type": "module"\n}\n`,
  "pnpm-workspace.yaml":
    "packages:\n  - packages/*\ncatalog:\n  zod: 4.6.6\ncatalogs:\n  tools:\n    tsdown: 1.0.0\n",
  "packages/app/package.json": `{
  "name": "@demo/app",
  "private": true,
  "type": "module",
  "exports": { ".": "./mod.ts" },
  "dependencies": {
    "@demo/db": "workspace:*",
    "zod": "catalog:"
  },
  "devDependencies": { "tsdown": "catalog:tools" }
}
`,
  "packages/app/mod.ts": "",
  "packages/db/package.json":
    `{ "name": "@demo/db", "private": true, "type": "module" }\n`,
  "mise.toml":
    '[tools]\nnode = "26.15.1"\n\n[tasks.build]\nrun = "tsdown"\nsources = ["packages/**"]\noutputs = ["dist/**"]\n',
  // It shows every failure, so it cannot stop at the first one.
  ".mise/tasks/lint":
    '#!/usr/bin/env bash\n#MISE description="Lint"\nset -uo pipefail\nfailed=0\ntypos || failed=1\nlychee . || failed=1\nexit "$failed"\n',
  ".mise/tasks/test":
    '#!/usr/bin/env bash\n#MISE description="Run the tests"\nset -euo pipefail\nmise run build\nnode --test "packages/**/*.test.ts"\n',
  ".github/workflows/ci.yml":
    "on: push\npermissions:\n  contents: read\njobs:\n  test:\n    runs-on: ubuntu-26.04\n    timeout-minutes: 10\n    steps:\n      - run: mise run test\n",
};

/** Write a repository, and remove it at the end of the test. */
async function repository(files: Record<string, string> = {}) {
  const root = await Deno.makeTempDir();
  for (const [path, text] of Object.entries({ ...clean, ...files })) {
    const file = join(root, path);
    await Deno.mkdir(dirname(file), { recursive: true });
    await Deno.writeTextFile(file, text, {
      mode: path.includes("/tasks/") ? 0o755 : 0o644,
    });
  }
  return {
    root,
    [Symbol.asyncDispose]: () => Deno.remove(root, { recursive: true }),
  };
}

/** One defect: the files that make it, and the finding that names it. */
interface Defect {
  rule: string;
  at: string;
  files: Record<string, string>;
}

const app = clean["packages/app/package.json"];
const defects: Defect[] = [
  {
    rule: "valid-file",
    at: "mise.toml:1",
    files: { "mise.toml": "[tools\n" },
  },
  {
    rule: "catalog",
    at: "packages/app/package.json:8",
    files: { "packages/app/package.json": app.replace('catalog:"', '^4.0.0"') },
  },
  {
    rule: "workspace-version",
    at: "packages/app/package.json:7",
    files: {
      "packages/app/package.json": app.replace("workspace:*", "^1.0.0"),
    },
  },
  {
    rule: "catalog-unused",
    at: "pnpm-workspace.yaml:5",
    files: {
      "pnpm-workspace.yaml": clean["pnpm-workspace.yaml"].replace(
        "  zod: 4.6.6\n",
        "  zod: 4.6.6\n  hono: 4.0.0\n",
      ),
    },
  },
  {
    rule: "deno-npm",
    at: "packages/app/deno.jsonc:2",
    files: {
      "packages/app/deno.jsonc":
        '{ "imports": {\n  "zod": "npm:zod@4.6.6",\n  "zod/part": "npm:zod@4.6.6/part"\n} }\n',
    },
  },
  {
    rule: "es-module",
    at: "packages/db/package.json:1",
    files: {
      "packages/db/package.json": `{ "name": "@demo/db", "private": true }\n`,
    },
  },
  {
    rule: "private-root",
    at: "package.json:1",
    files: { "package.json": `{ "name": "demo", "type": "module" }\n` },
  },
  {
    rule: "export-file",
    at: "packages/app/package.json:5",
    files: {
      "packages/app/package.json": app.replace("./mod.ts", "./main.ts"),
    },
  },
  {
    rule: "export-order",
    at: "packages/app/package.json:5",
    files: {
      "packages/app/package.json": app.replace(
        '"./mod.ts"',
        '{ "import": "./mod.ts", "types": "./mod.ts" }',
      ),
    },
  },
  {
    rule: "publish-fields",
    at: "packages/db/package.json:1",
    files: {
      "packages/db/package.json": `{ "name": "@demo/db", "type": "module" }\n`,
    },
  },
  {
    rule: "one-mise-config",
    at: "packages/app/mise.toml:1",
    files: { "packages/app/mise.toml": '[tools]\nnode = "24"\n' },
  },
  {
    rule: "tool-version",
    at: "mise.toml:2",
    files: { "mise.toml": '[tools]\nnode = "latest"\n' },
  },
  {
    rule: "task-file",
    at: ".mise/tasks/test:1",
    files: {
      ".mise/tasks/test": clean[".mise/tasks/test"].replace(
        "set -euo pipefail\n",
        "",
      ),
    },
  },
  {
    rule: "task-cache",
    at: "mise.toml:1",
    files: {
      "mise.toml": '[tasks.build]\nrun = "tsdown"\noutputs = ["dist/**"]\n',
    },
  },
  {
    rule: "glob",
    at: ".mise/tasks/test:5",
    files: {
      ".mise/tasks/test": clean[".mise/tasks/test"].replace(
        "packages/**/*.test.ts",
        "packages/app/rows.test.ts",
      ),
    },
  },
  {
    rule: "own-action",
    at: ".github/actions/setup/action.yml:1",
    files: { ".github/actions/setup/action.yml": "name: setup\n" },
  },
  {
    rule: "job-timeout",
    at: ".github/workflows/ci.yml:5",
    files: {
      ".github/workflows/ci.yml": clean[".github/workflows/ci.yml"].replace(
        "    timeout-minutes: 10\n",
        "",
      ),
    },
  },
  {
    rule: "workflow-permissions",
    at: ".github/workflows/ci.yml:1",
    files: {
      ".github/workflows/ci.yml": clean[".github/workflows/ci.yml"].replace(
        "permissions:\n  contents: read\n",
        "",
      ),
    },
  },
  {
    rule: "bench-types",
    at: "tsconfig.json:1",
    files: {
      "tsconfig.json": '{ "include": ["packages"], "exclude": ["dist"] }\n',
      "packages/app/rows.bench.ts": "",
    },
  },
];

test("the structure checker accepts a clean repository", async () => {
  await using project = await repository();
  expect(check(project.root)).toEqual([]);
});

test("the structure checker names each defect at its place", async (t) => {
  for (const { rule, at, files } of defects) {
    await t.test(rule, async () => {
      await using project = await repository(files);
      expect(
        check(project.root).map((found) =>
          `${found.rule} ${found.path}:${found.line}`
        ),
      ).toEqual([`${rule} ${at}`]);
      expect(check(project.root, { off: [rule] })).toEqual([]);
    });
  }
});

test("a repair keeps the text around it, and leaves decisions to a person", async () => {
  await using project = await repository({
    "packages/app/package.json": app.replace("workspace:*", "^1.0.0")
      .replace('"catalog:"', '"4.6.6"').replace("catalog:tools", "^2.0.0"),
    "packages/db/package.json":
      `{\n\t"name": "@demo/db",\n\t"private": true\n}\n`,
  });
  // The catalog has another tsdown, so a person decides which version is right.
  expect(fix(project.root).map(({ rule }) => rule)).toEqual([
    "catalog",
    "catalog-unused",
  ].sort());
  expect(
    await Deno.readTextFile(join(project.root, "packages/app/package.json")),
  ).toBe(app.replace("catalog:tools", "^2.0.0"));
  expect(
    await Deno.readTextFile(join(project.root, "packages/db/package.json")),
  ).toBe(
    `{\n\t"name": "@demo/db",\n\t"private": true,\n\t"type": "module"\n}\n`,
  );
});

const script = `import Panel from "./Panel.tsx";
import Card from "./Card.astro";
const save = () => {};
const rows = ["é", "😀"];`;

/** One template with one wrong line, the sixth of its file. */
const templates = [
  ["island-directive", `<Panel client:only><p slot="fallback">…</p></Panel>`],
  ["island-directive", `<Card client:load />`],
  ["island-directive", `<Panel server:defer />`],
  ["island-fallback", `<Panel client:only="react" />`],
  ["island-fallback", `<Card server:defer />`],
  ["island-list", `{rows.map((row) => <Panel client:load row={row} />)}`],
  ["island-props", `<Panel client:load onSave={save} />`],
  ["island-props", `<Panel client:load actions={{ save: () => 1 }} />`],
  ["island-content", `<p set:html={rows[0]}>é</p>`],
  ["island-content", `<p set:html={rows[0]} set:text={rows[1]} />`],
] as const;

test("the structure checker reads the islands of a template", async (t) => {
  for (const [index, [rule, line]] of templates.entries()) {
    await t.test(`${rule} ${index}`, async () => {
      await using project = await repository({
        "packages/app/page.astro": `---\n${script}\n---\n${line}\n`,
      });
      const found = await checkIslands(project.root);
      expect(found.map((item) => `${item.rule} ${item.path}:${item.line}`))
        .toEqual([`${rule} packages/app/page.astro:7`]);
      expect(await checkIslands(project.root, { off: [rule] })).toEqual([]);
    });
  }
});

test("the structure checker accepts islands that are right", async () => {
  await using project = await repository({
    "packages/app/page.astro": `---
${script}
---
<!-- <Card client:load /> -->
<Panel client:visible={{ rootMargin: "200px" }} rows={rows} />
<Panel client:only="react"><p slot="fallback">Loading…</p></Panel>
<Card server:defer><p slot="fallback">Loading…</p></Card>
{rows.map((row) => <Card row={row} onSave={save} />)}
<p set:html={rows[0]} />
<script>document.querySelector("p")?.addEventListener("click", () => {});</script>
`,
  });
  expect(await checkIslands(project.root)).toEqual([]);
});
