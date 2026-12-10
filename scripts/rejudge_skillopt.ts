import { dirname, isAbsolute, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { stringArgument } from "../src/args.ts";
import * as rejudge from "../src/rejudge.ts";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
function inside(input: string | undefined): string {
  if (!input) throw new Error("Pass --workspace and --run");
  const path = resolve(root, input);
  const relation = relative(root, path);
  if (isAbsolute(relation) || relation.startsWith("..")) {
    throw new Error("Inputs must remain inside the repository");
  }
  return path;
}
await rejudge.retry(
  root,
  inside(stringArgument("workspace")),
  inside(stringArgument("run")),
);
