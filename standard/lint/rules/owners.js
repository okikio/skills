/** Find the package that owns a file, and the names under which others import it.
 * @module
 * The rules about paths read `package.json`, `deno.json` and folder names. Every
 * answer is kept, so a run reads each folder once. Nothing is written.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";

/**
 * The package around a file.
 * @typedef {object} Owner
 * @property {string} root Absolute folder of the manifest.
 * @property {string} name Package name, or an empty string.
 * @property {readonly { name: string, folder: string }[]} roots What `#/` or `#src/` means, the
 * deepest folder first.
 * @property {ReadonlySet<string>} dependencies Names that the manifest declares.
 * @property {ReadonlyMap<string, string>} exported Import name of each exported file.
 */

/** @type {Map<string, Owner | undefined>} */
const owners = new Map();
/** @type {Map<string, readonly string[]>} */
const folders = new Map();
/** @type {Map<string, number>} */
const widths = new Map();

/** Read JSON that may have comments and trailing commas. An invalid file counts as empty.
 * @param {string} path
 * @returns {Record<string, unknown>} */
function json(path) {
  try {
    const text = readFileSync(path, "utf8").replace(
      /("(?:\\.|[^"\\])*")|\/\/.*|\/\*[\s\S]*?\*\/|,(?=\s*[}\]])/g,
      (_, string) => string ?? "",
    );
    return JSON.parse(text);
  } catch {
    return {};
  }
}

/** @param {unknown} value
 * @returns {Record<string, unknown>} */
function record(value) {
  if (!value || typeof value !== "object") return {};
  return /** @type {Record<string, unknown>} */ (value);
}

/** @param {string} root
 * @returns {Owner} */
function read(root) {
  const node = json(join(root, "package.json"));
  const deno = ["deno.json", "deno.jsonc"].map((name) => json(join(root, name)))
    .find((value) => Object.keys(value).length > 0) ?? {};
  const name = String(node.name ?? deno.name ?? "");
  const listed = node.exports ?? deno.exports ?? {};
  const exports = typeof listed === "string" ? { ".": listed } : record(listed);
  const roots = Object.entries({
    ...record(deno.imports),
    ...record(node.imports),
  }).flatMap(([name, target]) => {
    // `"#/*": "./*"` in package.json, and `"#/": "./"` in deno.json.
    const [, prefix] = /^(#[^*]*\/)\*?$/.exec(name) ?? [];
    const folder = typeof target === "string" &&
      /^(\.\/(?:[^*]*\/)?)\*?$/.exec(target)?.[1];
    if (!prefix || !folder) return [];
    return [{ name: prefix, folder: join(root, folder) }];
  }).sort((left, right) => right.folder.length - left.folder.length);
  return {
    root,
    name,
    roots,
    dependencies: new Set([
      ...["dependencies", "devDependencies", "peerDependencies"].flatMap(
        (field) => Object.keys(record(node[field])),
      ),
      ...Object.keys(record(deno.imports)),
    ]),
    // A conditional export has more than one file, so it is left out.
    exported: new Map(
      Object.entries(exports).flatMap(([path, file]) =>
        typeof file === "string"
          ? [[join(root, file), name + path.slice(1)]]
          : []
      ),
    ),
  };
}

/** Return the package around a folder.
 * @param {string} folder
 * @returns {Owner | undefined} */
export function owner(folder) {
  if (owners.has(folder)) return owners.get(folder);
  const parent = dirname(folder);
  const manifest = ["package.json", "deno.json", "deno.jsonc"].some((name) =>
    existsSync(join(folder, name))
  );
  const above = parent === folder ? undefined : owner(parent);
  const found = manifest ? read(folder) : above;
  owners.set(folder, found);
  return found;
}

/** Return the short name of a file, such as `#/store/rows.ts`, or nothing when no
 * mapping of its package reaches it.
 * @param {Owner} from
 * @param {string} path
 * @returns {string | undefined} */
export function own({ roots }, path) {
  for (const { name, folder } of roots) {
    const rest = relative(folder, path).replaceAll("\\", "/");
    if (!rest.startsWith("../")) return name + rest;
  }
}

/** List the code files of a folder, sorted.
 * @param {string} folder
 * @returns {readonly string[]} */
export function siblings(folder) {
  const known = folders.get(folder);
  if (known) return known;
  /** @type {string[]} */
  let names = [];
  try {
    names = readdirSync(folder).filter((name) => /\.[cm]?[jt]sx?$/.test(name))
      .sort();
  } catch {
    // An editor can lint a file that is not saved yet.
  }
  folders.set(folder, names);
  return names;
}

/** Return the line width of the formatter, so a fix never fights it. A config
 * without a width means 80, the default of `deno fmt`.
 * @param {string} folder
 * @returns {number} */
export function width(folder) {
  const known = widths.get(folder);
  if (known) return known;
  const parent = dirname(folder);
  const set = ["deno.json", "deno.jsonc", ".oxfmtrc.json", ".oxfmtrc.jsonc"]
    .map((name) => json(join(folder, name)))
    .map((config) => record(config.fmt).lineWidth ?? config.printWidth)
    .find((value) => typeof value === "number");
  const above = parent === folder ? 80 : width(parent);
  const found = typeof set === "number" ? set : above;
  widths.set(folder, found);
  return found;
}
