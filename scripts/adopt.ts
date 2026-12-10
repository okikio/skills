import { fileURLToPath } from "node:url";
import { adopt } from "../src/adoption.ts";
import { strictOptions } from "../src/args.ts";

/** Separate the opt-in write flag from required values. A typo must never apply. */
const args = Deno.args.filter((argument) => argument !== "--apply");
const flags = Deno.args.length - args.length;
const { root, profile } = strictOptions(["root", "profile"], args);
if (!root || (profile !== "personal" && profile !== "kaiju") || flags > 1) {
  throw new Error(
    "Usage: adopt --root PATH --profile personal|kaiju [--apply]",
  );
}
const source = fileURLToPath(new URL("../", import.meta.url));
console.log(
  JSON.stringify(await adopt(source, root, profile, flags === 1), null, 2),
);
