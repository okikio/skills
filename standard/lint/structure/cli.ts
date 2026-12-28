#!/usr/bin/env node
/** Print the findings of a repository, one in each line. It exits with 1 when
 * something is left to repair, with 0 when only warnings are left, and with 2 when the command itself is wrong.
 * @module
 */
import process from "node:process";
import { parseArgs } from "node:util";
import { checkIslands } from "./islands.ts";
import { check, fix } from "./mod.ts";

const help = `Usage: okikio-structure [folder] [--fix] [--off <rule>]...

Check manifests, the pnpm catalog, Deno and Mise configs, tasks and workflows, and
the islands in Astro templates.

  --fix          Repair what has one right answer
  --off <rule>   Leave a rule out. Repeat it for each rule
  --help         Show this text`;

try {
  const { values, positionals: [folder = "."] } = parseArgs({
    allowPositionals: true,
    options: {
      fix: { type: "boolean", default: false },
      off: { type: "string", multiple: true, default: [] },
      help: { type: "boolean", short: "h", default: false },
    },
  });
  if (values.help) console.log(help);
  else {
    const options = { off: values.off };
    const found = [
      ...(values.fix ? fix : check)(folder, options),
      ...await checkIslands(folder, options),
    ];
    for (const { path, line, rule, message, isWarning } of found) {
      const level = isWarning ? "warning: " : "";
      console.log(`${path}:${line}: ${level}${rule}: ${message}`);
    }
    if (found.some(({ isWarning }) => !isWarning)) process.exitCode = 1;
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 2;
}
