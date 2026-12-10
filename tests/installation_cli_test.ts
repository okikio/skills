import { expect } from "@std/expect";
import { join } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { strictOptions } from "../src/args.ts";

/** Invoke the real CLI with its source configuration and explicit argument boundaries. */
async function cli(script: string, args: string[], cwd: string) {
  return await new Deno.Command(Deno.execPath(), {
    cwd,
    args: [
      "run",
      "--cached-only",
      "--config",
      fileURLToPath(new URL("../deno.json", import.meta.url)),
      "--allow-read",
      "--allow-write",
      "--allow-env=LOG_TOKENS,LOG_STREAM",
      fileURLToPath(new URL(`../scripts/${script}.ts`, import.meta.url)),
      ...args,
    ],
    stdout: "piped",
    stderr: "piped",
  }).output();
}

describe("strict installation options", () => {
  it("accepts both value forms without applying caller defaults", () => {
    expect(
      strictOptions(["root", "ref"], ["--root", "space path", "--ref=a=b"]),
    )
      .toEqual({ root: "space path", ref: "a=b" });
    expect(strictOptions(["root"], [])).toEqual({});
  });

  it("rejects unknown, repeated, missing and empty options", () => {
    const cases = [
      ["--rot", "path"],
      ["positional"],
      ["--root"],
      ["--root="],
      ["--root", ""],
      ["--root", "--ref=main"],
      ["--root=one", "--root", "two"],
    ];
    for (const args of cases) {
      expect(() => strictOptions(["root", "ref"], args)).toThrow();
    }
  });

  it("refuses a misspelled profile before selecting or writing an installation", async () => {
    const temporary = await Deno.makeTempDir({ prefix: "installation-cli-" });
    const output = join(temporary, "installed");
    try {
      const result = await cli("build_installation", [
        "--out",
        output,
        "--ref",
        "fixture",
        "--profil",
        "kaiju",
      ], temporary);
      expect(result.code).toBe(1);
      expect(new TextDecoder().decode(result.stderr)).toContain(
        "Unknown option: --profil",
      );
      await expect(Deno.lstat(output)).rejects.toBeInstanceOf(
        Deno.errors.NotFound,
      );
    } finally {
      await Deno.remove(temporary, { recursive: true });
    }
  });

  it("rejects invalid verifier options before reading a default or repeated root", async () => {
    const temporary = await Deno.makeTempDir({ prefix: "installation-cli-" });
    try {
      for (
        const [args, message] of [
          [["--rot", temporary], "Unknown option: --rot"],
          [
            ["--root", temporary, "--root", temporary],
            "Repeated option: --root",
          ],
          [["--root"], "Missing value for --root"],
          [["--root="], "Missing value for --root"],
        ] as const
      ) {
        const result = await cli("verify_installation", [...args], temporary);
        expect(result.code).toBe(1);
        expect(new TextDecoder().decode(result.stderr)).toContain(message);
      }
    } finally {
      await Deno.remove(temporary, { recursive: true });
    }
  });
});
