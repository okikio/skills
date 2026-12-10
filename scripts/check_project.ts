import { resolve } from "node:path";
import { strictOptions } from "../src/args.ts";
import { checkProject } from "../src/project.ts";
import { ProjectConfigSchema } from "../src/project_config.ts";

/** Validate input before defaults can select a different root or comparison base. */
const selected = strictOptions(["root", "config", "base"]);
/** Project bindings live with the consumer, not inside a reusable submodule. */
const root = resolve(selected.root ?? Deno.cwd());
const configPath = resolve(
  root,
  selected.config ?? ".config/guidance/project.json",
);
const config = ProjectConfigSchema.parse(
  JSON.parse(await Deno.readTextFile(configPath)),
);
const report = await checkProject(root, config, {
  base: selected.base ?? "HEAD",
  configPath,
});
console.log(JSON.stringify(report, null, 2));
if (report.issues.length) Deno.exit(1);
