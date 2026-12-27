/** Read the manifests, tasks and workflows of one repository.
 * @module
 * Every rule gets the same project, so each file is read once. A file that cannot
 * be parsed is a finding of its own, because no other tool may read it either.
 */
import { existsSync, globSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { getNodeValue, parseTree } from "jsonc-parser";
import { parse as parseToml } from "smol-toml";
import { parseDocument } from "yaml";

/** @typedef {{ start: number, end: number, text: string }} Edit One replacement in a file. */
/** @typedef {{ rule: string, path: string, line: number, message: string, fix?: Edit }} Finding One problem, at a line that starts at 1. */
/** @typedef {Record<string, unknown>} Fields */

/**
 * One file with its text and its parsed value.
 * @typedef {object} Source
 * @property {string} path Path from the root, with `/`.
 * @property {string} text
 * @property {Fields} value An empty object when the file is invalid.
 */

/**
 * One package of the workspace, the root included.
 * @typedef {object} Member
 * @property {string} folder Path from the root, or an empty string for the root.
 * @property {string} name
 * @property {Source} manifest Its `package.json`.
 */

/**
 * One command that a person or CI can start.
 * @typedef {object} Command
 * @property {string} path The file that holds it.
 * @property {number} line
 * @property {string} text
 */

/**
 * What the rules read.
 * @typedef {object} Project
 * @property {string} root Absolute folder.
 * @property {readonly Member[]} members
 * @property {Source | undefined} workspace `pnpm-workspace.yaml`.
 * @property {readonly Source[]} deno Every `deno.json` and `deno.jsonc`.
 * @property {readonly Source[]} mise Every Mise config.
 * @property {readonly Source[]} tasks Every file task, with its text only.
 * @property {readonly Source[]} workflows
 * @property {readonly Command[]} commands
 * @property {readonly Finding[]} invalid Files that no parser accepts.
 */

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

/** Return the fields of an object. Anything else has none.
 * @param {unknown} value
 * @returns {Fields} */
export function fields(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return /** @type {Fields} */ (value);
}

/** Return the strings of a value that is one string or a list.
 * @param {unknown} value
 * @returns {string[]} */
export const strings = (value) =>
  [value].flat().filter((item) => typeof item === "string");

/** Return the line of a position. Lines start at 1.
 * @param {string} text
 * @param {number} index */
export const lineAt = (text, index) =>
  text.slice(0, Math.max(index, 0)).split("\n").length;

/** Return the line of the first match, or 1 when the text does not have it.
 * @param {string} text
 * @param {string} part */
export const lineOf = (text, part) => lineAt(text, text.indexOf(part));

/** Read a project. It changes nothing, and it starts no program.
 * @param {string} root
 * @returns {Project} */
export function read(root) {
  /** @type {Finding[]} */
  const invalid = [];

  /** @param {string} path
   * @param {(text: string) => unknown} parse
   * @returns {Source} */
  function load(path, parse) {
    const text = readFileSync(join(root, path), "utf8");
    try {
      return { path, text, value: fields(parse(text)) };
    } catch (error) {
      const message = error instanceof Error
        ? error.message.split("\n", 1)[0]
        : "";
      invalid.push({
        rule: "valid-file",
        path,
        line: 1,
        message: `No tool can read this file. ${message}`,
      });
      return { path, text, value: {} };
    }
  }
  /** @param {string} text */
  function json(text) {
    /** @type {import("jsonc-parser").ParseError[]} */
    const errors = [];
    const tree = parseTree(text, errors, { allowTrailingComma: true });
    const [first] = errors;
    if (first) {
      throw new SyntaxError(`Line ${lineAt(text, first.offset)} is not JSON.`);
    }
    return tree && getNodeValue(tree);
  }
  /** @param {string} text */
  function yaml(text) {
    const document = parseDocument(text);
    if (document.errors[0]) throw document.errors[0];
    return document.toJS();
  }
  /** @param {string | string[]} pattern */
  const find = (pattern) =>
    globSync(pattern, {
      cwd: root,
      exclude: (path) =>
        String(path).split(/[\\/]/).some((part) => skipped.has(part)),
    }).map((path) => path.replaceAll("\\", "/")).filter((path) =>
      statSync(join(root, path)).isFile()
    ).sort();
  /** @param {string | string[]} pattern
   * @param {(text: string) => unknown} parse */
  const all = (pattern, parse) =>
    find(pattern).map((path) => load(path, parse));

  const [workspace] = all("pnpm-workspace.yaml", yaml);
  const listed = [
    ...strings(workspace?.value.packages),
    ...(existsSync(join(root, "package.json"))
      ? strings(load("package.json", json).value.workspaces)
      : []),
  ];
  const kept = listed.filter((item) => !item.startsWith("!"));
  const dropped = listed.filter((item) => item.startsWith("!"))
    .map((item) => `${item.slice(1).replace(/\/$/, "")}/package.json`);
  const out = new Set(dropped.length ? find(dropped) : []);
  const manifests = new Set(
    find([
      "package.json",
      ...kept.map((item) => `${item.replace(/\/$/, "")}/package.json`),
    ]).filter((path) => !out.has(path)),
  );
  const members = [...manifests].map((path) => {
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
  ], parseToml);
  const tasks = find(["{.mise,mise}/tasks/**/*", ".config/mise/tasks/**/*"])
    .map((path) => load(path, () => ({})));
  const workflows = all(".github/workflows/*.{yml,yaml}", yaml);

  /** @type {Command[]} */
  const commands = [];
  /** @param {Source} source
   * @param {unknown} value */
  function collect(source, value) {
    for (const text of strings(value)) {
      const [first = ""] = text.trim().split("\n");
      commands.push({
        path: source.path,
        line: lineOf(source.text, JSON.stringify(first).slice(1, -1)),
        text,
      });
    }
  }
  for (const { manifest } of members) {
    collect(manifest, Object.values(fields(manifest.value.scripts)));
  }
  for (const source of deno) {
    for (const task of Object.values(fields(source.value.tasks))) {
      collect(source, typeof task === "string" ? task : fields(task).command);
    }
  }
  for (const source of mise) {
    for (const task of Object.values(fields(source.value.tasks))) {
      collect(source, typeof task === "string" ? task : fields(task).run);
    }
  }
  for (const source of workflows) {
    for (const job of Object.values(fields(source.value.jobs))) {
      const { steps } = fields(job);
      for (const step of Array.isArray(steps) ? steps : []) {
        collect(source, fields(step).run);
      }
    }
  }
  for (const task of tasks) {
    task.text.split("\n").forEach((text, index) => {
      if (text.trim() && !text.startsWith("#")) {
        commands.push({ path: task.path, line: index + 1, text });
      }
    });
  }
  return {
    root,
    members,
    workspace,
    deno,
    mise,
    tasks,
    workflows,
    commands,
    // The root manifest is read twice, once for its list of members.
    invalid: [...new Map(invalid.map((item) => [item.path, item])).values()],
  };
}
