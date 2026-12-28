/** Read the manifests, tasks and workflows of one repository.
 * @module
 * Every rule gets the same project, so each file is read once. A file that cannot
 * be parsed is a finding of its own, because no other tool may read it either.
 */
import { existsSync, globSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fields } from "../project/jsonc.ts";
import {
  json,
  lineAt,
  type Parser,
  script,
  type Source,
  toml,
  yaml,
} from "./source.ts";

/** One replacement in a file. */
export interface Edit {
  start: number;
  end: number;
  text: string;
}

/** One problem, at a line that starts at 1. */
export interface Finding {
  rule: string;
  path: string;
  line: number;
  message: string;
  /** A better way, and no mistake. It is printed, and the command still succeeds. */
  isWarning?: boolean;
  fix?: Edit | undefined;
}

/** One package of the workspace, the root included. */
export interface Member {
  /** Path from the root, or an empty string for the root. */
  folder: string;
  name: string;
  /** Its `package.json`. */
  manifest: Source;
}

/** One command that a person or CI can start. */
export interface Command {
  /** The file that holds it. */
  path: string;
  line: number;
  text: string;
}

/** What the rules read. */
export interface Project {
  /** Absolute folder. */
  root: string;
  members: readonly Member[];
  /** `pnpm-workspace.yaml`. */
  workspace: Source | undefined;
  /** Every `deno.json` and `deno.jsonc`. */
  deno: readonly Source[];
  /** Every Mise config. */
  mise: readonly Source[];
  /** Every file task, with its text only. */
  tasks: readonly Source[];
  workflows: readonly Source[];
  commands: readonly Command[];
  /** Files that no parser accepts. */
  invalid: readonly Finding[];
}

/** Folders that hold copies, results and other people's code. */
const skipped = new Set([
  "node_modules",
  "vendor",
  "dist",
  "build",
  "coverage",
  "fixtures",
  "history",
  ".git",
  ".agents",
  ".claude",
  ".dist",
  ".tmp",
]);

/** Write a path with `/`, on every system. */
export const slashed = (path: string): string => path.replaceAll("\\", "/");

/** Return the strings of a value that is one string or a list. */
export const strings = (value: unknown): string[] =>
  [value].flat().filter((item) => typeof item === "string");

const withoutSlash = (path: string): string =>
  path.endsWith("/") ? path.slice(0, -1) : path;

/** Find files below a folder, sorted. Copies and results are left out. */
export function find(root: string, pattern: string | string[]): string[] {
  const isSkipped = (path: string) =>
    slashed(path).split("/").some((part) => skipped.has(part));
  return globSync(pattern, { cwd: root, exclude: isSkipped })
    .map(slashed)
    .filter((path) => statSync(join(root, path)).isFile())
    .sort();
}

/** List the manifests of a workspace: the root, and each folder that it names. */
function manifests(root: string, listed: readonly string[]): string[] {
  const at = (folder: string) => `${withoutSlash(folder)}/package.json`;
  const kept = listed.filter((item) => !item.startsWith("!")).map(at);
  const dropped = listed.filter((item) => item.startsWith("!"))
    .map((item) => at(item.slice(1)));
  const out = new Set(dropped.length ? find(root, dropped) : []);
  return find(root, ["package.json", ...kept]).filter((path) => !out.has(path));
}

/** Return the commands of a value. A parser gives the place of the value and not of
 * a line in it, so this looks for the first line of the command itself. */
const commandsOf = (source: Source, value: unknown): Command[] =>
  strings(value).map((text) => {
    const [first = ""] = text.trim().split("\n");
    const written = JSON.stringify(first).slice(1, -1);
    const place = [first, written].map((item) => source.text.indexOf(item));
    return {
      path: source.path,
      line: lineAt(source.text, Math.max(...place)),
      text,
    };
  });

/** Return the commands of a list of tasks. `field` holds the text of each one. */
const taskCommands = (source: Source, field: string): Command[] =>
  Object.values(fields(source.value.tasks)).flatMap((task) =>
    commandsOf(source, typeof task === "string" ? task : fields(task)[field])
  );

/** Return the commands of a workflow. */
const stepCommands = (source: Source): Command[] =>
  Object.values(fields(source.value.jobs)).flatMap((job) => {
    const { steps } = fields(job);
    if (!Array.isArray(steps)) return [];
    return steps.flatMap((step) => commandsOf(source, fields(step).run));
  });

/** Return each line of a script that is no comment. */
const lineCommands = ({ path, text }: Source): Command[] =>
  text.split("\n")
    .map((line, index) => ({ path, line: index + 1, text: line }))
    .filter(({ text: line }) => line.trim() && !line.startsWith("#"));

/** Read a project. It changes nothing, and it starts no program. */
export function read(root: string): Project {
  const invalid = new Map<string, Finding>();

  function load(path: string, parse: Parser): Source {
    const text = readFileSync(join(root, path), "utf8");
    try {
      return { path, text, ...parse(text) };
    } catch (error) {
      const reason = error instanceof Error
        ? error.message.split("\n", 1)[0]
        : "";
      invalid.set(path, {
        rule: "valid-file",
        path,
        line: 1,
        message: `No tool can read this file. ${reason}`,
      });
      return { path, text, ...script(text) };
    }
  }
  const all = (pattern: string | string[], parse: Parser): Source[] =>
    find(root, pattern).map((path) => load(path, parse));

  const [workspace] = all("pnpm-workspace.yaml", yaml);
  const own = existsSync(join(root, "package.json"))
    ? strings(load("package.json", json).value.workspaces)
    : [];
  const listed = [...strings(workspace?.value.packages), ...own];
  const members = manifests(root, listed).map((path) => {
    const manifest = load(path, json);
    const folder = dirname(path);
    return {
      folder: folder === "." ? "" : folder,
      name: String(manifest.value.name ?? ""),
      manifest,
    };
  });
  const deno = all("**/deno.{json,jsonc}", json);
  const mise = all([
    "**/{mise,.mise}.toml",
    "**/{.mise,mise,.config/mise}/config.toml",
  ], toml);
  const tasks = all(
    ["{.mise,mise}/tasks/**/*", ".config/mise/tasks/**/*"],
    script,
  );
  const workflows = all(".github/workflows/*.{yml,yaml}", yaml);
  return {
    root,
    members,
    workspace,
    deno,
    mise,
    tasks,
    workflows,
    commands: [
      ...members.flatMap(({ manifest }) =>
        Object.values(fields(manifest.value.scripts)).flatMap((text) =>
          commandsOf(manifest, text)
        )
      ),
      ...deno.flatMap((source) => taskCommands(source, "command")),
      ...mise.flatMap((source) => taskCommands(source, "run")),
      ...workflows.flatMap(stepCommands),
      ...tasks.flatMap(lineCommands),
    ],
    invalid: [...invalid.values()],
  };
}
