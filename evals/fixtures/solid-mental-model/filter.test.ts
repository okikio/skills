import { describe, it } from "node:test";
import { deepStrictEqual } from "node:assert/strict";
// @deno-types="./vendor/types/index.d.ts"
import { createRoot } from "./vendor/solid.js";
import * as filter from "./filter.ts";

describe("filter", () => {
  it("shows matching initial rows", () => {
    createRoot((dispose) => {
      try {
        const rows = filter.createFilter({
          items: ["alpha", "beta"],
          query: "alpha",
        });
        deepStrictEqual(rows(), ["alpha"]);
      } finally {
        dispose();
      }
    });
  });
});
