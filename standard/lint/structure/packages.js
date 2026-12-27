/** Rules for `package.json`, `pnpm-workspace.yaml` and `deno.jsonc`.
 * @module
 * One file owns each version: the catalog for an outside package, the workspace
 * for our own, and `package.json` for npm packages that Deno also loads.
 */
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import {
  applyEdits,
  findNodeAtLocation,
  modify,
  parseTree,
} from "jsonc-parser";
import { fields, lineAt, lineOf } from "./project.js";

/** @typedef {import("./project.js").Project} Project */
/** @typedef {import("./project.js").Source} Source */
/** @typedef {import("./project.js").Finding} Finding */

/** The parts of a manifest that install a package. */
const groups = ["dependencies", "devDependencies", "optionalDependencies"];

/** Return the replacement that sets one JSON value, and keeps the rest as it is.
 * @param {Source} source
 * @param {string[]} path
 * @param {unknown} value */
function set({ text }, path, value) {
  const edits = modify(text, path, value, {
    formattingOptions: {
      insertSpaces: !/\n\t/.test(text),
      tabSize: 2,
      eol: "\n",
    },
  });
  return { start: 0, end: text.length, text: applyEdits(text, edits) };
}

/** Return the replacement of one string value.
 * @param {Source} source
 * @param {string[]} path
 * @param {string} value */
function put({ text }, path, value) {
  const tree = parseTree(text);
  const node = tree && findNodeAtLocation(tree, path);
  if (!node) return;
  return {
    start: node.offset,
    end: node.offset + node.length,
    text: JSON.stringify(value),
  };
}

/** Return the line of a JSON value.
 * @param {Source} source
 * @param {string[]} path */
function line({ text }, path) {
  const tree = parseTree(text);
  const node = tree && findNodeAtLocation(tree, path);
  return node ? lineAt(text, node.offset) : 1;
}

/** Read every catalog. The one without a name is `default`.
 * @param {Project} project
 * @returns {Map<string, import("./project.js").Fields>} */
function catalogs({ workspace }) {
  const named = Object.entries(fields(workspace?.value.catalogs))
    .map(([name, value]) => /** @type {const} */ ([name, fields(value)]));
  const plain = fields(workspace?.value.catalog);
  // pnpm 12 can keep settings beside the packages, under `entries`.
  const own = plain.entries ? fields(plain.entries) : plain;
  return new Map([
    ...(Object.keys(own).length
      ? [/** @type {const} */ (["default", own])]
      : []),
    ...named,
  ]);
}

/** Take the version of an outside package from the catalog, and our own packages
 * from the workspace. Two members can then never load two versions by accident.
 * @param {Project} project
 * @returns {Finding[]} */
export function catalog(project) {
  const known = catalogs(project);
  if (!project.workspace) return [];
  const names = new Set(project.members.map(({ name }) => name));
  return project.members.flatMap(({ manifest }) =>
    groups.flatMap((group) =>
      Object.entries(fields(manifest.value[group])).flatMap(
        ([name, version]) => {
          if (
            typeof version !== "string" ||
            /^(?:catalog|workspace|link|file|portal|git|https?|github|patch):|^git\+/
              .test(version)
          ) return [];
          const at = {
            path: manifest.path,
            line: line(manifest, [group, name]),
          };
          if (names.has(name)) {
            return [{
              ...at,
              rule: "workspace-version",
              message:
                `${name} is in this workspace. Write "workspace:*", or pnpm can download another copy.`,
              fix: put(manifest, [group, name], "workspace:*"),
            }];
          }
          if (known.size === 0) return [];
          const [found] = [...known].filter(([, entries]) => name in entries);
          // The default catalog has no name in a manifest.
          const catalog = found?.[0] ?? "default";
          const owner = catalog === "default"
            ? "catalog:"
            : `catalog:${catalog}`;
          const same = found?.[1][name] === version;
          return [{
            ...at,
            rule: "catalog",
            message: found
              ? `Write "${owner}" for ${name}.${
                same
                  ? ""
                  : ` The catalog has ${found[1][name]}, not ${version}.`
              }`
              : `Put ${name} ${version} in the catalog of pnpm-workspace.yaml, and write "catalog:" here.`,
            // Another version is a decision, so a person makes it.
            fix: same ? put(manifest, [group, name], owner) : undefined,
          }];
        },
      )
    )
  );
}

/** Report a catalog entry that nobody uses. `unused: prune` lets pnpm remove it. Updates and audits still read it.
 * @param {Project} project
 * @returns {Finding[]} */
export function unusedCatalog(project) {
  const { workspace } = project;
  if (!workspace) return [];
  const used = new Set(
    project.members.flatMap(({ manifest }) =>
      [...groups, "peerDependencies"].flatMap((group) =>
        Object.entries(fields(manifest.value[group])).map(([name, version]) =>
          `${/^catalog:(.*)$/.exec(String(version))?.[1] || "default"} ${name}`
        )
      )
    ),
  );
  for (
    const [name, version] of Object.entries(fields(workspace.value.overrides))
  ) {
    const [, group] = /^catalog:(.*)$/.exec(String(version)) ?? [];
    if (group !== undefined) used.add(`${group || "default"} ${name}`);
  }
  // YAML needs quotes around a name with a scope. Without a scope it has none.
  const written = (/** @type {string} */ name) => {
    const quoted = `'${name}'`;
    return workspace.text.includes(quoted) ? quoted : name;
  };
  return [...catalogs(project)].flatMap(([group, entries]) =>
    Object.keys(entries).filter((name) => !used.has(`${group} ${name}`))
      .map((name) => ({
        rule: "catalog-unused",
        path: workspace.path,
        line: lineOf(workspace.text, written(name)),
        message:
          `No package uses ${name} from the ${group} catalog. Remove it.`,
      }))
  );
}

/** Whether an import says only the version of a package. An alias or a part of a
 * package has no place in `package.json`.
 * @param {string} name
 * @param {string} value */
const isPackage = (name, value) =>
  value === `npm:${name}` || value.startsWith(`npm:${name}@`) &&
    !value.slice(name.length + 5).includes("/");

/** Report an npm package in `deno.json` beside a `package.json`. Two files then
 * own one version.
 * @param {Project} project
 * @returns {Finding[]} */
export function denoImports(project) {
  return project.deno.flatMap((source) => {
    if (!existsSync(join(project.root, dirname(source.path), "package.json"))) {
      return [];
    }
    return Object.entries(fields(source.value.imports)).flatMap(
      ([name, value]) => {
        if (typeof value !== "string" || !isPackage(name, value)) return [];
        return [{
          rule: "deno-npm",
          path: source.path,
          line: line(source, ["imports", name]),
          message:
            `Declare ${name} in the package.json beside this file. Deno reads it from there.`,
        }];
      },
    );
  });
}

/** Return each file that an `exports` value names, with its conditions.
 * @param {unknown} value
 * @param {string[]} path
 * @returns {{ file: string, path: string[] }[]} */
function targets(value, path) {
  if (typeof value === "string") return [{ file: value, path }];
  return Object.entries(fields(value)).flatMap(([key, item]) =>
    targets(item, [...path, key])
  );
}

/** Check what a package gives to others: ES modules, files that exist, and a
 * `types` condition that TypeScript reads before the code.
 * @param {Project} project
 * @returns {Finding[]} */
export function manifest(project) {
  return project.members.flatMap(({ folder, manifest: source }) => {
    const { value, path } = source;
    /** @type {Finding[]} */
    const found = [];
    /** @param {string} rule
     * @param {string} message
     * @param {string[]} [at]
     * @param {import("./project.js").Edit} [fix] */
    const add = (rule, message, at = [], fix) =>
      void found.push({ rule, path, line: line(source, at), message, fix });

    if (value.type !== "module") {
      add(
        "es-module",
        'Add "type": "module". Without it, Node reads a .js file as CommonJS.',
        ["type"],
        set(source, ["type"], "module"),
      );
    }
    if (folder === "" && project.members.length > 1 && value.private !== true) {
      add(
        "private-root",
        'Add "private": true, so nobody publishes the workspace itself.',
        [],
        set(source, ["private"], true),
      );
    }
    for (const { file, path: at } of targets(value.exports, ["exports"])) {
      // A build writes `dist`, so it can be absent before the first build.
      if (!file.startsWith("./") || /\*|^\.\/(?:dist|build)\//.test(file)) {
        continue;
      }
      if (!existsSync(join(project.root, folder, file))) {
        add("export-file", `${file} does not exist.`, at);
      }
    }
    for (const [name, item] of Object.entries(fields(value.exports))) {
      const order = Object.keys(fields(item));
      if (order.includes("types") && order[0] !== "types") {
        add(
          "export-order",
          "Put types first. TypeScript takes the first condition that fits.",
          ["exports", name],
        );
      }
      if (order.includes("default") && order.at(-1) !== "default") {
        add(
          "export-order",
          "Put default last. Nothing after it is ever read.",
          ["exports", name],
        );
      }
    }
    if (value.private !== true && value.name && folder !== "") {
      // `publish` in the Deno config beside it chooses the files too.
      const chosen = project.deno.some((item) =>
        dirname(item.path) === folder && item.value.publish !== undefined
      ) || fields(value.publishConfig).directory !== undefined;
      const missing = ["license", "exports", "files", "sideEffects"]
        .filter((field) =>
          value[field] === undefined && !(chosen && field === "files")
        );
      if (missing.length) {
        add(
          "publish-fields",
          `A published package also needs ${
            missing.join(", ")
          }. If nobody publishes it, add "private": true.`,
        );
      }
    }
    return found;
  });
}
