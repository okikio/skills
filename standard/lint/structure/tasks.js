/** Rules for Mise, for the commands of a project, and for its workflows.
 * @module
 */
import { existsSync, globSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { parse } from "jsonc-parser";
import { fields, lineOf, strings } from "./project.js";

/** @typedef {import("./project.js").Project} Project */
/** @typedef {import("./project.js").Finding} Finding */

/** Whether a config is the one at the root.
 * @param {string} path */
const root = (path) =>
  /^(?:\.config\/)?(?:\.?mise\/config|\.?mise)\.toml$/.test(path);

/** Keep one Mise config for the whole repository. A second one can pick another
 * version of a tool, and the folder that a person stands in decides which.
 * @param {Project} project
 * @returns {Finding[]} */
export const oneConfig = ({ mise }) =>
  mise.filter(({ path }) => !root(path)).map(({ path }) => ({
    rule: "one-mise-config",
    path,
    line: 1,
    message:
      "Move this into the mise.toml of the root. A second config can choose other tool versions.",
  }));

/** Report a tool that follows `latest` without a lock file.
 * @param {Project} project
 * @returns {Finding[]} */
export const toolVersion = ({ root: folder, mise }) =>
  mise.filter(({ path }) =>
    root(path) && !existsSync(join(folder, "mise.lock"))
  ).flatMap(({ path, text, value }) =>
    Object.entries(fields(value.tools)).flatMap(([name, item]) => {
      const version = typeof item === "string" ? item : fields(item).version;
      return version === "latest"
        ? [{
          rule: "tool-version",
          path,
          line: lineOf(text, name),
          message:
            `Name the version of ${name}, or commit mise.lock. Otherwise each machine installs another one.`,
        }]
        : [];
    })
  );

/** Count the commands of a shell script at the outer level. A script with one
 * command already ends with the result of that command.
 * @param {string} text */
const steps = (text) =>
  text.replace(/\\\n/g, " ").split("\n").filter((item) =>
    /^[^\s#})]/.test(item) && !/^(?:fi|done|esac|else|elif)\b/.test(item)
  ).length;

/** Check what Mise needs to show and run a file task.
 * @param {Project} project
 * @returns {Finding[]} */
export const taskFile = ({ root: folder, tasks }) =>
  tasks.flatMap(({ path, text }) => {
    /** @type {Finding[]} */
    const found = [];
    /** @param {string} message
     * @param {import("./project.js").Edit} [fix] */
    const add = (message, fix) =>
      void found.push({ rule: "task-file", path, line: 1, message, fix });
    const [head = ""] = text.split("\n", 1);
    if (!head.startsWith("#!")) {
      add("Start with a shebang, such as #!/usr/bin/env bash.");
    }
    if ((statSync(join(folder, path)).mode & 0o111) === 0) {
      add(`Mise lists only a file that can run: chmod +x ${path}`);
    }
    if (!/^(?:#|\/\/)\s?\[?MISE\]?\s+description\s*=/m.test(text)) {
      add(
        'Add #MISE description="…". A person reads it in the list of `mise tasks`.',
      );
    }
    if (
      /\b(?:ba|z)sh\b/.test(head) && steps(text) > 1 &&
      !/^\s*set -[A-Za-z]*e/m.test(text) &&
      // A task that shows every failure keeps them with `|| failed=1` and exits with the result.
      !(/^\s*set -[A-Za-z]*u/m.test(text) && /\|\|\s*\w+\+?=/.test(text))
    ) {
      add(
        "Add set -euo pipefail, or set -uo pipefail and `|| failed=1` after each command. The task goes on after a failure now.",
      );
    }
    return found;
  });

/** Report `outputs` without `sources`. Mise then cannot know that the result is old.
 * @param {Project} project
 * @returns {Finding[]} */
export function taskCache({ mise, tasks }) {
  const message =
    "This task has outputs and no sources, so Mise cannot know when the result is old. Name both.";
  return [
    ...mise.flatMap(({ path, text, value }) =>
      Object.entries(fields(value.tasks)).flatMap(([name, item]) => {
        const task = fields(item);
        if (task.outputs === undefined || task.sources !== undefined) return [];
        return [{
          rule: "task-cache",
          path,
          line: lineOf(text, name),
          message,
        }];
      })
    ),
    ...tasks.filter(({ text }) =>
      /^(?:#|\/\/)\s?\[?MISE\]?\s+outputs\s*=/m.test(text) &&
      !/^(?:#|\/\/)\s?\[?MISE\]?\s+sources\s*=/m.test(text)
    ).map(({ path }) => ({ rule: "task-cache", path, line: 1, message })),
  ];
}

/** Report a command that names one test or benchmark. The next file that somebody
 * adds would never run, and nobody would see it.
 * @param {Project} project
 * @returns {Finding[]} */
export const glob = ({ commands }) =>
  commands.flatMap(({ path, line, text }) =>
    [...text.matchAll(/[^\s'"`=]+[._](?:test|spec|bench)\.[cm]?[jt]sx?\b/g)]
      .filter(([file]) => !/[*{$<[]/.test(file))
      .map(([file]) => ({
        rule: "glob",
        path,
        line: line +
          text.slice(0, text.indexOf(file)).trimStart().split("\n").length - 1,
        message:
          `Select files with a pattern, not by name (${file}). A new file must run without a change here.`,
      }))
  );

/** Report an action that lives in the repository. A Mise task runs on every
 * machine; an action runs only on GitHub.
 * @param {Project} project
 * @returns {Finding[]} */
export const ownAction = ({ root: folder }) =>
  globSync(".github/actions/**/action.{yml,yaml}", { cwd: folder }).map((
    path,
  ) => ({
    rule: "own-action",
    path: path.replaceAll("\\", "/"),
    line: 1,
    message:
      "Make this a Mise task. A person can then run the same steps on their own machine.",
  }));

/** Report a workflow without a time limit or with rights that nobody listed.
 * GitHub lets a job run for six hours.
 * @param {Project} project
 * @returns {Finding[]} */
export const workflow = ({ workflows }) =>
  workflows.flatMap(({ path, text, value }) => {
    /** @type {Finding[]} */
    const found = [];
    const jobs = Object.entries(fields(value.jobs));
    for (const [name, item] of jobs) {
      const job = fields(item);
      // A job that calls another workflow takes its limits from there.
      if (job.uses !== undefined) continue;
      if (job["timeout-minutes"] === undefined) {
        found.push({
          rule: "job-timeout",
          path,
          line: lineOf(text, `\n  ${name}:`) + 1,
          message:
            `Give the job ${name} timeout-minutes. The default is six hours.`,
        });
      }
    }
    if (
      value.permissions === undefined &&
      jobs.some(([, job]) => fields(job).permissions === undefined)
    ) {
      found.push({
        rule: "workflow-permissions",
        path,
        line: 1,
        message:
          "Add permissions, such as contents: read. The default can write to the repository.",
      });
    }
    return found;
  });

/** Report a TypeScript project that also checks benchmarks. Tests own correctness,
 * so a benchmark has nothing that a type check could protect.
 * @param {Project} project
 * @returns {Finding[]} */
export function benchTypes({ root: folder }) {
  /** @param {string} pattern */
  const find = (pattern) =>
    globSync(pattern, {
      cwd: folder,
      exclude: (path) =>
        /(?:^|[\\/])(?:node_modules|\.\w+|fixtures|history)$/.test(
          String(path),
        ),
    });
  if (find("**/*.bench.ts").length === 0) return [];
  return find("**/tsconfig*.json").flatMap((path) => {
    const value = fields(parse(readFileSync(join(folder, path), "utf8")));
    const include = strings(value.include);
    const around = dirname(path);
    if (
      include.length === 0 || strings(value.exclude).some((item) =>
        item.includes(".bench.")
      ) ||
      !include.some((item) =>
        find(join(
          around,
          item.replace(/\/?$/, (end) => /[*.]/.test(item) ? end : "/**/*"),
        ))
          .some((file) => file.endsWith(".bench.ts"))
      )
    ) return [];
    return [{
      rule: "bench-types",
      path: path.replaceAll("\\", "/"),
      line: 1,
      message:
        'Add "**/*.bench.ts" to exclude. A test owns the result; a benchmark only measures.',
    }];
  });
}
