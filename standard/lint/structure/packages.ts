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
import { specifierOf } from "../engine/imports.ts";
import { type Fields, fields } from "../project/jsonc.ts";
import type { Edit, Finding, Member, Project } from "./project.ts";
import type { Path, Source } from "./source.ts";

/** The parts of a manifest that install a package. */
const groups = ["dependencies", "devDependencies", "optionalDependencies"];
const plainCatalog = "catalog:";

/** How a version starts when no catalog can own it. */
const elsewhere = [
  "catalog:",
  "file:",
  "git+",
  "git:",
  "github:",
  "http:",
  "https:",
  "link:",
  "patch:",
  "portal:",
  "workspace:",
];

/** Return the replacement that adds one JSON value, and keeps the rest as it is. */
function add({ text }: Source, path: Path, value: unknown): Edit {
  const formattingOptions = {
    insertSpaces: !text.includes("\n\t"),
    tabSize: 2,
    eol: "\n",
  };
  const edits = modify(text, [...path], value, { formattingOptions });
  return { start: 0, end: text.length, text: applyEdits(text, edits) };
}

/** Return the replacement of one string value. */
function put({ text }: Source, path: Path, value: string): Edit | undefined {
  const tree = parseTree(text);
  const node = tree && findNodeAtLocation(tree, [...path]);
  if (!node) return;
  const { offset: start, length } = node;
  return { start, end: start + length, text: JSON.stringify(value) };
}

/** One catalog of the workspace. */
interface Catalog {
  /** The one without a name is `default`. */
  name: string;
  /** Where its entries stand in the file. */
  path: Path;
  entries: Fields;
}

/** Read every catalog that has entries. */
function catalogs({ workspace }: Project): Catalog[] {
  const plain = fields(workspace?.value.catalog);
  // pnpm 12 can keep settings beside the packages, under `entries`.
  const own = plain.entries
    ? { path: ["catalog", "entries"], entries: fields(plain.entries) }
    : { path: ["catalog"], entries: plain };
  const named = Object.entries(fields(workspace?.value.catalogs)).map((
    [name, value],
  ) => ({ name, path: ["catalogs", name], entries: fields(value) }));
  return Object.keys(own.entries).length
    ? [{ name: "default", ...own }, ...named]
    : named;
}

/** One line of a manifest that installs a package. */
interface Dependency {
  manifest: Source;
  group: string;
  name: string;
  version: string;
}

const dependenciesOf = ({ manifest }: Member): Dependency[] =>
  groups.flatMap((group) =>
    Object.entries(fields(manifest.value[group])).flatMap(([name, version]) =>
      typeof version === "string" ? [{ manifest, group, name, version }] : []
    )
  );

/** Take the version of an outside package from the catalog, and our own packages
 * from the workspace. Two members can then never load two versions by accident. */
export function catalog(project: Project): Finding[] {
  if (!project.workspace) return [];
  const known = catalogs(project);
  const names = new Set(project.members.map(({ name }) => name));

  function check({ manifest, group, name, version }: Dependency): Finding[] {
    if (elsewhere.some((start) => version.startsWith(start))) return [];
    const at = [group, name];
    const place = { path: manifest.path, line: manifest.lineOf(at) };
    if (names.has(name)) {
      return [{
        ...place,
        rule: "workspace-version",
        message:
          `${name} is in this workspace. Write "workspace:*", or pnpm can download another copy.`,
        fix: put(manifest, at, "workspace:*"),
      }];
    }
    if (known.length === 0) return [];
    const found = known.find(({ entries }) => name in entries);
    if (!found) {
      return [{
        ...place,
        rule: "catalog",
        message:
          `Put ${name} ${version} in the catalog of pnpm-workspace.yaml, and write "catalog:" here.`,
      }];
    }
    // The default catalog has no name in a manifest.
    const owner = found.name === "default"
      ? plainCatalog
      : plainCatalog + found.name;
    const listed = found.entries[name];
    const ask = `Write "${owner}" for ${name}.`;
    // Another version is a decision, so a person makes it.
    return [
      listed === version
        ? {
          ...place,
          rule: "catalog",
          message: ask,
          fix: put(manifest, at, owner),
        }
        : {
          ...place,
          rule: "catalog",
          message: `${ask} The catalog has ${listed}, not ${version}.`,
        },
    ];
  }
  return project.members.flatMap(dependenciesOf).flatMap(check);
}

/** Return the catalog that a version names. Another version still names the default
 * one: `catalog` asks for that, and one mistake is one finding. */
function catalogOf(version: unknown): string {
  const text = String(version);
  if (!text.startsWith(plainCatalog)) return "default";
  return text.slice(plainCatalog.length) || "default";
}

/** Report a catalog entry that nobody uses. `unused: prune` lets pnpm remove it.
 * Updates and audits still read it. */
export function unusedCatalog(project: Project): Finding[] {
  const { workspace } = project;
  if (!workspace) return [];
  const installed = project.members.flatMap(({ manifest: { value } }) =>
    [...groups, "peerDependencies"].flatMap((group) =>
      Object.entries(fields(value[group]))
    )
  );
  const replaced = Object.entries(fields(workspace.value.overrides))
    .filter(([, version]) => String(version).startsWith(plainCatalog));
  const used = new Set(
    [...installed, ...replaced].map(([name, version]) =>
      `${catalogOf(version)} ${name}`
    ),
  );
  return catalogs(project).flatMap(({ name: group, path, entries }) =>
    Object.keys(entries).filter((name) => !used.has(`${group} ${name}`))
      .map((name) => ({
        rule: "catalog-unused",
        path: workspace.path,
        line: workspace.lineOf([...path, name]),
        message:
          `No package uses ${name} from the ${group} catalog. Remove it.`,
      }))
  );
}

/** Whether an import says only the version of a package. An alias or a part of a
 * package has no place in `package.json`. */
function isPackage(name: string, value: string): boolean {
  const { scheme, name: target, path } = specifierOf(value);
  return scheme === "npm:" && target === name && path === "";
}

/** Report an npm package in `deno.json` beside a `package.json`. Two files then
 * own one version. */
export function denoImports(project: Project): Finding[] {
  return project.deno.filter(({ path }) =>
    existsSync(join(project.root, dirname(path), "package.json"))
  ).flatMap((source) =>
    Object.entries(fields(source.value.imports)).filter(([name, value]) =>
      typeof value === "string" && isPackage(name, value)
    ).map(([name]) => ({
      rule: "deno-npm",
      path: source.path,
      line: source.lineOf(["imports", name]),
      message:
        `Declare ${name} in the package.json beside this file. Deno reads it from there.`,
    }))
  );
}

/** One file that `exports` names, and where. */
interface Target {
  file: string;
  at: Path;
}

/** Return each file that an `exports` value names, with its conditions. */
function targets(value: unknown, at: Path): Target[] {
  if (typeof value === "string") return [{ file: value, at }];
  return Object.entries(fields(value)).flatMap(([key, item]) =>
    targets(item, [...at, key])
  );
}

/** Whether a file must be there before a build. A build writes `dist`. */
const isSource = (file: string): boolean =>
  file.startsWith("./") && !file.includes("*") &&
  !file.startsWith("./dist/") && !file.startsWith("./build/");

/** Check the order of the conditions of each export. */
function exportOrder({ path, value, lineOf }: Source): Finding[] {
  return Object.entries(fields(value.exports)).flatMap(([name, item]) => {
    const order = Object.keys(fields(item));
    const place = {
      rule: "export-order",
      path,
      line: lineOf(["exports", name]),
    };
    const isTypesLate = order.includes("types") && order[0] !== "types";
    const isDefaultEarly = order.includes("default") &&
      order.at(-1) !== "default";
    return [
      ...(isTypesLate
        ? [{
          ...place,
          message:
            "Put types first. TypeScript takes the first condition that fits.",
        }]
        : []),
      ...(isDefaultEarly
        ? [{
          ...place,
          message: "Put default last. Nothing after it is ever read.",
        }]
        : []),
    ];
  });
}

/** Check that a package which somebody can publish says enough about itself. */
function publishFields(
  { deno }: Project,
  { folder, manifest: { path, value } }: Member,
): Finding[] {
  if (value.private === true || !value.name || folder === "") return [];
  // `publish` in the Deno config beside it chooses the files too.
  const isChosen = fields(value.publishConfig).directory !== undefined ||
    deno.some((item) =>
      dirname(item.path) === folder && item.value.publish !== undefined
    );
  const wanted = ["license", "exports", "sideEffects"];
  if (!isChosen) wanted.splice(2, 0, "files");
  const missing = wanted.filter((field) => value[field] === undefined);
  if (missing.length === 0) return [];
  const list = missing.join(", ");
  return [{
    rule: "publish-fields",
    path,
    line: 1,
    message:
      `A published package also needs ${list}. If nobody publishes it, add "private": true.`,
  }];
}

/** Check what a package gives to others: ES modules, files that exist, and a
 * `types` condition that TypeScript reads before the code. */
export function manifest(project: Project): Finding[] {
  return project.members.flatMap((member) => {
    const { folder, manifest: source } = member;
    const { value, path } = source;
    const found: Finding[] = [];
    if (value.type !== "module") {
      found.push({
        rule: "es-module",
        path,
        line: source.lineOf(["type"]),
        message:
          'Add "type": "module". Without it, Node reads a .js file as CommonJS.',
        fix: add(source, ["type"], "module"),
      });
    }
    if (folder === "" && project.members.length > 1 && value.private !== true) {
      found.push({
        rule: "private-root",
        path,
        line: 1,
        message:
          'Add "private": true, so nobody publishes the workspace itself.',
        fix: add(source, ["private"], true),
      });
    }
    const absent = targets(value.exports, ["exports"]).filter(({ file }) =>
      isSource(file) && !existsSync(join(project.root, folder, file))
    ).map(({ file, at }) => ({
      rule: "export-file",
      path,
      line: source.lineOf(at),
      message: `${file} does not exist.`,
    }));
    return [
      ...found,
      ...absent,
      ...exportOrder(source),
      ...publishFields(project, member),
    ];
  });
}
