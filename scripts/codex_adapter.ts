import { stringArgument } from "../src/args.ts";
import * as codex from "../src/codex.ts";

const request = stringArgument("request");
const response = stringArgument("response");
const model = stringArgument("model");
const executable = Deno.env.get("SKILLOPT_CODEX_BIN") ?? "codex";
if (!request || !response || !model) {
  throw new Error(
    "Pass --request, --response, and --model to codex_adapter.ts",
  );
}
await codex.run(request, response, executable, model);
