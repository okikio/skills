import { expect } from "@std/expect";
import { dirname, join } from "node:path";
import { describe, it } from "node:test";
import { checkProject } from "../src/project.ts";
import { ProjectConfigSchema, projectDefaults } from "../src/project_config.ts";
import { git } from "./installation_fixture.ts";

/** Keep these cases focused on structure and literal module specifiers. */
const policy = { ...projectDefaults("personal"), requireExportDocs: false };

/** Write fixture paths relative to a disposable repository. */
async function write(root: string, path: string, text: string): Promise<void> {
  await Deno.mkdir(dirname(join(root, path)), { recursive: true });
  await Deno.writeTextFile(join(root, path), text);
}

/** A named root, a single-letter package and a dual-manifest package compete for ownership. */
async function workspace(test: (root: string) => Promise<void>): Promise<void> {
  const root = await Deno.makeTempDir({ prefix: "structure-" });
  try {
    await git(root, "init", "--initial-branch=main");
    await write(root, "package.json", '{"name":"root"}');
    await write(root, ".gitignore", "ignored.json\n");
    await write(root, "docs/ownership.md", "# Owners\n");
    await write(root, "a/package.json", '{"name":"@fixture/app"}');
    await write(root, "a/deno.json", '{"name":"@fixture/web"}');
    await write(
      root,
      "lib/package.json",
      JSON.stringify({
        name: "@fixture/library",
        exports: {
          ".": "./mod.ts",
          "./parse": "./src/parse.ts",
          "./other": "./src/shared.ts",
          "./shared": "./src/shared.ts",
          "./conditional": { import: "./src/conditional.ts" },
        },
      }),
    );
    await write(root, "lib/src/parse.ts", "export const parse = 1;\n");
    await git(root, "add", ".");
    await git(root, "commit", "-m", "Record workspace ownership");
    await test(root);
  } finally {
    await Deno.remove(root, { recursive: true });
  }
}

describe("project structure", () => {
  it("checks each script segment only when the project selects a style", async () => {
    await workspace(async (root) => {
      await write(root, "a/read-data.test.ts", "");
      await write(root, "a/read_data.d.ts", "");
      await write(root, "a/read.Mixed.tsx", "");
      await write(root, "vendor/IgnoreMe.ts", "");
      expect((await checkProject(root, policy)).issues).toEqual([]);
      const kebab = await checkProject(root, {
        ...policy,
        scriptNaming: "kebab-case",
      });
      expect(kebab.issues.map(({ path, rule }) => [path, rule])).toEqual([
        ["a/read.Mixed.tsx", "file-name"],
        ["a/read_data.d.ts", "file-name"],
      ]);
      const snake = await checkProject(root, {
        ...policy,
        scriptNaming: "snake_case",
      });
      expect(snake.issues.map(({ path }) => path)).toEqual([
        "a/read-data.test.ts",
        "a/read.Mixed.tsx",
      ]);
    });
  });

  it("checks required text in a clean tree and after staged or unstaged deletion", async () => {
    await workspace(async (root) => {
      const path = "docs/ownership.md";
      const config = { ...policy, requiredFiles: [path, "a/deno.json"] };
      expect((await checkProject(root, config)).issues).toEqual([]);
      await Deno.remove(join(root, path));
      expect(
        (await checkProject(root, config)).issues.map((issue) => issue.path),
      ).toEqual([path]);
      await git(root, "add", "-u");
      await write(root, "ignored.json", "{}");
      const missing = await checkProject(root, {
        ...policy,
        requiredFiles: [path, "ignored.json"],
      });
      expect(missing.issues.map((issue) => [issue.path, issue.rule])).toEqual([
        [path, "required-file"],
        ["ignored.json", "required-file"],
      ]);
      await write(root, path, "# New owners\n");
      expect((await checkProject(root, config)).issues).toEqual([]);
    });
  });

  it("checks output directories by longest suffix without decoding binaries", async () => {
    await workspace(async (root) => {
      const config = {
        ...policy,
        artifacts: [
          { suffix: ".bin", directory: "assets" },
          { suffix: ".generated.bin", directory: "generated" },
          { suffix: ".generated.ts", directory: "generated" },
        ],
      };
      const path = "assets-extra/data.bin";
      await write(root, path, "data");
      await write(root, "assets/wrong.generated.bin", "data");
      await write(root, "generated/v1/result.generated.bin", "data");
      await Deno.writeFile(join(root, path), new Uint8Array([255]));
      await write(
        root,
        "generated/unsafe.generated.ts",
        'import "../lib/src/parse.ts";',
      );
      const misplaced = await checkProject(root, config);
      expect(misplaced.issues.map((issue) => [issue.path, issue.rule])).toEqual(
        [
          [path, "artifact-location"],
          ["assets/wrong.generated.bin", "artifact-location"],
          ["generated/unsafe.generated.ts", "workspace-import"],
        ],
      );
      await git(root, "add", ".");
      await git(root, "commit", "-m", "Record generated artifacts");
      await Deno.remove(join(root, path));
      await write(
        root,
        ".config/guidance/project.json",
        JSON.stringify(config),
      );
      const updated = await checkProject(root, config);
      expect(updated.issues.map((issue) => issue.path)).toEqual([
        "assets/wrong.generated.bin",
        "generated/unsafe.generated.ts",
      ]);
    });
  });

  it("waives only the selected rule and file for each structural exception", async () => {
    await workspace(async (root) => {
      const path = "a/Bad.generated.ts";
      await write(root, path, 'import "legacy";');
      await write(root, "a/Other.generated.ts", "");
      const reason = "Migrating this reviewed fixture";
      const report = await checkProject(root, {
        ...policy,
        scriptNaming: "snake_case",
        requiredFiles: ["review.md"],
        artifacts: [{ suffix: ".generated.ts", directory: "generated" }],
        forbiddenDependencies: [{ from: "@fixture/web", to: "legacy" }],
        exceptions: [
          { path, reason, rule: "file-name" },
          { path, reason, rule: "artifact-location" },
          { path, reason, rule: "forbidden-import" },
          { path: "review.md", reason, rule: "required-file" },
        ],
      });
      expect(report.waived.map(({ rule }) => rule)).toEqual([
        "required-file",
        "artifact-location",
        "file-name",
        "forbidden-import",
      ]);
      expect(report.issues.map(({ path, rule }) => [path, rule])).toEqual([
        ["a/Other.generated.ts", "artifact-location"],
        ["a/Other.generated.ts", "file-name"],
      ]);
    });
  });

  it("keeps one-letter package directories ahead of the root in any Git order", async () => {
    await workspace(async (root) => {
      await write(root, "z/package.json", '{"name":"@fixture/last"}');
      await write(
        root,
        "z/main.ts",
        'import "../../outside.ts";\nimport "../main.ts";',
      );
      const report = await checkProject(root, policy);
      expect(report.issues.map(({ rule, line }) => [rule, line])).toEqual([
        ["workspace-import", 2],
      ]);
      expect(report.issues[0].message).toContain("@fixture/last");
    });
  });

  it("limits prohibitions to the configured owner, including its alternate manifest name", async () => {
    await workspace(async (root) => {
      const config = {
        ...policy,
        forbiddenDependencies: [{
          from: "@fixture/web",
          to: "@fixture/library",
        }],
      };
      const path = "a/tests/main.test.ts";
      const text = [
        'import type { Value } from "@fixture/library";',
        'export * from "jsr:@fixture/library@2/parse";',
        'await import("npm:@fixture/library@1");',
        'import "@fixture/library-tools";',
      ].join("\n");
      await write(root, path, text);
      await write(root, "main.ts", text);
      await write(root, "a/main.ts", 'import "./tests/main.test.ts";');
      const report = await checkProject(root, config);
      expect(report.issues.map((issue) => [issue.path, issue.rule, issue.line]))
        .toEqual(
          [1, 2, 3].map((line) => [path, "forbidden-import", line]),
        );
      await expect(checkProject(root, {
        ...policy,
        forbiddenDependencies: [{ from: "a", to: "@fixture/library" }],
      })).rejects.toThrow("Unknown forbiddenDependencies owner");
    });
  });

  it("suggests only unique, unconditional public imports and never edits a caller", async () => {
    await workspace(async (root) => {
      const path = "a/main.ts";
      const text = [
        'import "../lib/mod.ts";',
        'import "../lib/src/parse.ts";',
        'import "../lib/src/parse.ts?raw";',
        'import "../lib/src/shared.ts";',
        'import "../lib/src/conditional.ts";',
        'import "../lib/src/private.ts";',
      ].join("\n");
      await write(root, path, text);
      const report = await checkProject(root, policy);
      expect(report.issues.map((issue) => issue.rule)).toEqual(
        Array(6).fill("workspace-import"),
      );
      expect(report.issues[0].message).toContain('import "@fixture/library"');
      expect(report.issues[1].message).toContain(
        'import "@fixture/library/parse"',
      );
      for (const issue of report.issues.slice(2)) {
        expect(issue.message).toContain("Choose a declared package export");
      }
      expect(await Deno.readTextFile(join(root, path))).toBe(text);
    });
  });

  it("keeps a prohibited relationship visible even when a relative import is waived", async () => {
    await workspace(async (root) => {
      const path = "a/example.ts";
      await write(root, path, 'import "../lib/src/parse.ts";');
      const exception = {
        path,
        rule: "workspace-import" as const,
        reason: "Fixture for the migration",
        expiresOn: "9999-12-31",
      };
      const report = await checkProject(root, {
        ...policy,
        forbiddenDependencies: [{
          from: "@fixture/app",
          to: "@fixture/library/parse",
        }],
        exceptions: [exception],
      });
      expect(report.issues.map((issue) => issue.rule)).toEqual([
        "forbidden-import",
      ]);
      expect(report.waived).toHaveLength(1);
      expect(report.waived[0].expiresOn).toBe(exception.expiresOn);
      expect(report.waived[0].message).toContain("Remove this dependency");
    });
  });

  it("expires exact waivers on their UTC date even with an empty diff", async () => {
    await workspace(async (root) => {
      const path = "a/BadName.ts";
      const waiver = {
        path,
        rule: "file-name" as const,
        reason: "Loader requires fixed case",
        expiresOn: new Date().toISOString().slice(0, 10),
      };
      const config = ProjectConfigSchema.parse({
        ...policy,
        scriptNaming: "kebab-case",
        exceptions: [waiver],
      });
      expect((await checkProject(root, config)).issues.map(({ rule }) => rule))
        .toEqual(["expired-exception"]);
      await write(root, path, "");
      const report = await checkProject(root, config);
      expect(report.issues.map(({ rule }) => rule)).toEqual([
        "expired-exception",
        "file-name",
      ]);
      expect(report.waived).toEqual([]);
    });
  });

  it("rejects invalid dates, waivers for expiry, ambiguous suffixes and escaping paths", () => {
    const waiver = {
      path: "a.ts",
      rule: "file-name",
      reason: "Legacy loader constraint",
    };
    const artifact = { suffix: ".map", directory: "maps" };
    for (
      const extra of [
        { exceptions: [{ ...waiver, expiresOn: "2026-02-29" }] },
        { exceptions: [{ ...waiver, rule: "expired-exception" }] },
        { artifacts: [artifact, { ...artifact, directory: "dist" }] },
        { artifacts: [{ ...artifact, directory: "../maps" }] },
        { requiredFiles: ["../deno.json"] },
      ]
    ) {
      expect(ProjectConfigSchema.safeParse({ ...policy, ...extra }).success)
        .toBe(false);
    }
  });
});
