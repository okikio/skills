# Format control flow and narrative structure

Control flow, blank lines, comments, callbacks, chains, JSX and review priorities.

Read the [guide index](../code-formatting-guide.md) to select adjacent decisions. The
[shared quality contract](../software-quality.md) owns common engineering obligations.
Use the target project's current instructions and selected tools.

Read the [formatting scope rules](expressions.md) first. Follow the configured
formatter and separate behavior changes from unrelated mechanical edits.

## Control flow

Keep short guard clauses compact.

```ts
if (signal.aborted) return CaptureResult.cancelled(signal.reason);
if (!route.isValid) return CaptureResult.rejected(route.problems);
```

Use braces when the branch performs more than one operation or when braces improve clarity.

```ts
if (captureResult.failed) {
  await archiveWriter.recordFailure(captureResult.failure);
  return captureResult;
}
```

Do not compress unrelated side effects into one expression merely to save lines.

Avoid:

```ts example=counterexample
if (captureResult.failed) return await archiveWriter.recordFailure(captureResult.failure), captureResult;
```

Keep a ternary to one simple question: `isOpen ? open : closed`. Give a longer
condition a name first, and write `if` or `switch` in place of a nested one.

```ts
if (failed) return failure(reason);
if (completed) return success(value);
return retry(nextAttempt);
```

Avoid:

```ts example=counterexample
return failed ? failure(reason) : completed ? success(value) : retry(nextAttempt);
```

## Blank lines

Blank lines should separate meaningful phases, not every statement.

Prefer:

```ts
const manifest = await readRouteManifest(path);
const routes = RouteManifestSchema.parse(manifest);
const selectedRoutes = applyRouteLimit(routes, routeLimit);

await queue.enqueueMany(selectedRoutes);
return { accepted: selectedRoutes.length };
```

Avoid excessive vertical spacing:

```ts example=counterexample
const manifest = await readRouteManifest(path);

const routes = RouteManifestSchema.parse(manifest);

const selectedRoutes = applyRouteLimit(routes, routeLimit);

await queue.enqueueMany(selectedRoutes);

return { accepted: selectedRoutes.length };
```

Use blank lines to separate phases such as:

- validation from execution
- preparation from external side effects
- acquisition from use
- use from disposal
- successful flow from failure handling
- independent conceptual sections within a larger function

## Comments and TSDoc

Comments should explain reasoning, ownership, lifecycle rules, invariants, concurrency behaviour, and non-obvious decisions.

```ts
// Stop accepting routes before disposing browsers so no capture can acquire a process during teardown.
await routeQueue.close();
await browserProcessPool.dispose();
```

Avoid comments that merely restate the code:

```ts example=counterexample
// Close the route queue.
await routeQueue.close();
```

Use TSDoc for public symbols and contracts. Do not use large block comments for obvious implementation steps.

```ts
/**
 * Creates a process pool that owns and restarts browser processes.
 *
 * The caller owns the returned pool and must dispose it before process exit.
 */
export declare function create(options: OptionsType): Pool;
```

Keep implementation comments concise unless the underlying lifecycle or protocol requires a detailed explanation.

## Nested functions and callbacks

Tiny local callbacks are acceptable when they remain obvious and are not reused.

```ts
const validRoutes = routes.filter((route) => route.isValid);
```

Extract nested functions when they represent a real domain operation, require testing, obscure the containing function, or create excessive indentation.

Prefer:

```ts
/** Capture one route while borrowing the surrounding domain's resources. */
async function capture(route: RouteType, ctx: CaptureContext): Promise<ResultType> {
  return await ctx.writer.capture({ route, browser: ctx.browser, signal: ctx.signal });
}

/** Capture the domain's selected routes without taking ownership of its context. */
export async function captureDomain(
  domain: DomainType,
  ctx: CaptureContext,
): Promise<DomainResultType> {
  return await captureRoutes(domain.routes, (route) => capture(route, ctx));
}
```

Avoid large nested implementations:

```ts example=counterexample
export async function captureDomain(domain: DomainType, ctx: CaptureContext): Promise<DomainResultType> {
  async function captureRoute(route: RouteType): Promise<ResultType> {
    // The real operation also owns retries, archive finalization and cleanup here.
    return await ctx.writer.capture({ route, browser: ctx.browser, signal: ctx.signal });
  }

  return await captureRoutes(domain.routes, captureRoute);
}
```

## Chained calls

Keep short chains on one line.

```ts
const domains = input.trim().split('\n').map(normalizeDomain).filter(Boolean);
```

Expand long chains by operation when each step communicates a meaningful transformation.

```ts
const prioritizedRoutes = routes
  .filter(isValidRoute)
  .map(normalizeRoute)
  .sort(compareRoutePriority)
  .slice(0, routeLimit);
```

Do not split every method call when the chain is short and obvious.

## JSX and templates

Keep short JSX elements compact.

```tsx
<Button disabled={isSubmitting} onClick={submitImport}>Submit import</Button>
```

Expand JSX when it has multiple properties, nested children, conditional content, or meaningful visual structure.

```tsx
<Button
  disabled={isSubmitting || selectedDomains.length === 0}
  onClick={submitImport}
  variant="primary"
>
  Submit {selectedDomains.length} domains
</Button>
```

Keep short template expressions inline.

```ts
const archivePath = `${artifactDirectory}/${domain}.wacz`;
```

Use multiline templates only when the generated text itself is multiline.

## Formatting priority

When choosing between compact and expanded formatting, apply this order:

1. Preserve correctness and semantics.
2. Follow the repository formatter and lint rules.
3. Keep function calls compact when readable.
4. Keep extra-short objects, arrays, tuples, imports, and generics flat.
5. Expand declarations when doing so reveals useful structure.
6. Expand complex calls only when it exposes meaningful conceptual groups.
7. Use vertical space to communicate phases, ownership, and complexity.
8. Do not use clever or compressed syntax merely to reduce line count.

## Practical decision table

| Construct | Default | Expand when |
| --- | --- | --- |
| Function call | Compact | Nested groups, long expressions, comments, or complex arguments |
| Short object | One line | Structure or comparison benefits from vertical layout |
| Configuration object | Multiline is acceptable | Keep inline only when genuinely tiny |
| Short array or tuple | One line | Entries are long, structured, or easier to compare vertically |
| Import | One line | Import list becomes long or difficult to scan |
| Function signature | One line | Multiple parameters or long types reduce readability |
| Guard clause | One line | Branch performs multiple operations |
| Method chain | One line | Each stage is meaningful or the chain becomes dense |
| JSX element | One line | Multiple props, complex conditions, or nested children |
| Comments | Concise | Lifecycle or protocol reasoning requires detail |

## Review checklist

Before accepting a formatted change, verify:

- Function calls were not expanded without a readability benefit.
- Extra-short objects and arrays remain flat.
- Configuration objects expose useful structure.
- Long calls group related subsystems rather than listing unrelated scalar values.
- Blank lines separate conceptual phases rather than individual statements.
- Imports and signatures are compact when readable.
- Comments explain why, ownership, lifecycle, or invariants.
- Control flow remains explicit and understandable.
- Compact formatting has not introduced clever or ambiguous code.
- The repository formatter, linter, type checker, tests, and build still succeed.

## Summary rule

> Prefer compact call sites and flat short structures. Expand objects, arrays, signatures, and calls only when the additional vertical structure makes the code easier to understand, compare, review, or maintain.
