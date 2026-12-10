import { join, sep } from "node:path";

/** Install the isolated, dependency-free Deno reader used by native rollouts. */
export async function install(
  skillsRoot: string,
  runtime: string,
): Promise<string[]> {
  const root = await Deno.realPath(join(skillsRoot, "skills"));
  const path = join(runtime, "read_skill.mjs");
  const source = [
    `const root = ${JSON.stringify(root)};`,
    'if (Deno.args.length !== 1) throw new Error("Read one resource per invocation: <skill>/SKILL.md or <skill>/<document>.md");',
    'const name = Deno.args[0].replace(/^\\.agents\\/skills\\//, "");',
    'if (!/^[a-z0-9-]+\\/(?:[a-zA-Z0-9._-]+\\/)*[a-zA-Z0-9._-]+\\.md$/.test(name) || name.split("/").some(part => part === "." || part === "..")) throw new Error("Invalid skill read");',
    'const path = await Deno.realPath(root + "/" + name);',
    `if (!path.startsWith(root + ${
      JSON.stringify(sep)
    })) throw new Error("Skill read escapes installed resources");`,
    "const bytes = await Deno.readFile(path);",
    'const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));',
    'const sha256 = Array.from(digest, (value) => value.toString(16).padStart(2, "0")).join("");',
    'console.log("SKILLOPT_READ " + JSON.stringify({ path: name, sha256 }));',
    'console.log(new TextDecoder("utf-8", { fatal: true }).decode(bytes));',
  ].join("\n");
  await Deno.writeTextFile(path, source);
  return [
    Deno.execPath(),
    "run",
    "--quiet",
    "--no-config",
    "--no-lock",
    `--allow-read=${root}`,
    path,
  ];
}

/** Quote fixed reader arguments for display in a shell instruction. */
export function commandText(args: readonly string[]): string {
  return args.map((value) => "'" + value.replaceAll("'", "'\\''") + "'").join(
    " ",
  );
}
