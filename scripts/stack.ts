import { strictOptions } from "../src/args.ts";
import { stack } from "../src/stacks.ts";

/** Print a read-only plan by default. A matching digest selects one registration. */
try {
  const options = strictOptions(["repo", "pulls", "apply"]);
  console.log(JSON.stringify(await stack(options), null, 2));
} catch (cause) {
  console.error(
    cause instanceof Error ? cause.message : "Could not inspect the stack.",
  );
  Deno.exitCode = 1;
}
