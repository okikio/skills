# @std/expect: what each assertion really compares

Read this before you compare an object, an error or a date in a test. The file runs with
[node:test](node-test.md).

`@std/expect` has the names of Jest, without Jest. It throws an error when the check fails,
and it knows nothing about the runner. That is why it works in Deno, Node and Bun.

```ts
import { expect } from "@std/expect";

expect(rows).toEqual([{ id: "a", total: 3 }]);
await expect(open("missing")).rejects.toThrow(NotFoundError);
```

Install it with `pnpm add --save-dev jsr:@std/expect`.

## Choose the assertion

| You check | Write |
| --- | --- |
| A number, a string, a boolean, or the same object | `toBe(3)` |
| An object or an array | `toEqual({ … })` |
| The same, and also `undefined` fields and the class | `toStrictEqual({ … })` |
| Some fields of an object | `toMatchObject({ status: "open" })` |
| One item of a list | `toContainEqual({ id: "a" })`. `toContain` compares objects by identity |
| A value that you do not know | `toEqual({ id: expect.any(String), total: 3 })` |
| A decimal number | `toBeCloseTo(0.3)`. Two decimals, unless you say more |
| Text | `toMatch(/no rows/)` |
| Nothing | `toBeUndefined()` or `toBeNull()`. Not `toBeFalsy()`: `0` and `""` pass too |
| An error | `expect(() => parse("x")).toThrow(ParseError)` |
| An error from a promise | `await expect(load()).rejects.toThrow(LoadError)` |
| Calls | `fn()` from `@std/expect`, and `toHaveBeenCalledWith("a")` |

Compare the whole value when you can. `toHaveLength(2)` and `toBeDefined()` pass for a wrong
result, and the message does not help. The second argument of `expect` is a text for the
message: `expect(total, "after a refund").toBe(3)`.

## Values that it cannot compare

This is the trap. An object without fields that a program can list looks empty, and two
empty objects are equal. **These checks pass although the values are different:**

| Both sides are | `toEqual` and `toStrictEqual` | Compare in place of it |
| --- | --- | --- |
| `Temporal.PlainDate`, `Instant`, `Duration` and all of `Temporal` | Pass | `String(date)`, or `date.equals(other)` |
| A class with `#private` state | Pass | Its public values, or `toBe` for the same object |
| `Response`, `Request` | Pass | `status`, headers, and `await response.text()` |
| `Blob`, `File` | Pass | `await blob.bytes()` |
| `ArrayBuffer` | Pass | `new Uint8Array(buffer)` |
| `Promise` | Pass | `await` it |
| `Error` with the same message | Pass, also for another class or `cause` | `toThrow(ParseError)`, then `error.cause` |

It is also true deep inside an object: `toEqual([{ at: instant }])` does not check `at`.

The lint rule `blind-equal` finds the forms that it can see. For a project that uses
`Temporal`, teach `expect` once in a file that every test loads:

```ts
import { expect } from "@std/expect";

/** Compare Temporal values by their text. Without this, all of them are equal. */
expect.addEqualityTesters([
  function temporal(left: unknown, right: unknown) {
    const kind = Object.prototype.toString.call(left);
    if (!kind.startsWith("[object Temporal.")) return undefined;
    return kind === Object.prototype.toString.call(right) && String(left) === String(right);
  },
]);
```

`URL`, `Date`, `RegExp`, `Map`, `Set`, `Headers`, `URLSearchParams` and typed arrays are compared
correctly.

## Small differences

| Check | Result |
| --- | --- |
| `toEqual` with `{ a: undefined }` and `{}` | Passes. `toStrictEqual` fails |
| `toEqual` with a class and a plain object | Passes. `toStrictEqual` fails |
| `toBe(-0)` for `0` | Fails. `toEqual(-0)` passes |
| `toEqual` with two `Set` in another order | Passes |
| `toMatchObject` with a shorter array | Fails. The length must fit |
| `toThrow("missing")` | A part of the message is enough |
| `toThrow(new Error("ab"))` for `"abc"` | Passes. It reads the message as a part |
| `toThrow(TypeError, "b")` | The class and a part of the message |
| `toThrow(Error)` | Passes for every error. Name your own class |

## Errors

Check the class and one field that callers use. A test of the full text breaks with each
better sentence:

```ts
await expect(store.read("x")).rejects.toThrow(NotFoundError);

const error = await store.read("x").catch((reason: unknown) => reason);
expect(error).toBeInstanceOf(NotFoundError);
expect((error as NotFoundError).key).toBe("x");
```

A missing `await` before `.rejects` or `.resolves` is the most common mistake. The test ends
first, and it passes. The type-aware lint `no-floating-promises` reports it.

## Snapshots

`toMatchSnapshot` works only in Deno, because it asks the runner for the name of the test. A
snapshot also accepts a mistake as easily as a correct result. Use it for a large text that
a person reads in review, such as generated SQL. For the rest, write the value.

## Your own matcher

`expect.extend({ toBeOpen(context) { … } })` adds one. Do it when three tests repeat the same
steps, and when the message becomes better. Otherwise a function that returns a value is
easier to read.

## Sources and limits

`@std/expect` 1.0.20, [source](https://github.com/denoland/std/tree/main/expect). Each row was
run with Node 26.15.1 and Deno 2.9.10 on 2026-12-25. `@std/assert` compares `Temporal` values
correctly; `@std/expect` has an older copy of that code. Check again after an update.
