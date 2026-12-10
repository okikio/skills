import { expect } from "@std/expect";
import { describe, it } from "node:test";
import { delimiter, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { checkProject } from "../src/project.ts";
import { ProjectConfigSchema, projectDefaults } from "../src/project_config.ts";

/** These cases isolate ownership, selection and policy from documentation checks. */
const importsOnly = {
  ...projectDefaults("personal"),
  requireExportDocs: false,
};

/** Names and exports deliberately differ from the physical directory names. */
const workspace = {
  "package.json": JSON.stringify({ private: true }),
  "packages/client/package.json": JSON.stringify({ name: "@fixture/client" }),
  "packages/math/package.json": JSON.stringify({
    name: "@fixture/arithmetic",
    types: "./mod.ts",
    exports: { ".": "./mod.ts", "./public": "./public.ts" },
  }),
  "packages/math/mod.ts": "export const value = 1;\n",
  "packages/math/public.ts": "export const value = 2;\n",
};

/** Writes stay inside each disposable repository, including its consumer policy. */
async function write(root: string, path: string, text: string): Promise<void> {
  await Deno.mkdir(dirname(join(root, path)), { recursive: true });
  await Deno.writeTextFile(join(root, path), text);
}

/** Ignore user hooks and signing settings so the fixture controls its Git state. */
async function git(root: string, ...args: string[]): Promise<void> {
  const output = await new Deno.Command("git", {
    cwd: root,
    args: [
      "-c",
      "user.name=Project contract tests",
      "-c",
      "user.email=project-contracts@example.invalid",
      "-c",
      "commit.gpgsign=false",
      "-c",
      "core.hooksPath=/dev/null",
      "-c",
      "core.autocrlf=false",
      ...args,
    ],
    stdout: "piped",
    stderr: "piped",
  }).output();
  if (!output.success) {
    throw new Error(new TextDecoder().decode(output.stderr));
  }
}

/** A committed baseline makes every test exercise real Git selection and cleanup. */
async function repository(
  files: Readonly<Record<string, string>>,
  scenario: (root: string) => Promise<void>,
): Promise<void> {
  const root = await Deno.makeTempDir({ prefix: "skills-project-contract-" });
  try {
    await git(root, "init", "--initial-branch=main");
    await write(
      root,
      ".config/guidance/project.json",
      JSON.stringify(importsOnly),
    );
    for (const [path, text] of Object.entries(files)) {
      await write(root, path, text);
    }
    await git(root, "add", ".");
    await git(root, "commit", "-m", "Contract fixture baseline");
    await scenario(root);
  } finally {
    await Deno.remove(root, { recursive: true });
  }
}

describe("project contract changes", () => {
  it("limits depth and rejects duplicate system names across letter case", () => {
    expect(
      ProjectConfigSchema.safeParse({ ...importsOnly, maxPackageDepth: 5 })
        .success,
    ).toBe(false);
    expect(
      ProjectConfigSchema.safeParse({
        ...importsOnly,
        relatedSystems: [
          { repository: "owner/Utils", contracts: ["Public exports"] },
          { repository: "owner/utils", contracts: ["Published artifacts"] },
        ],
      }).success,
    ).toBe(false);
    expect(projectDefaults("kaiju").maxPackageDepth).toBe(4);
  });

  it("checks package-relative folder depth without counting workspace prefixes", async () => {
    await repository(workspace, async (root) => {
      const allowed = "packages/math/src/browser/pool/cache/state.ts";
      const deep = "packages/math/src/browser/pool/cache/read/state.ts";
      await write(root, allowed, "export const value = 1;\n");
      await write(root, deep, "export const value = 2;\n");
      const report = await checkProject(root, importsOnly);
      expect(report.issues.map(({ path, rule }) => [path, rule])).toEqual([
        [deep, "package-depth"],
      ]);
      const waived = await checkProject(root, {
        ...importsOnly,
        exceptions: [{
          path: deep,
          rule: "package-depth",
          reason: "Framework-controlled route fixture",
        }],
      });
      expect(waived.issues).toEqual([]);
      expect(waived.waived.map(({ path, rule }) => [path, rule])).toEqual([
        [deep, "package-depth"],
      ]);
    });
  });

  it("requires renamed companions to exist beyond the staged index", async () => {
    await repository({
      ...workspace,
      "src/parse.ts": "export const parse = 1;\n",
      "tests/parse.test.ts": "import '../src/parse.ts';\n",
      "bench/parse.bench.ts": "import '../src/parse.ts';\n",
    }, async (root) => {
      await git(root, "mv", "src/parse.ts", "src/decode.ts");
      await git(root, "mv", "tests/parse.test.ts", "tests/decode.test.ts");
      await git(root, "mv", "bench/parse.bench.ts", "bench/decode.bench.ts");
      expect((await checkProject(root, importsOnly)).issues).toEqual([]);
      await Deno.remove(join(root, "tests/decode.test.ts"));
      await Deno.remove(join(root, "bench/decode.bench.ts"));
      const report = await checkProject(root, importsOnly);
      expect(report.issues.map((issue) => issue.rule)).toEqual([
        "rename-companion",
        "rename-companion",
      ]);
      expect(report.issues.every((issue) => issue.path === "src/decode.ts"))
        .toBe(true);
    });
  });

  it("keeps a package-directory import inside its actual owner", async () => {
    await repository({
      ...workspace,
      "package.json": JSON.stringify({ name: "fixture-root", private: true }),
    }, async (root) => {
      const path = "packages/math/nested/main.cts";
      await write(root, path, 'import source = require("..");\n');
      const resolved = ts.resolveModuleName("..", join(root, path), {
        module: ts.ModuleKind.CommonJS,
        moduleResolution: ts.ModuleResolutionKind.Node10,
      }, ts.sys).resolvedModule;
      expect(resolved?.resolvedFileName).toBe(
        join(root, "packages/math/mod.ts"),
      );
      expect((await checkProject(root, importsOnly)).issues).toEqual([]);
    });
  });

  it("protects directory and private-file targets from named and unowned callers", async () => {
    await repository(workspace, async (root) => {
      await write(
        root,
        "packages/client/main.ts",
        'import { value } from "../math";\n',
      );
      await write(root, "main.ts", 'import "./packages/math/mod.ts";\n');
      const report = await checkProject(root, importsOnly);
      expect(report.issues.map((issue) => [issue.path, issue.rule])).toEqual([
        ["main.ts", "workspace-import"],
        ["packages/client/main.ts", "workspace-import"],
      ]);
      expect(
        report.issues.every((issue) =>
          issue.message.includes("@fixture/arithmetic")
        ),
      ).toBe(true);
      expect(report.issues[0].message).toContain("unowned repository source");
    });
  });

  it("rechecks unchanged imports after export changes without widening unrelated rules", async () => {
    const config = projectDefaults("personal");
    await repository({
      ...workspace,
      ".config/guidance/project.json": JSON.stringify(config),
      "packages/client/main.ts": 'import "@fixture/arithmetic/public";\n',
      "legacy.ts": "// Existing source.\n".repeat(501) +
        "export const legacy = 1;\n",
      "vendor/generated.ts": 'import "@fixture/arithmetic/private";\n',
    }, async (root) => {
      await write(
        root,
        "packages/math/package.json",
        JSON.stringify({
          name: "@fixture/arithmetic",
          exports: { ".": "./mod.ts" },
        }),
      );
      const report = await checkProject(root, config);
      expect(report.changed).toEqual(["packages/math/package.json"]);
      expect(report.issues.map((issue) => [issue.path, issue.rule])).toEqual([
        ["packages/client/main.ts", "package-export"],
      ]);
      expect(report.importOnly).toContain("packages/client/main.ts");
      expect(report.importOnly).toContain("legacy.ts");
      expect(report.checked).not.toContain("vendor/generated.ts");
      expect(
        report.notes.some((note) => note.includes("Package manifests changed")),
      )
        .toBe(true);
    });
  });

  it("applies a changed policy to unchanged maintained source", async () => {
    await repository({
      ...workspace,
      "packages/client/main.ts": 'import "@fixture/retired";\n',
      "legacy.ts": "// Existing source.\n".repeat(501),
      "vendor/generated.ts": 'import "@fixture/retired";\n'.repeat(501),
    }, async (root) => {
      const config = { ...importsOnly, forbiddenImports: ["@fixture/retired"] };
      await write(
        root,
        ".config/guidance/project.json",
        JSON.stringify(config),
      );
      const report = await checkProject(root, config);
      expect(report.issues.map((issue) => [issue.path, issue.rule])).toEqual([
        ["legacy.ts", "file-size"],
        ["packages/client/main.ts", "forbidden-import"],
      ]);
      expect(report.importOnly).toEqual([]);
      expect(report.checked).not.toContain("vendor/generated.ts");
      expect(
        report.notes.some((note) =>
          note.includes("Checker configuration changed")
        ),
      )
        .toBe(true);
    });
  });

  it("uses the selected custom policy from a task invoked outside the consumer", async () => {
    await repository({
      ...workspace,
      "policy/checker.json": JSON.stringify(importsOnly),
      "packages/client/main.ts": 'import "@fixture/retired";\n',
    }, async (root) => {
      await write(
        root,
        "policy/checker.json",
        JSON.stringify({
          ...importsOnly,
          forbiddenImports: ["@fixture/retired"],
        }),
      );
      const output = await new Deno.Command(Deno.execPath(), {
        cwd: dirname(root),
        args: [
          "task",
          "--frozen-lockfile",
          "--config",
          fileURLToPath(new URL("../deno.json", import.meta.url)),
          "project:check",
          "--root",
          root,
          "--config",
          "policy/checker.json",
          "--base",
          "HEAD",
        ],
        env: {
          PATH: dirname(Deno.execPath()) + delimiter +
            (Deno.env.get("PATH") ?? ""),
        },
        stdout: "piped",
        stderr: "piped",
      }).output();
      expect(output.code, new TextDecoder().decode(output.stderr)).toBe(1);
      const report = JSON.parse(new TextDecoder().decode(output.stdout));
      expect(report.changed).toEqual(["policy/checker.json"]);
      expect(report.issues.map((issue: { rule: string }) => issue.rule))
        .toEqual([
          "forbidden-import",
        ]);
      expect(
        report.notes.some((note: string) =>
          note.includes("Checker configuration changed (policy/checker.json)")
        ),
      ).toBe(true);
    });
  });

  it("checks the full current policy when its file has no repository history", async () => {
    await repository({
      ...workspace,
      "packages/client/main.ts": 'import "@fixture/retired";\n',
    }, async (root) => {
      const configPath = await Deno.makeTempFile({ prefix: "skills-policy-" });
      try {
        const config = {
          ...importsOnly,
          forbiddenImports: ["@fixture/retired"],
        };
        await Deno.writeTextFile(configPath, JSON.stringify(config));
        const report = await checkProject(root, config, { configPath });
        expect(report.changed).toEqual([]);
        expect(report.issues.map((issue) => issue.rule)).toEqual([
          "forbidden-import",
        ]);
        expect(
          report.notes.some((note) => note.includes("outside this repository")),
        )
          .toBe(true);
      } finally {
        await Deno.remove(configPath);
      }
    });
  });

  it("does not widen a source scan for excluded dependency manifests", async () => {
    await repository({
      ...workspace,
      "vendor/package.json": JSON.stringify({ name: "@fixture/vendor" }),
      "legacy.ts": "// Existing source.\n".repeat(501),
    }, async (root) => {
      await write(
        root,
        "vendor/package.json",
        JSON.stringify({
          name: "@fixture/vendor",
          exports: {},
        }),
      );
      const report = await checkProject(root, importsOnly);
      expect(report.changed).toEqual([]);
      expect(report.checked).toEqual([]);
      expect(report.importOnly).toEqual([]);
      expect(report.issues).toEqual([]);
    });
  });

  it("enforces native package identities without borrowing local export maps", async () => {
    await repository(workspace, async (root) => {
      await write(
        root,
        "packages/client/main.ts",
        [
          'import "@fixture/retired";',
          'import "npm:@fixture/retired";',
          'import "npm:@fixture/retired@1.0.0/parse";',
          'import "jsr:@fixture/retired@2.0.0";',
          'import "npm:@fixture/retired-tools";',
          'import "npm:legacy@3/unsafe/parse";',
          'import "npm:legacy@3/unsafe-tools";',
          'import "npm:literal@1/exact";',
          'import "npm:literal@2/exact";',
          'import "npm:@fixture/arithmetic@2/other-public-path";',
        ].join("\n"),
      );
      const report = await checkProject(root, {
        ...importsOnly,
        forbiddenImports: [
          "@fixture/retired",
          "legacy/unsafe",
          "npm:literal@1/exact",
        ],
      });
      expect(report.issues.map((issue) => [issue.rule, issue.line])).toEqual(
        [1, 2, 3, 4, 6, 8].map((line) => ["forbidden-import", line]),
      );
    });
  });
});
