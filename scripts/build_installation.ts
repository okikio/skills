import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { strictOptions } from "../src/args.ts";
import { materializeInstallation } from "../src/installation.ts";

/** Whole-project installation is generated from this exact source checkout. */
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const selected = strictOptions(["out", "ref", "profile"]);
const output = selected.out;
const sourceRef = selected.ref;
const profile = selected.profile ?? "personal";
if (!output || !sourceRef) {
  throw new Error("Pass --out <new-directory> and --ref <source-revision>");
}
if (profile !== "personal" && profile !== "kaiju") {
  throw new Error("Profile must be personal or kaiju");
}
const manifest = await materializeInstallation(root, resolve(output), {
  sourceRef,
  profile,
});
console.log(
  JSON.stringify(
    {
      output: resolve(output),
      profile,
      files: manifest.files.length,
      sourceDigest: manifest.sourceDigest,
    },
    null,
    2,
  ),
);
