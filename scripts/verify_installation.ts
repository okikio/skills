import { resolve } from "node:path";
import { strictOptions } from "../src/args.ts";
import { verifyInstallation } from "../src/installation_integrity.ts";

/** Verification reads the installed bytes, not the source tree that built them. */
const selected = strictOptions(["root"]);
const root = resolve(selected.root ?? Deno.cwd());
const result = await verifyInstallation(root);
console.log(
  `Verified ${result.files.length} installed files for ${result.profile}; native host loading remains a separate check.`,
);
