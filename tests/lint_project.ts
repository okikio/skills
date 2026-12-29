/**
 * Write the lint cases as a project, and compare what an engine says about it.
 *
 * `lint_test.ts` runs the rules through the plugin interface of Deno. The install
 * test runs this file as a program: it lints the project with the packed dependency
 * in Deno lint and in Oxlint, and gives the JSON output to `compare`.
 */
import { dirname, join } from "node:path";
import { cases, type LintCase } from "./lint_cases.ts";

/** Write every case below a folder: `bad/<number>` and `good/<number>`. */
export async function write(root: string): Promise<void> {
  /** Keep each case apart, because a rule can read the files beside it. */
  async function put(folder: string, files: Record<string, string>) {
    for (const [path, text] of Object.entries(files)) {
      const file = join(folder, path);
      await Deno.mkdir(dirname(file), { recursive: true });
      await Deno.writeTextFile(file, text);
    }
  }
  await Promise.all(cases.flatMap((item, index) => {
    const id = `${index}-${item.rule}`;
    const right = item.good === undefined ? [] : [put(join(root, "good", id), {
      ...item.files,
      [item.goodPath ?? item.path]: item.good,
    })];
    return [
      put(join(root, "bad", id), { ...item.files, [item.path]: item.bad }),
      ...right,
    ];
  }));
}

/** The part of the JSON output that Deno lint and Oxlint share. */
interface Output {
  diagnostics: { code: string; filename: string }[];
}

/** What somebody ran: nothing, `--fix`, or `--fix --fix-suggestions` in Oxlint. */
type State = "plain" | "repaired" | "suggested";

/** Return what a case has to look like. `--fix` leaves each suggestion alone. */
const textOf = (item: LintCase, state: State): string | undefined =>
  state === "suggested" ? item.suggested ?? item.fixed : item.fixed;

/** Compare each file with what its case expects after a repair. Both engines must
 * write the same text, so nobody gets another repair in the other linter. */
export async function differences(
  root: string,
  state: State,
): Promise<string[]> {
  const found = await Promise.all(cases.map(async (item, index) => {
    const id = `${index}-${item.rule}`;
    const text = await Deno.readTextFile(join(root, "bad", id, item.path));
    const expected = textOf(item, state) ?? item.bad;
    return text === expected ? [] : [`${id}: wrote ${text}`];
  }));
  return found.flat();
}

/** Compare the output of one engine with the cases. It returns one line for each
 * difference. After a repair, its case must be quiet. */
export function compare(output: Output, state: State): string[] {
  const seen = new Set(
    output.diagnostics.map(({ code, filename }) => {
      const [, kind, id] = /(?:^|\/)(bad|good)\/([^/]+)\//.exec(filename) ?? [];
      const rule = /^okikio[/(]([\w-]+)/.exec(code)?.[1];
      return `${kind} ${id} ${rule}`;
    }),
  );
  return cases.flatMap((item, index) => {
    const { rule } = item;
    const id = `${index}-${rule}`;
    const expected = state === "plain" || !textOf(item, state);
    return [
      ...(seen.has(`bad ${id} ${rule}`) === expected
        ? []
        : [`${id}: ${expected ? "not reported" : "not repaired"}`]),
      ...(seen.has(`good ${id} ${rule}`) ? [`${id}: reports right code`] : []),
    ];
  });
}

if (import.meta.main) {
  const [root, state] = Deno.args;
  if (!root) throw new TypeError("Name the folder for the cases.");
  if (!state) await write(root);
  else {
    const output = JSON.parse(await new Response(Deno.stdin.readable).text());
    if (state !== "plain" && state !== "repaired" && state !== "suggested") {
      throw new TypeError("Say plain, repaired or suggested.");
    }
    const wrong = compare(output, state);
    if (state !== "plain") wrong.push(...await differences(root, state));
    if (wrong.length) throw new Error(wrong.join("\n"));
  }
}
