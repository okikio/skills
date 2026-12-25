# node:test: one test file for Deno, Node and Bun

Read this before you write a test, a fixture or a test command. [Testing](../testing.md) says
what a good test proves, and [@std/expect](std-expect.md) has the assertions. A frontend that
runs in Vitest keeps [Vitest](https://github.com/okikio/skills/blob/c9e7840b1eb3fc38715a244ae98eac5a4880d0c5/standard/skills/test-code/references/vitest.md).

`node:test` is in every runtime, so a test needs no runner and no configuration. The same
file runs with three commands:

```sh
deno test -P=test packages/
node --test "packages/**/*.test.ts"
bun test packages/
```

## Write a test

```ts
import { describe, it, test } from "node:test";
import { expect } from "@std/expect";
import * as queue from "./queue.ts";

describe("queue", () => {
  it("gives a job to one worker", async (t) => {
    const jobs = queue.open();
    t.after(() => jobs.close());
    await jobs.add({ id: "a" });

    expect(await jobs.claim("first")).toEqual({ id: "a" });
    expect(await jobs.claim("second")).toBeUndefined();
  });
});

test("a closed queue refuses a job", async () => {
  await using jobs = queue.open();
  await jobs.close();
  await expect(jobs.add({ id: "a" })).rejects.toThrow(queue.ClosedError);
});
```

- The name says the behavior, as a sentence. A reader of a failure sees only the name.
- One behavior in each test. The expected value is written by hand, not computed by the
  code under test.
- `queue.test.ts` stands beside `queue.ts`. A test that joins packages is in `tests/`.
- `describe` groups one subject. Do not nest it more than once.

## Which functions run where

Each row ran on 2026-12-25 with Node 26.15.1, Deno 2.9.10 and Bun 1.4.5.

| Function | Node | Deno | Bun |
| --- | --- | --- | --- |
| `test`, `it`, `describe`, `skip`, `todo` | Yes | Yes | Yes |
| `before`, `after`, `beforeEach`, `afterEach` | Yes | Yes | Yes |
| `t.test` with `await`, `t.after`, `t.signal`, `t.skip` | Yes | Yes | Yes |
| `{ timeout }`, `t.plan`, `t.fullName`, `getTestContext` | Yes | Yes | Yes |
| `t.mock.fn`, `t.mock.method`, `t.mock.timers` | Yes | Yes | Yes |
| `{ expectFailure: true }`, `{ tags }` | Yes | Accepted | Accepted |
| `t.waitFor` | Yes | **No** | Yes |
| `t.mock.module` | With `--experimental-test-module-mocks` | Yes | **No** |
| `{ concurrency: true }` on `describe` | Yes | **One at a time** | **One at a time** |
| `t.assert.snapshot` | Yes | **No** | **No** |

A file for all three uses only the rows with three times "Yes". `t.waitFor` is missing in Deno,
so write one small `until` in the fixtures of the project.

## Clean up

Tie each resource to the test that opens it. Then a failed assertion cannot leave it open:

1. `await using store = open()` when the resource has `Symbol.asyncDispose`.
2. `t.after(() => store.close())` for everything else. Write it directly after the open.
3. `before` and `after` for one expensive thing that a whole file shares, such as a
   database container. Give each test its own schema or its own rows.

Do not close it in the last line of the test. An assertion that fails skips that line.

A test is over when its promise settles. Always `await` `t.test(…)`. Node waits for a
subtest that you forgot; Deno and Bun stop with an error.

## Time

Never wait with a fixed sleep. It is slow on your machine and too short in CI.

| You wait for | Use |
| --- | --- |
| A deadline or a retry in your code | `t.mock.timers.enable({ apis: ["setTimeout", "Date"], now: 0 })`, then `tick(1000)` |
| Another process or a database | A loop with a limit that checks the state |
| An event | The promise of that event, with `t.signal` |

Pass `t.signal` to the operation, and set a `timeout` on a test that uses a network. There is
no default limit in Node.

Fake timers replace `setTimeout`, `setInterval`, `setImmediate` and `Date`. They do not
replace `Temporal.Now` or `performance.now`, so let such code take a clock.

## Mocks

Prefer a real thing: a value, an in-memory adapter, a container. A mock proves that your
code calls what you wrote, not that the call works.

```ts
test("sends one message for each member", async (t) => {
  const send = t.mock.fn(async (_to: string) => {});
  await notify(["ada", "lin"], { send });
  expect(send.mock.calls.map(({ arguments: [to] }) => to)).toEqual(["ada", "lin"]);
});
```

`t.mock` restores itself after the test. The global `mock` does not. `@std/expect` cannot read a
Node mock: `toHaveBeenCalledWith` works only with its own `fn()`. Read
`send.mock.calls`, as above.

Do not replace a module. Pass the dependency as an argument; the code is better, and the
test runs everywhere.

## Commands

| You want | Deno | Node |
| --- | --- | --- |
| A part, by name | `--filter "claim"` | `--test-name-pattern "claim"` |
| Several files at once | `--parallel` | On by default. `--test-concurrency` |
| Random order | `--shuffle` | `--test-randomize`, and `--test-random-seed` to repeat |
| Stop at the first failure | `--fail-fast` | No equal |
| Coverage | `--coverage` | `--experimental-test-coverage` |
| Again after a change | `--watch` | `--watch` |
| Refuse `only` | No equal. The lint rule `portable-test` reports it | `--test-forbid-only` |
| A part for each CI job | A [Mise shard](mise-tasks.md#control-a-run) | `--test-shard=1/4` |
| Failures again | None | `--test-rerun-failures=<file>` |

- Give a folder or a pattern, and quote it. Never name one file in a task or in CI.
- Node starts one process for each file. Deno uses one process, and a worker for each file with
  `--parallel`. So a file must not depend on what another one left behind.
- Deno checks types first. Give the type check its own task, and run the tests with
  `--no-check` only when that task runs beside them.
- Deno's sanitizers report a timer or a file that a `Deno.test` left open. They do not
  read everything that `node:test` starts, so close what you open.
- In Bun, all files share one module cache. Module state from one file is still there in
  the next.

## Tests with a container

- Start it with Testcontainers in `before`, and stop it in `after`.
- One container for a file, and a new database or schema for each test.
- PostgreSQL starts a temporary server first. Wait until it answers on TCP, not on the
  socket.
- Put these tests in their own suite, so `mise run test` stays fast.
- An agent, a container and a cloud account can be missing. Say so with
  `{ skip: "needs Docker" }`. A test that returns early counts as passed.

## Common mistakes

| Mistake | Result |
| --- | --- |
| `expect(promise).rejects.toThrow()` without `await` | The test passes before the check runs |
| `try { … } catch (error) { expect(error)… }` | It passes when nothing throws |
| An expected value from the function under test | It is always equal |
| `test.only` in a commit | Deno skips every other test, and the command succeeds |
| `Math.random()` or the clock without control | A failure that nobody can repeat. Print the seed |
| `performance.now()` with a limit | It fails on a busy machine. Speed is for a [benchmark](mitata.md) |
| `describe.skip` for months | Nobody knows if it works. Delete it, or repair it |

## Sources and limits

Node 26.15.1 [test runner](https://nodejs.org/docs/latest-v26.x/api/test.html). The table of
functions is from one file for each row, run in the three runtimes on Linux x64. "Accepted"
means that the runtime does not fail; the filter on tags was run only in the Node
documentation.
