import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import { strictOptions } from "../src/args.ts";
import { discover } from "../src/discovery.ts";
import { ProjectConfigSchema, projectDefaults } from "../src/project_config.ts";
import { projectText } from "../src/project_git.ts";

/** Keep command diagnostics independent of raw manifests and subprocess output. */
let stage =
  "Use --root PATH [--config RELATIVE_PATH] [--profile personal|kaiju] [--github OWNER/REPO]";
try {
  const selected = strictOptions(["root", "config", "profile", "github"]);
  const root = resolve(selected.root ?? Deno.cwd());
  const path = selected.config ?? ".config/guidance/project.json";
  stage = "Check the project configuration path and schema";
  let config = ProjectConfigSchema.parse(
    JSON.parse(await projectText(root, path) ?? ""),
  );
  if (selected.profile !== undefined) {
    stage =
      "Use --profile personal or --profile kaiju at the collection root. Installed projects use their own policy.";
    const source = fileURLToPath(new URL("../", import.meta.url));
    if (
      selected.config ||
      await Deno.realPath(source) !== await Deno.realPath(root)
    ) {
      throw new Error(stage);
    }
    const profile = ProjectConfigSchema.shape.profile.parse(selected.profile);
    config = ProjectConfigSchema.parse({
      ...config,
      profile,
      utilities: projectDefaults(profile).utilities,
    });
  }
  stage =
    "Check the Git root, manifests, workflows and selected repository against local discovery";
  const report = await discover(root, config, selected.github);
  console.log(JSON.stringify(report, null, 2));
  if (report.github && report.github.status !== "readable") Deno.exitCode = 1;
} catch (error) {
  if (
    error instanceof Error &&
    error.message === "Select a GitHub repository reported by local discovery"
  ) {
    stage =
      "Repository outside this profile. Run discover without --github to list candidates. At the source root use --profile kaiju for Kaiju-Ind/Utils.";
  }
  console.error(stage);
  Deno.exitCode = 1;
}
