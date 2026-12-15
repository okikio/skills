import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  cpSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import outtrue from "outtrue";

/** Diagnostic envelope emitted by the pinned Oxlint JSON formatter. */
interface Report {
  diagnostics: { code: string; severity: string }[];
  number_of_files: number;
  number_of_rules: number;
}

const fixture = fileURLToPath(new URL(".", import.meta.url));
const asset = process.argv[2];
assert(asset, "Pass the UX lint configuration asset path.");
const require = createRequire(import.meta.url);

assert.equal(require("outtrue/package.json").version, "1.1.0");
assert.equal(require("oxlint/package.json").version, "1.98.0");

const config = JSON.parse(readFileSync(resolve(asset), "utf8"));
const exported = Object.keys(outtrue.rules).map((id) => "outtrue/" + id).sort();
const configured = Object.keys(config.rules).sort();
// Fail when either side changes: an upgrade requires reviewing all rule keys.
assert.equal(exported.length, 81);
assert.deepEqual(configured, exported);
const active = configured.filter((id) => {
  const entry = config.rules[id];
  return (Array.isArray(entry) ? entry[0] : entry) === "warn";
});
assert.equal(active.length, 29);
assert.equal(configured.filter((id) => config.rules[id] === "off").length, 52);
assert.equal(config.rules["outtrue/no-comments"], "off");
assert.deepEqual(config.rules["outtrue/text-contrast"], ["warn", { level: "AA" }]);

const expected = active.map((id) => id.replace("outtrue/", "outtrue(") + ")").sort();
const root = mkdtempSync(join(tmpdir(), "okikio-ux-host-"));
try {
  /** Run each side in a clean package so theme and primitive resolution cannot leak. */
  function run(name: "valid" | "invalid"): Report {
    const cwd = join(root, name);
    cpSync(join(fixture, name), cwd, { recursive: true });
    symlinkSync(join(fixture, "node_modules"), join(cwd, "node_modules"), "junction");
    writeFileSync(join(cwd, "package.json"), JSON.stringify({ name, private: true }));
    writeFileSync(join(cwd, ".oxlintrc.ux.json"), JSON.stringify({
      ...config,
      settings: {
        outtrue: {
          primitives: "src/ui",
          theme: ["src/styles/app.css"],
          alias: { "#/": "src/" },
        },
      },
    }));
    const output = execFileSync(process.execPath, [
      join(fixture, "node_modules", "oxlint", "bin", "oxlint"),
      "--config",
      ".oxlintrc.ux.json",
      "--format",
      "json",
      "src",
    ], { cwd, encoding: "utf8" });
    return JSON.parse(output) as Report;
  }
  const invalid = run("invalid");
  const valid = run("valid");

  assert.equal(invalid.number_of_files, 4);
  assert.equal(valid.number_of_files, 5);
  assert.equal(invalid.number_of_rules, 29);
  assert.equal(valid.number_of_rules, 29);
  assert(invalid.diagnostics.every(({ severity }) => severity === "warning"));
  const observed = [...new Set(invalid.diagnostics.map(({ code }) => code))].sort();
  assert.deepEqual(observed, expected);
  assert.deepEqual(valid.diagnostics, []);

  console.log(JSON.stringify({
    configured: configured.length,
    warnings: active.length,
    disabled: configured.length - active.length,
    observed: observed.length,
    negativeDiagnostics: invalid.diagnostics.length,
    positiveDiagnostics: valid.diagnostics.length,
    sourceFiles: invalid.number_of_files + valid.number_of_files,
  }));
} finally {
  rmSync(root, { recursive: true, force: true });
}
