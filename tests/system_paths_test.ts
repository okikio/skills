import { expect } from "@std/expect";
import { join } from "node:path";
import { describe, it } from "node:test";
import { physicalDirectory, safeOutput, systemPath } from "../src/guidance.ts";

describe("temporary directory ownership", () => {
  it("resolves only known Darwin prefixes before checking descendants", async () => {
    const system = (prefix: string) => Promise.resolve("/private" + prefix);
    expect(await systemPath("/var/folders/job", "darwin", system))
      .toBe("/private/var/folders/job");
    expect(await systemPath("/tmp/job", "darwin", system))
      .toBe("/private/tmp/job");
    expect(await systemPath("/various/job", "darwin", system))
      .toBe("/various/job");
    expect(await systemPath("/tmp/job", "linux", system)).toBe("/tmp/job");
    await expect(
      systemPath("/var/job", "darwin", () => Promise.resolve("/elsewhere")),
    )
      .rejects.toThrow("Unexpected macOS");
  });

  it("accepts the system temp root and rejects user links inside it", async () => {
    const temp = await Deno.makeTempDir();
    try {
      const physical = await Deno.realPath(temp);
      expect(await physicalDirectory(temp)).toBe(physical);
      expect(await safeOutput(Deno.cwd(), join(temp, "new"))).toBe(
        join(physical, "new"),
      );
      const link = join(temp, "redirect");
      await Deno.symlink(physical, link);
      await expect(physicalDirectory(link)).rejects.toThrow("Input ancestor");
      await expect(safeOutput(Deno.cwd(), join(link, "new"))).rejects.toThrow(
        "Output ancestor",
      );
      await expect(safeOutput(physical, join(temp, "skills", "new"))).rejects
        .toThrow("authored skills");
    } finally {
      await Deno.remove(temp, { recursive: true });
    }
  });
});
