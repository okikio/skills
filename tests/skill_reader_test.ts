import { expect } from "@std/expect";
import { describe, it } from "node:test";
import { join } from "node:path";
import * as reader from "../src/skill_reader.ts";
import * as hash from "../src/hash.ts";

/** Execute the actual dependency-free reader with a disposable cache. */
async function read(args: string[], root: string, names: string[]) {
  return await new Deno.Command(args[0], {
    args: [...args.slice(1), ...names],
    env: { DENO_DIR: join(root, "cache") },
    stdout: "piped",
    stderr: "piped",
  }).output();
}

describe("isolated skill reader", () => {
  it("returns exact UTF-8 bytes and hashes without Python or cache diagnostics", async () => {
    const root = await Deno.makeTempDir({ prefix: "reader space ' " });
    try {
      const skill = join(root, "skills", "refactor-code");
      await Deno.mkdir(skill, { recursive: true });
      const content = "# Apply the contract\nUnicode: café 🦕\n";
      await Deno.writeTextFile(join(skill, "SKILL.md"), content);
      const args = await reader.install(root, root);
      const result = await read(args, root, [
        ".agents/skills/refactor-code/SKILL.md",
      ]);
      expect(result.code).toBe(0);
      expect(new TextDecoder().decode(result.stderr)).toBe("");
      const output = new TextDecoder().decode(result.stdout);
      const [marker] = output.split("\n");
      expect(JSON.parse(marker.slice("SKILLOPT_READ ".length))).toEqual({
        path: "refactor-code/SKILL.md",
        sha256: await hash.file(join(skill, "SKILL.md")),
      });
      expect(output.slice(marker.length + 1)).toBe(content + "\n");
      // Some bundles place supporting Markdown beside SKILL.md.
      await Deno.writeTextFile(join(skill, "cli.md"), "Root reference.");
      const reference = await read(args, root, ["refactor-code/cli.md"]);
      expect(reference.code).toBe(0);
      expect(new TextDecoder().decode(reference.stdout)).toContain(
        "Root reference.",
      );
      const quoted = await new Deno.Command("/bin/bash", {
        args: [
          "-c",
          reader.commandText([...args, "refactor-code/SKILL.md"]),
        ],
        env: { DENO_DIR: join(root, "cache") },
        stdout: "piped",
        stderr: "piped",
      }).output();
      expect(quoted.code, new TextDecoder().decode(quoted.stderr)).toBe(0);
    } finally {
      await Deno.remove(root, { recursive: true });
    }
  });

  it("refuses traversal, escaped symlinks and partial multi-file reads", async () => {
    const root = await Deno.makeTempDir();
    try {
      const skill = join(root, "skills", "refactor-code");
      await Deno.mkdir(join(skill, "references"), { recursive: true });
      await Deno.writeTextFile(join(skill, "SKILL.md"), "skill");
      await Deno.writeTextFile(join(root, "outside.md"), "private");
      await Deno.symlink(
        join(root, "outside.md"),
        join(skill, "references", "escape.md"),
      );
      const args = await reader.install(root, root);
      for (
        const names of [
          ["refactor-code/../../outside.md"],
          ["refactor-code/references/escape.md"],
          ["refactor-code/SKILL.md", "missing/SKILL.md"],
        ]
      ) {
        const result = await read(args, root, names);
        expect(result.code).not.toBe(0);
        expect(new TextDecoder().decode(result.stdout)).not.toContain(
          "SKILLOPT_READ",
        );
      }
    } finally {
      await Deno.remove(root, { recursive: true });
    }
  });
});
