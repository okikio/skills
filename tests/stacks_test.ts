import { expect } from "@std/expect";
import { describe, it } from "node:test";
import type { call, CallResultType } from "../src/command.ts";
import { stack } from "../src/stacks.ts";

/** The third layer can extend an existing two-member stack. */
const selection = { repo: "octocat/example", pulls: "10,20,30" };

/** Give adjacent PRs matching refs and full revisions, including a draft tip. */
function pull(number: number) {
  const branch = (layer: number) => ({
    ref: layer ? `layer-${layer}` : "main",
    sha: String(layer).padStart(40, "0"),
    repo: { full_name: selection.repo },
  });
  return {
    number,
    draft: number === 30,
    state: "open",
    html_url: `https://github.com/${selection.repo}/pull/${number}`,
    head: branch(number),
    base: branch(number - 10),
    body: "unrelated provider field",
  };
}

/** Return the observed result of a bounded child process without launching gh. */
function response(value: unknown, overrides: Partial<CallResultType> = {}) {
  return Promise.resolve({
    code: 0,
    success: true,
    timedOut: false,
    stdout: JSON.stringify(value),
    stderr: "",
    stdoutTruncated: false,
    stderrTruncated: false,
    ...overrides,
  });
}

/** Capture the actual gh argv so these tests exercise field encoding and routing. */
function repository(initial: number[] = []) {
  const state = {
    reads: [] as string[],
    writes: [] as string[][],
    members: initial,
    pulls: [10, 20, 30].map(pull),
    firstPage: [] as { number: number; pull_requests: { number: number }[] }[],
    afterWrite: () => {},
    failure: {} as Partial<CallResultType>,
  };
  const execute: typeof call = (command, args) => {
    expect(command).toBe("gh");
    expect(args.slice(0, 3)).toEqual(["api", "--hostname", "github.com"]);
    expect(args).toContain("X-GitHub-Api-Version: 2026-03-10");
    const path = args[9];
    const route = `repos/${selection.repo}/stacks`;
    if (args[4] === "POST") {
      state.writes.push(args.slice(9));
      state.members = [10, 20, 30];
      state.afterWrite();
      return response({ number: 42 }, state.failure);
    }
    expect(args[4]).toBe("GET");
    state.reads.push(path);
    if (path === `${route}/42`) {
      return response({
        number: 42,
        open: true,
        base: { ref: "main" },
        pull_requests: state.members.map(pull),
      });
    }
    if (path.startsWith(`${route}?`)) {
      if (path.endsWith("page=1") && state.firstPage.length) {
        return response(state.firstPage);
      }
      return response(
        state.members.length
          ? [{ number: 42, pull_requests: state.members.map(pull) }]
          : [],
      );
    }
    const pr = state.pulls.find((pr) =>
      path === `repos/${selection.repo}/pulls/${pr.number}`
    );
    if (!pr) throw new Error(`Unexpected path ${path}`);
    return response(pr);
  };
  return { execute, state };
}

describe("native GitHub stack registration", () => {
  it("plans without writes and verifies the exact stack and PR heads after one create", async () => {
    const { execute, state } = repository();
    const plan = await stack(selection, execute);
    expect(plan.operation).toBe("create");
    expect(plan.additions).toEqual([10, 20, 30]);
    expect(plan.members[2].draft).toBe(true);
    expect(JSON.stringify(plan)).not.toContain("unrelated provider field");
    expect(state.writes).toEqual([]);
    state.afterWrite = () => {
      state.reads = [];
    };
    const result = await stack(
      { ...selection, apply: plan.planDigest },
      execute,
    );
    expect(state.writes).toEqual([[
      "repos/octocat/example/stacks",
      "-F",
      "pull_requests[]=10",
      "-F",
      "pull_requests[]=20",
      "-F",
      "pull_requests[]=30",
    ]]);
    expect(result.operation).toBe("verified");
    expect(result.stackNumber).toBe(42);
    expect(result.stackUrl).toBe("https://github.com/octocat/example/stack/42");
    expect(state.reads.sort()).toEqual([
      "repos/octocat/example/pulls/10",
      "repos/octocat/example/pulls/20",
      "repos/octocat/example/pulls/30",
      "repos/octocat/example/stacks/42",
    ]);
    const current = await stack(selection, execute);
    expect(current.planDigest).toBe(result.planDigest);
    await stack({ ...selection, apply: current.planDigest }, execute);
    expect(state.writes).toHaveLength(1);
  });

  it("discovers a prefix on page two and appends only the missing suffix", async () => {
    const { execute, state } = repository([10, 20]);
    state.firstPage = Array.from(
      { length: 100 },
      (_, i) => ({ number: 100 + i, pull_requests: [{ number: 1000 + i }] }),
    );
    const plan = await stack(selection, execute);
    expect(state.reads).toContain(
      "repos/octocat/example/stacks?per_page=100&page=2",
    );
    expect(plan.operation).toBe("append");
    expect(plan.stackNumber).toBe(42);
    await stack({ ...selection, apply: plan.planDigest }, execute);
    expect(state.writes).toEqual([[
      "repos/octocat/example/stacks/42/add",
      "-F",
      "pull_requests[]=30",
    ]]);
  });

  it("rejects partial or reordered selections before invoking a mutation", async () => {
    for (const ids of [[10, 30], [20, 30], [10, 20, 30, 40]]) {
      const { execute, state } = repository(ids);
      await expect(stack(selection, execute)).rejects.toThrow(
        /complete existing stack/,
      );
      expect(state.writes).toEqual([]);
    }
  });

  it("rejects bad options without calling GitHub", async () => {
    const { execute, state } = repository();
    for (
      const change of [
        { repo: "example/.." },
        { pulls: "10,10" },
        { pulls: "10" },
        { pulls: "1,2e3" },
        { apply: "yes" },
        { force: true },
      ]
    ) {
      await expect(stack({ ...selection, ...change }, execute)).rejects.toThrow(
        /--repo/,
      );
    }
    expect(state.reads).toEqual([]);
    expect(state.writes).toEqual([]);
  });

  it("rejects changed PR links, forks, cycles, closed PRs and disconnected revisions", async () => {
    for (
      const mutate of [
        (pr: ReturnType<typeof pull>) => pr.html_url += "1",
        (pr: ReturnType<typeof pull>) =>
          pr.head.repo.full_name = "other/example",
        (pr: ReturnType<typeof pull>) => pr.head.ref = "main",
        (pr: ReturnType<typeof pull>) => pr.state = "closed",
        (pr: ReturnType<typeof pull>) => pr.base.sha = "a".repeat(40),
      ]
    ) {
      const { execute, state } = repository();
      mutate(state.pulls[1]);
      await expect(stack(selection, execute)).rejects.toThrow();
      expect(state.writes).toEqual([]);
    }
  });

  it("invalidates a reviewed digest after a push or concurrent registration", async () => {
    const { execute, state } = repository();
    const { planDigest: apply } = await stack(selection, execute);
    state.pulls[2].head.sha = "b".repeat(40);
    await expect(stack({ ...selection, apply }, execute)).rejects.toThrow(
      /plan changed/,
    );
    state.pulls[2] = pull(30);
    state.members = [10, 20];
    await expect(stack({ ...selection, apply }, execute)).rejects.toThrow(
      /plan changed/,
    );
    expect(state.writes).toEqual([]);
  });

  it("requires rediscovery after a timeout, conflict or truncated response and never repeats POST", async () => {
    for (
      const failure of [{ timedOut: true }, {
        success: false,
        stderr: "HTTP 409",
      }, { stdoutTruncated: true }]
    ) {
      const { execute, state } = repository([10, 20]);
      const { planDigest: apply } = await stack(selection, execute);
      state.failure = failure;
      await expect(stack({ ...selection, apply }, execute)).rejects.toThrow(
        /Inspect without --apply/,
      );
      expect((await stack(selection, execute)).operation).toBe("verified");
      expect(state.writes).toHaveLength(1);
    }
  });

  it("refuses success if membership or a branch changes during the write", async () => {
    for (const changeStack of [true, false]) {
      const { execute, state } = repository();
      const { planDigest: apply } = await stack(selection, execute);
      state.afterWrite = () => {
        if (changeStack) state.members = [10, 30, 20];
        else state.pulls[0].base.sha = "c".repeat(40);
      };
      await expect(stack({ ...selection, apply }, execute)).rejects.toThrow(
        /Registration unconfirmed/,
      );
      expect(state.writes).toHaveLength(1);
    }
  });
});
