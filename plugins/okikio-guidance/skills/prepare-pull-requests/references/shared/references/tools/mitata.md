# Mitata: write and read a benchmark

Read this before you write or change a `*.bench.ts` file, or before you use a number from
one. [Benchmarking rules](../benchmarks.md) say which question deserves a benchmark, and how
to compare fairly.

A benchmark answers one question about speed. It has one mode: it measures. A test checks the
result, so the file has no assertion, no argument and no `--check`. Nothing checks its types,
and no pull request waits for it. If it breaks, it fails when a person runs it.

## Write one

```ts
/** How does the time to read a CSV grow with its rows? File access is not included. */
import { bench, do_not_optimize, group, run } from "mitata";
import * as csv from "./csv.ts";

/** Build the CSV text with the given number of rows. */
const text = (rows: number) => "id,total\n" + "a,1\n".repeat(rows);

/** What Mitata gives a generator. It does not export this type. */
interface StateType {
  /** Read the value of one argument by its name. */
  get(name: string): number;
}

group("parse", () => {
  bench("rows: $rows", function* (state: StateType) {
    const input = text(state.get("rows"));
    yield () => do_not_optimize(csv.parse(input));
  }).range("rows", 10, 10_000, 10);
});

await run({ throw: true });
```

The file is the program: `node csv.bench.ts`, `deno run csv.bench.ts` or `bun csv.bench.ts`. There is no
runner to configure.

- The first comment has the question, and what the time leaves out.
- Do the setup before `yield`. Mitata measures only the function that you yield.
- Wrap the result of synchronous code in `do_not_optimize`. Mitata drops what a function
  returns, so V8 can drop the work too. The lint rule `kept-result` reports it. A function that returns a
  promise is written as `async () => await load()`.
- Name the group for the case, and each benchmark for the thing that differs.
- End with `run({ throw: true })`. Without it, a broken benchmark is one line in the report,
  and the command succeeds.
- Put the file beside the code. A benchmark that needs a database or several packages is in
  `bench/` at the root.

## The parts

| Part | Use |
| --- | --- |
| `bench(name, fn)` | One measurement. `$rows` in the name takes the value of that argument |
| `group(name, fn)` | A title around some benchmarks |
| `summary(fn)` | Prints how much faster each one is. Use it for two ways to do the same work, not for two sizes. Put the current code first and call `.baseline()` on it |
| `boxplot`, `barplot`, `lineplot` | A picture. `lineplot` fails in 1.0.34 when the output has no color |
| `compact(fn)` | One short line for each |
| `run(options)` | Starts everything. Call it once, at the end |
| `do_not_optimize(value)` | Uses a value, so that V8 cannot remove the work that made it |
| `measure(fn, options)` | One measurement without a report, with its own limits |

| Method of a benchmark | Use |
| --- | --- |
| `.args("rows", [10, 1000])` | Your own values |
| `.args({ rows: [10, 1000], format: ["csv", "json"] })` | Every combination |
| `.range("rows", 1, 1000, 10)` | 1, 10, 100, 1000. The factor is 8 unless you say it |
| `.dense_range("rows", 0, 100, 25)` | Equal steps |
| `.baseline()` | The one that the others are compared with |
| `.gc("inner")` | A collection before each call. See the mistakes below |
| `.gc(false)` | No collection at all |
| `.name(text)`, `.highlight("cyan")`, `.compact()` | How it looks |

| Option of `run` | Use |
| --- | --- |
| `throw: true` | Always |
| `filter: /parse/` | Only some names |
| `format: "json"` | Data for another program. Also `"markdown"` and `"quiet"` |
| `observe`, `print`, `colors` | Your own output |

`run` returns `{ context, benchmarks }` with every sample, so a program can compare two runs.

## What a generator can yield

```ts
bench("lookup", function* () {
  const index = build(10_000);
  yield {
    // Mitata calls this outside the time, once for each call.
    0: () => Math.floor(Math.random() * 10_000),
    bench: (key: number) => do_not_optimize(index.get(key)),
  };
});
```

| Field | Meaning |
| --- | --- |
| `bench` | The measured function |
| `0`, `1`, … | A function that makes each argument, outside the time. V8 then cannot assume the input |
| `manual` | A function that returns its own time in nanoseconds, for work that ends elsewhere |
| `concurrency` | How many calls run at once. An argument with this name does the same |
| `heap: false` | No memory line. Use it for a query or a request |
| `counters: false` | No hardware counters |

A generator yields once. Code after `yield` is cleanup, but it does not run when the measured
function throws. Open a database outside, with `await using`.

## Read the result

```text
benchmark                   avg (min … max) p75 / p99    (min … top 1%)
rows: 1000                    44.99 µs/iter  44.51 µs  ▇█▂
```

- `avg` includes every pause. `p75` is what you usually get. Compare `p75`, and look at the
  shape: two hills mean that two different things happen.
- A time below one nanosecond means that V8 removed the work. Mitata marks some of them with `!`,
  but not all: a lookup in a `Map` read as 0.43 ns without a mark, and as 21 ns with
  `do_not_optimize`.
- Mitata stops after 12 calls or 0.64 seconds, whichever is later. For a call of 60 ms, `p99` is
  the slowest of about eleven. It is not a real percentile.
- Compare numbers from one run, on one machine, with nothing else running. Never compare two
  machines, or CI with your laptop.
- A difference under 5% is noise until several runs say the same.

## Numbers that are wrong without a warning

The lint rule [`bench-setup`](lint.md#data-and-resources) finds test data that the measured
function makes itself.

| Mistake | What happens |
| --- | --- |
| The function returns a query builder or another thenable, not a `Promise` | Mitata does not wait. A page of a database reads as 160 ns. Use an `async` function |
| A returned value, without `do_not_optimize` | V8 removes the call. The time is that of an empty function |
| The measured function has a parameter | Mitata reads it as an iterator benchmark. Take values from `state.get` before `yield` |
| `.gc("inner")` on fast code | The collection also cools the code. One case read 415 µs with it and 15 µs without |
| A constant input | V8 computes the answer once. Give the input through `0` |
| Two sizes in one table | The database scans all rows for both. Give each size its own data |
| A fallback in the code | The slow path is measured under the name of the fast one. Make it throw |
| The first call opens a connection | One sample is very slow. Open it before `yield` |
| Hardware counters in a virtual machine | They are `NaN`. `@mitata/counters` needs a real processor |

`bench` has no option for more samples. Use `measure`, and print the result yourself:

```ts
import { measure } from "mitata";

const stats = await measure(async () => await load(), { min_samples: 200, min_cpu_time: 2e9 });
console.log(stats.p50, stats.p99);
```

## Before you say that something is faster

1. The tests pass for both versions.
2. The input has the size that users have, and one that is ten times larger.
3. The result is stable in three runs.
4. You can name the reason: fewer copies, one request less, no regular expression.
5. The change is worth its code. A function that runs once needs no optimization.

Write the date, the runtime and the numbers beside the decision, and not in the benchmark.

## Sources and limits

Mitata 1.0.34, [source](https://github.com/evanwashere/mitata) read completely. The examples and the
mistakes ran with Node 26.15.1 and Deno 2.9.10 on Linux x64 on 2026-12-25.
