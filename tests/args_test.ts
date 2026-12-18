import { expect } from "@std/expect";
import { describe, it } from "node:test";
import { strictOptions } from "../src/args.ts";

describe("strict command options", () => {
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
});
