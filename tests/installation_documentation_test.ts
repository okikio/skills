import { expect } from "@std/expect";
import { join } from "node:path";
import { describe, it } from "node:test";
import { build, documents, fixture } from "./installation_fixture.ts";

/** Execute the copied task from another directory so relative imports must stand alone. */
async function check(
  root: string,
  cwd: string,
  ...args: string[]
): Promise<Deno.CommandOutput> {
  return await new Deno.Command(Deno.execPath(), {
    cwd,
    args: [
      "task",
      "--frozen-lockfile",
      "--config",
      join(root, "deno.json"),
      "docs:check",
      ...args,
    ],
    stdout: "piped",
    stderr: "piped",
  }).output();
}

/** Decode captured diagnostics without printing successful task output during tests. */
function text(bytes: Uint8Array): string {
  return new TextDecoder().decode(bytes);
}

/** A complete positive contract proves copied JavaScript-family inspection can pass. */
const contract = `${documents["guides/quality.md"]}
The caller owns this request's release capability.

\`\`\`ts
/** A request borrows this resource until its work completes. */
interface Lease {
  /** Join cleanup without closing the caller's shared transport. */
  close(): Promise<void>;
}
\`\`\`
`;

describe("installed documentation checks", () => {
  for (const profile of ["personal", "kaiju"] as const) {
    it(`checks ${profile} examples without the source checkout`, async () => {
      await fixture(async (root, output, temporary) => {
        await Deno.writeTextFile(join(root, "guides/quality.md"), contract);
        await Deno.mkdir(join(root, "docs"));
        await Deno.writeTextFile(
          join(root, "docs/decision.md"),
          "# Decision\n\nThis source-only decision stays in the collection.\n",
        );
        await build(root, output, profile);
        const installed = join(output, ".agents");
        await expect(Deno.lstat(join(installed, "docs"))).rejects
          .toBeInstanceOf(
            Deno.errors.NotFound,
          );
        const workflow = await Deno.readTextFile(
          join(output, ".github/workflows/guidance.yml"),
        );
        expect(workflow).toContain(
          "deno task --frozen-lockfile --config .agents/deno.json docs:check",
        );
        expect(workflow.indexOf("install:verify")).toBeLessThan(
          workflow.indexOf("docs:check"),
        );
        expect(workflow.indexOf("docs:check")).toBeLessThan(
          workflow.indexOf("project:check"),
        );

        await Deno.remove(root, { recursive: true });
        const valid = await check(installed, temporary);
        expect(valid.code, text(valid.stderr)).toBe(0);
        expect(text(valid.stdout)).toContain("1 examples");
        expect(text(valid.stdout)).toContain("0 issues.");

        const guide = join(installed, "guides/quality.md");
        await Deno.writeTextFile(
          guide,
          "# Quality\n\n```ts\nfunction close() {}\n```\n",
        );
        const undocumented = await check(installed, temporary);
        expect(undocumented.code).toBe(1);
        expect(text(undocumented.stderr)).toContain(
          "guides/quality.md:4: documentation:",
        );
        await Deno.writeTextFile(guide, contract);

        await Deno.writeTextFile(
          join(installed, "START.md"),
          "# Start\n\n```ts\nfunction close() {}\n```\n",
        );
        const startup = await check(installed, temporary);
        expect(startup.code).toBe(1);
        expect(text(startup.stderr)).toContain("START.md:4: documentation:");
        await Deno.writeTextFile(
          join(installed, "START.md"),
          documents["START.md"],
        );

        await Deno.remove(join(installed, "references"), { recursive: true });
        const incomplete = await check(installed, temporary);
        expect(incomplete.code).toBe(1);
        expect(text(incomplete.stderr)).toContain("references");
        expect(text(incomplete.stdout)).not.toContain("Inspected");
      });
    });
  }

  it("rejects invalid layouts and unknown, repeated or missing options", async () => {
    await fixture(async (root, output, temporary) => {
      const unknownLayout = await check(root, temporary, "--layout", "unknown");
      expect(unknownLayout.code).toBe(1);
      expect(text(unknownLayout.stderr)).toContain("collection");
      expect(text(unknownLayout.stderr)).toContain("installed");
      expect(text(unknownLayout.stdout)).not.toContain("Inspected");

      const missing = await check(root, temporary, "--layout");
      expect(missing.code).toBe(1);
      expect(text(missing.stderr)).toContain("Missing value for --layout");

      await build(root, output);
      await Deno.remove(root, { recursive: true });
      const installed = join(output, ".agents");
      const unknownOption = await check(installed, temporary, "--root", output);
      expect(unknownOption.code).toBe(1);
      expect(text(unknownOption.stderr)).toContain("Unknown option: --root");

      const repeated = await check(
        installed,
        temporary,
        "--layout",
        "installed",
      );
      expect(repeated.code).toBe(1);
      expect(text(repeated.stderr)).toContain("Repeated option: --layout");
    });
  });
});
