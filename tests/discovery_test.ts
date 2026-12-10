import { expect } from "@std/expect";
import { join } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { discover, DiscoverySchema } from "../src/discovery.ts";
import { projectDefaults } from "../src/project_config.ts";
import { git } from "./installation_fixture.ts";

/** Give each case its own Git history and a real, clean starting revision. */
async function repository(test: (root: string) => Promise<void>) {
  const root = await Deno.makeTempDir();
  try {
    await git(root, "init", "--initial-branch=main");
    await Deno.mkdir(join(root, ".github/workflows"), { recursive: true });
    await Deno.mkdir(join(root, "docs/adr"), { recursive: true });
    await Deno.writeTextFile(join(root, "docs/adr/01.md"), "# Example");
    await Deno.writeTextFile(join(root, "README.md"), "# Example");
    await Deno.writeTextFile(
      join(root, "package.json"),
      JSON.stringify({
        name: "@demo/web",
        exports: { ".": "./main.js", "./api": "./api.js" },
        dependencies: { library: "https://invalid.example/hidden-value" },
        peerDependencies: { "@demo/shared": "^1" },
      }),
    );
    await Deno.writeTextFile(
      join(root, "deno.jsonc"),
      `{
      // Import aliases and subpaths should resolve to their package names.
      "imports": { "one": "jsr:@demo/tools@1/ops", "two": "npm:lib@2", "three":"./file.ts" },
    }`,
    );
    await Deno.writeTextFile(
      join(root, ".github/workflows/ci.yml"),
      `jobs:
  build:
    uses: demo/ci/.github/workflows/check.yml@main
  test:
    steps:
      - uses: actions/checkout@v4
      - uses: ./local
      - run: 'echo "uses: other/action@dev"'
`,
    );
    await git(root, "add", ".");
    await git(root, "commit", "-m", "Add example");
    await test(root);
  } finally {
    await Deno.remove(root, { recursive: true });
  }
}

describe("project discovery", () => {
  it("distinguishes local evidence from profile and project candidates", () =>
    repository(async (root) => {
      await git(root, "remote", "add", "origin", "git@github.com:demo/app.git");
      const config = projectDefaults("personal");
      config.relatedSystems.push({
        repository: "OKIKIO/utils",
        contracts: ["consumer compatibility"],
      });
      const report = await discover(root, config);
      expect(DiscoverySchema.parse(report)).toEqual(report);
      expect(report.origin).toBe("demo/app");
      expect(report.head).toMatch(/^[a-f0-9]{40,64}$/);
      expect(report.dirty).toBe(false);
      expect(report.github).toBeNull();
      expect(
        report.systems.filter((item) =>
          item.repository.toLowerCase() === "okikio/utils"
        ),
      ).toEqual([
        {
          repository: "OKIKIO/utils",
          contracts: ["consumer compatibility"],
          source: "project",
        },
      ]);
      expect(
        report.systems.every((item) =>
          item.repository.toLowerCase().startsWith("okikio/")
        ),
      ).toBe(true);
      expect(report.packages).toEqual([{
        directory: ".",
        name: "@demo/web",
        exports: [".", "./api"],
      }]);
      expect(report.dependencies).toEqual([
        { manifest: "deno.jsonc", names: ["@demo/tools", "lib"] },
        { manifest: "package.json", names: ["@demo/shared", "library"] },
      ]);
      expect(report.workflows).toEqual([
        {
          file: ".github/workflows/ci.yml",
          repository: "demo/ci",
          path: ".github/workflows/check.yml",
          ref: "main",
        },
        {
          file: ".github/workflows/ci.yml",
          repository: "actions/checkout",
          path: ".",
          ref: "v4",
        },
      ]);
      expect(report.decisions).toEqual(["docs/adr/01.md"]);
      expect(report.documents).toEqual(["README.md"]);
      expect(JSON.stringify(report)).not.toContain("hidden-value");
    }));

  it("isolates Kaiju candidates and omits embedded remote user information", () =>
    repository(async (root) => {
      await git(
        root,
        "remote",
        "add",
        "origin",
        "https://hidden-value@github.com/demo/app.git",
      );
      await Deno.writeTextFile(join(root, "changed.md"), "draft");
      const report = await discover(root, projectDefaults("kaiju"));
      expect(report.dirty).toBe(true);
      expect(report.origin).toBeNull();
      expect(report.systems.map((item) => item.repository)).toContain(
        "Kaiju-Ind/Utils",
      );
      expect(
        report.systems.every((item) =>
          item.repository.startsWith("Kaiju-Ind/")
        ),
      ).toBe(true);
      expect(JSON.stringify(report)).not.toContain("hidden-value");
    }));

  it("rejects unknown candidates, unsafe paths and invalid workflow syntax", () =>
    repository(async (root) => {
      const config = projectDefaults("personal");
      config.relatedSystems.push({
        repository: "demo/..",
        contracts: ["bad path"],
      });
      for (const selected of ["other/name", "demo/..", "okikio/utils?query"]) {
        await expect(discover(root, config, selected)).rejects.toThrow(
          "Select a GitHub repository",
        );
      }
      await Deno.writeTextFile(
        join(root, ".github/workflows/ci.yml"),
        "jobs: [",
      );
      await expect(discover(root, config)).rejects.toThrow(
        "Invalid workflow YAML",
      );
    }));

  it("only requests explicit GitHub reads and suppresses raw errors", {
    skip: Deno.build.os === "windows",
  }, () =>
    repository(async (root) => {
      await Deno.writeTextFile(
        join(root, "policy.json"),
        JSON.stringify(projectDefaults("personal")),
      );
      // Stub the installed command in the child only. No live API access is needed.
      await Deno.writeTextFile(
        join(root, "gh"),
        `#!/bin/sh
if [ "$1" = "--version" ]; then echo 'gh version 2.99.0'; exit 0; fi
[ "$1 $2 $3 $4 $5" = 'api --hostname github.com --method GET' ] || exit 1
case "$6" in
  user) echo '{"login":"reader"}';;
  repos/okikio/utils) echo '{"repository":"okikio/utils","pull":true,"push":false}';;
  repos/okikio/utils/commits*) echo '{"head":"${"b".repeat(40)}"}';;
  repos/okikio/skills) echo 'hidden-value (HTTP 403)' >&2; exit 1;;
  *) exit 1;;
esac
`,
        { mode: 0o755 },
      );
      for (const candidate of ["okikio/utils", "okikio/skills"]) {
        const result = await new Deno.Command(Deno.execPath(), {
          args: [
            "run",
            "--cached-only",
            "--allow-read",
            "--allow-run=git,gh",
            "--allow-env=TSC_*,NODE_ENV,NODE_INSPECTOR_IPC,VSCODE_INSPECTOR_OPTIONS,LOG_STREAM,LOG_TOKENS",
            fileURLToPath(new URL("../scripts/discover.ts", import.meta.url)),
            "--root",
            root,
            "--config",
            "policy.json",
            "--github",
            candidate,
          ],
          env: { PATH: root + ":" + Deno.env.get("PATH") },
          stdout: "piped",
          stderr: "piped",
        }).output();
        const stdout = new TextDecoder().decode(result.stdout);
        const stderr = new TextDecoder().decode(result.stderr);
        expect(stdout + stderr).not.toContain("hidden-value");
        const readable = candidate === "okikio/utils";
        expect(result.code, stderr).toBe(readable ? 0 : 1);
        const { github } = DiscoverySchema.parse(JSON.parse(stdout));
        expect(github?.login).toBe("reader");
        expect(github?.status).toBe(readable ? "readable" : "forbidden");
        expect(github?.metadata?.push).toBe(readable ? false : undefined);
        expect(github?.head).toBe(readable ? "b".repeat(40) : null);
      }
    }));
});

describe("source profile selection", () => {
  it("previews Kaiju without changing a consumer's profile", async () => {
    const script = fileURLToPath(
      new URL("../scripts/discover.ts", import.meta.url),
    );
    const inspect = (...args: string[]) =>
      new Deno.Command(Deno.execPath(), {
        args: [
          "run",
          "--cached-only",
          "--allow-read",
          "--allow-env",
          "--allow-run=git,gh",
          script,
          "--profile",
          "kaiju",
          ...args,
        ],
      }).output();
    const preview = await inspect();
    expect(preview.code, new TextDecoder().decode(preview.stderr)).toBe(0);
    const response = DiscoverySchema.parse(
      JSON.parse(new TextDecoder().decode(preview.stdout)),
    );
    expect(response.profile).toBe("kaiju");
    expect(response.systems.map((system) => system.repository)).toContain(
      "Kaiju-Ind/Utils",
    );
    await repository(async (root) => {
      await Deno.mkdir(join(root, ".config/guidance"), { recursive: true });
      await Deno.writeTextFile(
        join(root, ".config/guidance/project.json"),
        JSON.stringify(projectDefaults("personal")),
      );
      const denied = await inspect("--root", root);
      expect(denied.code).toBe(1);
      expect(new TextDecoder().decode(denied.stderr)).toContain(
        "Installed projects use their own policy",
      );
    });
  });
});
