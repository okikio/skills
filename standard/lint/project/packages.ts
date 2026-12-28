/** Find the package that owns a file, and the names under which others import it.
 * @module
 * The rules about paths read `package.json`, `deno.json` and folder names. Every
 * answer is kept, so a run reads each folder once. Nothing is written.
 */
import { existsSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fields, readFields } from "./jsonc.ts";

/** What a name such as `#/` or `#src/` means. */
interface Root {
  name: string;
  /** Absolute folder. */
  folder: string;
}

/** The package around a file. */
export interface Package {
  /** Absolute folder of the manifest. */
  root: string;
  /** Package name, or an empty string. */
  name: string;
  /** The deepest folder comes first. */
  roots: readonly Root[];
  /** Names that the manifest declares. */
  dependencies: ReadonlySet<string>;
  /** Import name of each exported file. */
  exported: ReadonlyMap<string, string>;
}

const packages = new Map<string, Package | undefined>();
const denoFiles = ["deno.json", "deno.jsonc"];
const manifests = ["package.json", ...denoFiles];

/** Read one entry of `imports`: `"#/*": "./*"` in package.json, and `"#/": "./"` in
 * deno.json. */
function rootOf(root: string, name: string, target: unknown): Root[] {
  const prefix = name.endsWith("*") ? name.slice(0, -1) : name;
  if (!prefix.startsWith("#") || !prefix.endsWith("/")) return [];
  if (typeof target !== "string" || !target.startsWith("./")) return [];
  const folder = target.endsWith("*") ? target.slice(0, -1) : target;
  if (!folder.endsWith("/") || folder.includes("*")) return [];
  return [{ name: prefix, folder: join(root, folder) }];
}

function read(root: string): Package {
  const node = readFields(join(root, "package.json"));
  const deno = denoFiles.map((name) => readFields(join(root, name)))
    .find((value) => Object.keys(value).length > 0) ?? {};
  const name = String(node.name ?? deno.name ?? "");
  const listed = node.exports ?? deno.exports;
  const exports = typeof listed === "string" ? { ".": listed } : fields(listed);
  const imports = { ...fields(deno.imports), ...fields(node.imports) };
  return {
    root,
    name,
    roots: Object.entries(imports)
      .flatMap(([own, target]) => rootOf(root, own, target))
      .sort((left, right) => right.folder.length - left.folder.length),
    dependencies: new Set([
      ...["dependencies", "devDependencies", "peerDependencies"].flatMap(
        (field) => Object.keys(fields(node[field])),
      ),
      ...Object.keys(fields(deno.imports)),
    ]),
    // A conditional export has more than one file, so it is left out.
    exported: new Map(
      Object.entries(exports).flatMap(([path, file]) =>
        typeof file === "string"
          ? [[join(root, file), name + path.slice(1)] as const]
          : []
      ),
    ),
  };
}

/** Return the package around a folder. */
export function packageOf(folder: string): Package | undefined {
  if (packages.has(folder)) return packages.get(folder);
  const parent = dirname(folder);
  const isRoot = manifests.some((name) => existsSync(join(folder, name)));
  const above = parent === folder ? undefined : packageOf(parent);
  const found = isRoot ? read(folder) : above;
  packages.set(folder, found);
  return found;
}

/** Return the short name of a file, such as `#/store/rows.ts`, or nothing when no
 * mapping of its package reaches it. */
export function shortName(
  { roots }: Package,
  path: string,
): string | undefined {
  for (const { name, folder } of roots) {
    const rest = relative(folder, path).replaceAll("\\", "/");
    if (!rest.startsWith("../")) return name + rest;
  }
}
