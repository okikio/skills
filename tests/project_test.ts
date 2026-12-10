import { expect } from "@std/expect";
import { describe, it } from "node:test";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { checkProject } from "../src/project.ts";
import { ProjectConfigSchema, projectDefaults } from "../src/project_config.ts";
import { projectChanges, projectText } from "../src/project_git.ts";

/** Import-focused cases leave documentation to its separate public-contract case. */
const importsOnly = {
  ...projectDefaults("personal"),
  requireExportDocs: false,
};

/** Fixture writes create only paths owned by the disposable repository. */
async function write(root: string, path: string, text: string): Promise<void> {
  await Deno.mkdir(dirname(join(root, path)), { recursive: true });
  await Deno.writeTextFile(join(root, path), text);
}

/** Keep author identity, hooks and line-ending policy independent of user config. */
async function git(root: string, ...args: string[]): Promise<string> {
  const output = await new Deno.Command("git", {
    cwd: root,
    args: [
      "-c",
      "user.name=Project tests",
      "-c",
      "user.email=project-tests@example.invalid",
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
  return new TextDecoder().decode(output.stdout).trim();
}

/** Each scenario receives a committed baseline and owns cleanup even after failure. */
async function repository(
  files: Readonly<Record<string, string>>,
  scenario: (root: string) => Promise<void>,
): Promise<void> {
  const root = await Deno.makeTempDir({ prefix: "skills-project-" });
  try {
    await git(root, "init", "--initial-branch=main");
    for (const [path, text] of Object.entries(files)) {
      await write(root, path, text);
    }
    await git(root, "add", ".");
    await git(root, "commit", "--allow-empty", "-m", "Fixture baseline");
    await scenario(root);
  } finally {
    await Deno.remove(root, { recursive: true });
  }
}

/** Real manifest names and exports deliberately differ from their folder names. */
const workspace = {
  "package.json": JSON.stringify({ name: "fixture-root", private: true }),
  "packages/consumer/package.json": JSON.stringify({ name: "@fixture/client" }),
  "packages/owner/package.json": JSON.stringify({
    name: "@fixture/math",
    exports: {
      ".": "./mod.ts",
      "./sum": "./sum.ts",
      "./feature/*": "./feature/*.ts",
      "./feature/private/*": null,
      "./blocked": null,
      "./empty": {},
      "./unavailable": { import: null, default: [null] },
    },
  }),
  "packages/owner/mod.ts": "export const answer = 42;\n",
  "packages/owner/sum.ts": "export const sum = 3;\n",
  "packages/worker/deno.jsonc":
    '{\n// Native Deno owner.\n"name":"@fixture/worker","exports":{".":"./mod.ts","./task":"./task.ts"}}',
  "packages/worker/task.ts": "export const task = 1;\n",
};

/** Exercise the actual CLI, including config loading and process exit status. */
async function cli(
  root: string,
  args: string[] = [],
): Promise<Deno.CommandOutput> {
  const parserEnvironment = [
    "TSC_WATCHFILE",
    "TSC_NONPOLLING_WATCHER",
    "TSC_WATCHDIRECTORY",
    "NODE_INSPECTOR_IPC",
    "VSCODE_INSPECTOR_OPTIONS",
    "NODE_ENV",
    ...["POLLINGINTERVAL", "POLLINGCHUNKSIZE", "UNCHANGEDPOLLTHRESHOLDS"]
      .flatMap((name) =>
        ["LOW", "MEDIUM", "HIGH"].map((level) => `TSC_WATCH_${name}_${level}`)
      ),
  ].join(",");
  return await new Deno.Command(Deno.execPath(), {
    args: [
      "run",
      "--cached-only",
      "--allow-read",
      "--allow-run=git",
      `--allow-env=${parserEnvironment}`,
      "--config",
      fileURLToPath(new URL("../deno.json", import.meta.url)),
      fileURLToPath(new URL("../scripts/check_project.ts", import.meta.url)),
      "--root",
      root,
      ...args,
    ],
    stdout: "piped",
    stderr: "piped",
  }).output();
}

describe("consumer project standards", () => {
  it("rejects cross-owner imports in every supported module syntax", async () => {
    await repository(workspace, async (root) => {
      await write(
        root,
        "packages/consumer/main.ts",
        [
          'import { answer } from "../owner/mod.ts";',
          'import type { Value } from "../owner/mod.ts";',
          'type Loaded = import("../owner/mod.ts").Value;',
          'const load = () => import("../owner/mod.ts");',
          "const template = () => import(`../owner/mod.ts`);",
          'export { answer } from "../owner/mod.ts";',
          'export type { Value } from "../owner/mod.ts";',
          'import dependency = require("../owner/mod.ts");',
        ].join("\n"),
      );
      const report = await checkProject(root, importsOnly);
      expect(report.issues.map((issue) => [issue.rule, issue.line])).toEqual(
        Array.from(
          { length: 8 },
          (_, index) => ["workspace-import", index + 1],
        ),
      );
      expect(
        report.issues.every((issue) =>
          issue.message.includes("@fixture/client") &&
          issue.message.includes("@fixture/math")
        ),
      ).toBe(true);
    });
  });

  it("accepts local paths and declared npm or Deno package exports", async () => {
    await repository(workspace, async (root) => {
      await write(
        root,
        "packages/consumer/nested/main.ts",
        [
          'import "../local.ts";',
          'import "@fixture/math";',
          'import "@fixture/math/sum";',
          'import "@fixture/math/feature/public";',
          'import "@fixture/worker/task";',
          'export { sum } from "@fixture/math/sum";',
        ].join("\n"),
      );
      expect((await checkProject(root, importsOnly)).issues).toEqual([]);
    });
  });

  it("rejects missing, blocked and impossible export targets", async () => {
    await repository(workspace, async (root) => {
      const subpaths = [
        "missing",
        "blocked",
        "feature/private/key",
        "empty",
        "unavailable",
      ];
      await write(
        root,
        "packages/consumer/main.ts",
        subpaths.map((name) => `import "@fixture/math/${name}";`).join("\n"),
      );
      const report = await checkProject(root, importsOnly);
      expect(report.issues.map((issue) => issue.rule)).toEqual(
        subpaths.map(() => "package-export"),
      );
      for (const subpath of subpaths) {
        expect(
          report.issues.some((issue) => issue.message.includes(`./${subpath}`)),
        ).toBe(true);
      }
    });
  });

  it("does not treat comments and ordinary strings as imports", async () => {
    await repository(workspace, async (root) => {
      await write(
        root,
        "packages/consumer/notes.ts",
        [
          '// import "../owner/mod.ts";',
          '/* export * from "../owner/mod.ts"; */',
          "const example = 'import(\"../owner/mod.ts\")';",
          'const template = `export * from "../owner/mod.ts"`;',
        ].join("\n"),
      );
      expect((await checkProject(root, importsOnly)).issues).toEqual([]);
    });
  });

  it("applies forbidden packages by exact package or subpath segment", async () => {
    await repository(workspace, async (root) => {
      await write(
        root,
        "packages/consumer/main.ts",
        [
          'import "@other/retired";',
          'import "@other/retired/parse";',
          'import "@other/retired-tools";',
        ].join("\n"),
      );
      const report = await checkProject(root, {
        ...importsOnly,
        forbiddenImports: ["@other/retired"],
      });
      expect(report.issues.map((issue) => issue.line)).toEqual([1, 2]);
    });
  });

  it("keeps separate npm and Deno names for a shared owner", async () => {
    await repository({
      ...workspace,
      "packages/owner/deno.json": JSON.stringify({
        name: "@deno/arithmetic",
        exports: { "./add": "./sum.ts" },
      }),
    }, async (root) => {
      await write(
        root,
        "packages/consumer/main.ts",
        [
          'import "@fixture/math/sum";',
          'import "@deno/arithmetic/add";',
          'import "@deno/arithmetic/sum";',
        ].join("\n"),
      );
      const report = await checkProject(root, importsOnly);
      expect(report.issues).toHaveLength(1);
      expect(report.issues[0].message).toContain(
        "@deno/arithmetic does not expose ./sum",
      );
    });
  });

  it("moves conventional tests and benchmarks with a Git-detected source rename", async () => {
    await repository({
      ...workspace,
      "src/parse.ts": "export const parse = 1;\n",
      "tests/parse.test.ts": "import '../src/parse.ts';\n",
      "bench/parse.benchmark.ts": "import '../src/parse.ts';\n",
    }, async (root) => {
      await git(root, "mv", "src/parse.ts", "src/decode.ts");
      const stale = await checkProject(root, importsOnly);
      expect(stale.issues.filter((issue) => issue.rule === "rename-companion"))
        .toHaveLength(2);
      await git(root, "mv", "tests/parse.test.ts", "tests/decode.test.ts");
      await git(
        root,
        "mv",
        "bench/parse.benchmark.ts",
        "bench/decode.benchmark.ts",
      );
      await write(root, "tests/decode.test.ts", "import '../src/decode.ts';\n");
      await write(
        root,
        "bench/decode.benchmark.ts",
        "import '../src/decode.ts';\n",
      );
      expect((await checkProject(root, importsOnly)).issues).toEqual([]);
    });
  });

  it("finds orphaned companions when an untracked rewrite defeats Git rename detection", async () => {
    await repository({
      ...workspace,
      "packages/consumer/parse.ts": "const oldImplementation = 1;\n",
      "packages/consumer/parse_test.ts": "import './parse.ts';\n",
      "packages/consumer/parse.bench.ts": "import './parse.ts';\n",
    }, async (root) => {
      await Deno.remove(join(root, "packages/consumer/parse.ts"));
      await write(
        root,
        "packages/consumer/decode.ts",
        "const changedAlgorithm = 'new';\n",
      );
      expect((await projectChanges(root)).renames).toEqual([]);
      const stale = await checkProject(root, importsOnly);
      expect(stale.issues.filter((issue) => issue.rule === "rename-companion"))
        .toHaveLength(2);
      for (const suffix of ["_test.ts", ".bench.ts"]) {
        await Deno.rename(
          join(root, `packages/consumer/parse${suffix}`),
          join(root, `packages/consumer/decode${suffix}`),
        );
        await write(
          root,
          `packages/consumer/decode${suffix}`,
          "import './decode.ts';\n",
        );
      }
      expect((await checkProject(root, importsOnly)).issues).toEqual([]);
    });
  });

  it("checks only changed large files and keeps reasoned exceptions visible", async () => {
    await repository({
      ...workspace,
      "existing.ts": "// Existing readable source.\n".repeat(600),
    }, async (root) => {
      await write(root, "new file.ts", "// New source.\n".repeat(501));
      const report = await checkProject(root, importsOnly);
      expect(report.issues.map((issue) => [issue.path, issue.rule])).toEqual([
        ["new file.ts", "file-size"],
      ]);
      const reason =
        "Keep this generated parser intact; the parser owner reviews its source table.";
      const waived = await checkProject(
        root,
        ProjectConfigSchema.parse({
          ...importsOnly,
          exceptions: [{ path: "new file.ts", rule: "file-size", reason }],
        }),
      );
      expect(waived.issues).toEqual([]);
      expect(waived.waived).toHaveLength(1);
      expect(waived.waived[0].reason).toBe(reason);
      expect(waived.checked).not.toContain("existing.ts");
    });
  });

  it("requires descriptive TSDoc on declarations made public directly or by local export", async () => {
    await repository(workspace, async (root) => {
      await write(
        root,
        "packages/consumer/api.ts",
        [
          "/** Parses the caller input and reports malformed records. */",
          "export function documented() {}",
          "/** @returns a value */",
          "export function tagsOnly() {}",
          "// This is an ordinary implementation comment.",
          "export const undocumented = 1;",
          "function localPublic() {}",
          "export { localPublic };",
          "function privateOperation() {}",
          'export { answer } from "@fixture/math";',
        ].join("\n"),
      );
      await write(
        root,
        "packages/consumer/types.d.mts",
        "export declare const value: string;\n",
      );
      const report = await checkProject(root, projectDefaults("personal"));
      expect(report.issues.map((issue) => [issue.rule, issue.line])).toEqual([
        ["export-docs", 4],
        ["export-docs", 6],
        ["export-docs", 7],
      ]);
    });
  });

  it("rejects stale schemas, mismatched profiles and empty exception reasons", () => {
    expect(
      ProjectConfigSchema.safeParse({ ...importsOnly, schemaVersion: 0 })
        .success,
    ).toBe(false);
    expect(
      ProjectConfigSchema.safeParse({
        ...importsOnly,
        utilities: "Kaiju-Ind/Utils",
      }).success,
    ).toBe(false);
    expect(
      ProjectConfigSchema.safeParse({ ...importsOnly, maxLines: 501 }).success,
    ).toBe(false);
    expect(
      ProjectConfigSchema.safeParse({
        ...importsOnly,
        exceptions: [{ path: "a.ts", rule: "file-size", reason: "" }],
      }).success,
    ).toBe(false);
    expect(projectDefaults("kaiju").utilities).toBe("Kaiju-Ind/Utils");
  });

  it("fails visibly for missing configuration, stale owners and unavailable bases", async () => {
    await repository(workspace, async (root) => {
      const missing = await cli(root);
      expect(missing.success).toBe(false);
      expect(new TextDecoder().decode(missing.stderr)).toContain(
        "project.json",
      );
      await write(
        root,
        ".config/guidance/project.json",
        JSON.stringify({ ...importsOnly, schemaVersion: 0 }),
      );
      expect((await cli(root)).success).toBe(false);
      await write(
        root,
        ".config/guidance/project.json",
        JSON.stringify(importsOnly),
      );
      const unavailable = await cli(root, ["--base", "missing-base"]);
      expect(unavailable.success).toBe(false);
      expect(new TextDecoder().decode(unavailable.stderr)).toContain(
        "git rev-parse failed",
      );
      for (const args of [["--base"], ["--base="], ["--bsae", "HEAD"]]) {
        expect((await cli(root, args)).success).toBe(false);
      }
      await expect(
        checkProject(root, { ...importsOnly, packageRoots: ["missing"] }),
      ).rejects.toThrow("No named package manifest");
      expect((await cli(root)).success).toBe(true);
    });
  });

  it("reports a changed submodule pin without traversing the nested repository", async () => {
    await repository(workspace, async (root) => {
      const nested = join(root, "dependencies/engine");
      await Deno.mkdir(nested, { recursive: true });
      await git(nested, "init", "--initial-branch=main");
      await write(nested, "engine.ts", "const engine = 1;\n");
      await git(nested, "add", ".");
      await git(nested, "commit", "-m", "First nested revision");
      await git(
        root,
        "update-index",
        "--add",
        "--cacheinfo",
        `160000,${await git(nested, "rev-parse", "HEAD")},dependencies/engine`,
      );
      await git(root, "commit", "-m", "Record submodule pin");
      await write(
        nested,
        "engine.ts",
        "// Nested source is checked by its own repository.\n".repeat(501),
      );
      await git(nested, "add", ".");
      await git(nested, "commit", "-m", "Change nested source");
      await git(
        root,
        "update-index",
        "--cacheinfo",
        `160000,${await git(nested, "rev-parse", "HEAD")},dependencies/engine`,
      );
      const report = await checkProject(root, importsOnly);
      expect(report.checked).toEqual([]);
      expect(report.changed).toEqual(["dependencies/engine"]);
      expect(report.issues).toEqual([]);
      expect(
        report.notes.some((note) =>
          note.includes("Submodule dependencies/engine changed")
        ),
      ).toBe(true);
    });
  });

  it("rejects symbolic source and distinguishes deletion from an empty file", async () => {
    await repository(workspace, async (root) => {
      await Deno.symlink("packages/owner/mod.ts", join(root, "borrowed.ts"));
      await expect(projectText(root, "borrowed.ts")).rejects.toThrow(
        "Refusing symbolic project source",
      );
      expect(await projectText(root, "absent.ts")).toBeUndefined();
      await write(root, "empty.ts", "");
      expect(await projectText(root, "empty.ts")).toBe("");
    });
  });
});
