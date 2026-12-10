import { expect } from "@std/expect";

/** Keep subprocess assertions independent of the shell and the user's Git settings. */
export async function git(root: string, ...args: string[]): Promise<void> {
  const output = await new Deno.Command("git", {
    cwd: root,
    args: [
      "-c",
      "user.name=Installation tests",
      "-c",
      "user.email=fixture@example.invalid",
      "-c",
      "commit.gpgsign=false",
      "-c",
      "core.hooksPath=/dev/null",
      ...args,
    ],
    stdout: "piped",
    stderr: "piped",
  }).output();
  expect(output.code, new TextDecoder().decode(output.stderr)).toBe(0);
}
