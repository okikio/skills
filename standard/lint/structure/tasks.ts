/** Rules for Mise, for the commands of a project, and for its workflows.
 * @module
 */
import { existsSync, globSync, readFileSync, statSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { isBenchmark, isCode, nameOf } from "../engine/files.ts";
import { fields } from "../project/jsonc.ts";
import {
  type Edit,
  find,
  type Finding,
  type Project,
  slashed,
  strings,
} from "./project.ts";
import { json } from "./source.ts";

/** The places where Mise reads the config of the root. */
const rootConfigs = new Set(
  ["mise.toml", ".mise.toml", "mise/config.toml", ".mise/config.toml"]
    .flatMap((path) => [path, `.config/${path}`]),
);

/** Keep one Mise config for the whole repository. A second one can pick another
 * version of a tool, and the folder that a person stands in decides which. */
export const oneConfig = ({ mise }: Project): Finding[] =>
  mise.filter(({ path }) => !rootConfigs.has(path)).map(({ path }) => ({
    rule: "one-mise-config",
    path,
    line: 1,
    message:
      "Move this into the mise.toml of the root. A second config can choose other tool versions.",
  }));

/** Report a tool that follows `latest` without a lock file. */
export function toolVersion({ root, mise }: Project): Finding[] {
  if (existsSync(join(root, "mise.lock"))) return [];
  return mise.filter(({ path }) => rootConfigs.has(path)).flatMap((source) =>
    Object.entries(fields(source.value.tools)).filter(([, item]) =>
      item === "latest" || fields(item).version === "latest"
    ).map(([name]) => ({
      rule: "tool-version",
      path: source.path,
      line: source.lineOf(["tools", name]),
      message:
        `Name the version of ${name}, or commit mise.lock. Otherwise each machine installs another one.`,
    }))
  );
}

/** Return the settings that a script gives to Mise: `description` for
 * `#MISE description="Lint"`. Mise also reads `//MISE` and `# [MISE]`. */
function miseFields(text: string): Set<string> {
  const names = text.split("\n").flatMap((line) => {
    const mark = ["#", "//"].find((item) => line.startsWith(item));
    if (!mark) return [];
    const rest = line.slice(mark.length).trimStart();
    const start = ["MISE ", "[MISE] "].find((item) => rest.startsWith(item));
    if (!start) return [];
    return [rest.slice(start.length).split("=", 1)[0]?.trim() ?? ""];
  });
  return new Set(names);
}

/** Words and marks that open or close a block, so they are no command. */
const blocks = new Set(["fi", "done", "esac", "else", "elif", "}", ")"]);
const shells = new Set(["bash", "zsh"]);

/** Count the commands of a shell script at the outer level. A script with one
 * command already ends with the result of that command. */
const commandsIn = (text: string): number =>
  text.replaceAll("\\\n", " ").split("\n").filter((line) => {
    const [word = ""] = line.split(" ", 1);
    // A line that starts with a space is inside a block.
    return word !== "" && !word.startsWith("#") && !blocks.has(word) &&
      !word.startsWith("}") && line.trimStart() === line;
  }).length;

/** Whether a script ends at the first failure, or keeps each one with `|| failed=1`
 * and exits with the result. */
function stops(text: string): boolean {
  const lines = text.split("\n").map((line) => line.trim());
  const flags = lines.filter((line) => line.startsWith("set -"))
    .map((line) => line.slice("set -".length).split(" ", 1)[0] ?? "");
  if (flags.some((item) => item.includes("e"))) return true;
  return flags.some((item) => item.includes("u")) &&
    lines.some((line) => {
      const [, kept = ""] = line.split("||");
      return kept.includes("=");
    });
}

/** Check what Mise needs to show and run a file task. */
export const taskFile = ({ root, tasks }: Project): Finding[] =>
  tasks.flatMap(({ path, text }) => {
    const found: Finding[] = [];
    const add = (message: string, fix?: Edit) =>
      void found.push({ rule: "task-file", path, line: 1, message, fix });
    const [head = ""] = text.split("\n", 1);
    if (!head.startsWith("#!")) {
      add("Start with a shebang, such as #!/usr/bin/env bash.");
    }
    if ((statSync(join(root, path)).mode & 0o111) === 0) {
      add(`Mise lists only a file that can run: chmod +x ${path}`);
    }
    if (!miseFields(text).has("description")) {
      add(
        'Add #MISE description="…". A person reads it in the list of `mise tasks`.',
      );
    }
    const isShell = head.slice(2).split(" ").some((word) =>
      shells.has(basename(word))
    );
    if (isShell && commandsIn(text) > 1 && !stops(text)) {
      add(
        "Add set -euo pipefail, or set -uo pipefail and `|| failed=1` after each command. The task goes on after a failure now.",
      );
    }
    return found;
  });

/** Report `outputs` without `sources`. Mise then cannot know that the result is old. */
export function taskCache({ mise, tasks }: Project): Finding[] {
  const problem = {
    rule: "task-cache",
    message:
      "This task has outputs and no sources, so Mise cannot know when the result is old. Name both.",
  };
  const inConfigs = mise.flatMap((source) =>
    Object.entries(fields(source.value.tasks)).filter(([, item]) => {
      const task = fields(item);
      return task.outputs !== undefined && task.sources === undefined;
    }).map(([name]) => ({
      ...problem,
      path: source.path,
      line: source.lineOf(["tasks", name]),
    }))
  );
  const inFiles = tasks.filter(({ text }) => {
    const settings = miseFields(text);
    return settings.has("outputs") && !settings.has("sources");
  }).map(({ path }) => ({ ...problem, path, line: 1 }));
  return [...inConfigs, ...inFiles];
}

/** Marks that a shell or a glob reads: the word then stands for more than one file. */
const patternMarks = ["*", "{", "$", "<", "["];
/** What ends a word in a command, a quote or an option such as `--file=` included. */
const separators = new Set([" ", "\n", "\t", "'", '"', "`", "="]);

/** Split a command into its words, each with its position. */
function* wordsIn(text: string): Generator<{ word: string; start: number }> {
  let start = 0;
  for (let at = 0; at <= text.length; at++) {
    if (at < text.length && !separators.has(text[at] ?? "")) continue;
    if (at > start) yield { word: text.slice(start, at), start };
    start = at + 1;
  }
}

/** Whether a word names one test or one benchmark. */
function isOneFile(word: string): boolean {
  if (patternMarks.some((mark) => word.includes(mark)) || !isCode(word)) {
    return false;
  }
  const { stem, roles } = nameOf(word);
  const role = roles.at(-1) ?? stem.slice(stem.lastIndexOf("_") + 1);
  return ["test", "spec", "bench"].includes(role);
}

/** Report a command that names one test or benchmark. The next file that somebody
 * adds would never run, and nobody would see it. */
export const glob = ({ commands }: Project): Finding[] =>
  commands.flatMap(({ path, line, text }) =>
    [...wordsIn(text)].filter(({ word }) => isOneFile(word)).map((
      { word, start },
    ) => ({
      rule: "glob",
      path,
      line: line + text.slice(0, start).trimStart().split("\n").length - 1,
      message:
        `Select files with a pattern, not by name (${word}). A new file must run without a change here.`,
    }))
  );

/** Report an action that lives in the repository. A Mise task runs on every
 * machine; an action runs only on GitHub. */
export const ownAction = ({ root }: Project): Finding[] =>
  globSync(".github/actions/**/action.{yml,yaml}", { cwd: root }).map(
    (path) => ({
      rule: "own-action",
      path: slashed(path),
      line: 1,
      message:
        "Make this a Mise task. A person can then run the same steps on their own machine.",
    }),
  );

/** Report a workflow without a time limit or with rights that nobody listed.
 * GitHub lets a job run for six hours. */
export const workflow = ({ workflows }: Project): Finding[] =>
  workflows.flatMap((source) => {
    const { path, value } = source;
    const jobs = Object.entries(fields(value.jobs));
    const endless = jobs.filter(([, item]) => {
      const job = fields(item);
      // A job that calls another workflow takes its limits from there.
      return job.uses === undefined && job["timeout-minutes"] === undefined;
    }).map(([name]) => ({
      rule: "job-timeout",
      path,
      line: source.lineOf(["jobs", name]),
      message:
        `Give the job ${name} timeout-minutes. The default is six hours.`,
    }));
    const isListed = value.permissions !== undefined ||
      jobs.every(([, job]) => fields(job).permissions !== undefined);
    if (isListed) return endless;
    return [...endless, {
      rule: "workflow-permissions",
      path,
      line: 1,
      message:
        "Add permissions, such as contents: read. The default can write to the repository.",
    }];
  });

/** Return the pattern of a folder in `include`. TypeScript reads everything below. */
function patternOf(item: string): string {
  if (item.includes("*") || item.includes(".")) return item;
  return item.endsWith("/") ? `${item}**/*` : `${item}/**/*`;
}

/** Report a TypeScript project that also checks benchmarks. Tests own correctness,
 * so a benchmark has nothing that a type check could protect. */
export function benchTypes({ root }: Project): Finding[] {
  if (find(root, "**/*.bench.ts").length === 0) return [];
  return find(root, "**/tsconfig*.json").filter((path) => {
    const { value } = json(readFileSync(join(root, path), "utf8"));
    if (strings(value.exclude).some((item) => item.includes(".bench."))) {
      return false;
    }
    return strings(value.include).some((item) =>
      find(root, slashed(join(dirname(path), patternOf(item)))).some(
        isBenchmark,
      )
    );
  }).map((path) => ({
    rule: "bench-types",
    path,
    line: 1,
    message:
      'Add "**/*.bench.ts" to exclude. A test owns the result; a benchmark only measures.',
  }));
}
