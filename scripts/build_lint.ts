/**
 * Build the installable lint package from its TypeScript source.
 *
 * Deno and Node read the source as it is. Neither one removes the types from a file
 * in `node_modules`, so an installed package needs JavaScript. tsdown writes one file
 * for each entry, and that also starts faster than fifty small modules. Nobody edits
 * the result: the `publish` task puts it on the `install` branch.
 */
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "tsdown";
import { strictOptions } from "../src/args.ts";

const source = join(
  dirname(fileURLToPath(import.meta.url)),
  "../standard/lint",
);

/** Write each path of a manifest or a preset as the build names it. */
function built(text: string): string {
  const value = JSON.parse(text, (_, item) => {
    const isSource = typeof item === "string" && item.startsWith("./") &&
      item.endsWith(".ts");
    return isSource ? `${item.slice(0, -".ts".length)}.js` : item;
  });
  return `${JSON.stringify(value, null, 2)}\n`;
}

/** Build the package into a new folder, ready for `npm pack`. `gitHead` is the field
 * in which npm keeps the commit, so a project can see which guidance it belongs to. */
export async function buildLint(
  output: string,
  gitHead?: string,
): Promise<void> {
  await build({
    config: false,
    cwd: source,
    entry: {
      "plugin": "plugin.ts",
      "structure/mod": "structure/mod.ts",
      "structure/cli": "structure/cli.ts",
    },
    platform: "node",
    target: "node22.18",
    dts: { generator: "oxc" },
    fixedExtension: false,
    outDir: output,
    logLevel: "warn",
  });
  for (const name of ["package.json", "oxlint.json", "strict.json"]) {
    const text = await Deno.readTextFile(join(source, name));
    await Deno.writeTextFile(join(output, name), built(text));
  }
  if (gitHead) {
    const path = join(output, "package.json");
    const manifest = JSON.parse(await Deno.readTextFile(path));
    const text = JSON.stringify({ ...manifest, gitHead }, null, 2);
    await Deno.writeTextFile(path, `${text}\n`);
  }
  await Deno.copyFile(join(source, "LICENSE"), join(output, "LICENSE"));
}

if (import.meta.main) {
  const { out } = strictOptions(["out"]);
  if (!out) throw new TypeError("Pass --out <new-directory>");
  await buildLint(resolve(out));
}
