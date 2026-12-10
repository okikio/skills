import { strictOptions } from "../src/args.ts";
import { compareGuidance } from "../src/comparison.ts";

/** Keep execution records local. Only the caller decides where to save a summary. */
const { input } = strictOptions(["input"]);
if (!input) throw new Error("Pass --input <matched-trials.json>");
console.log(
  JSON.stringify(
    compareGuidance(JSON.parse(await Deno.readTextFile(input))),
    null,
    2,
  ),
);
