# Use the installed Vitest contract

Read this reference when Vitest owns the affected tests or benchmarks. Keep
the repository's selected runner and framework compiler. The examples below
target Vitest 5.1.2, checked on 2026-12-07. Inspect the consumer's lockfile and
resolved packages before applying them to another version.

Use [version and host selection](#select-the-version-and-host),
[browser execution](#exercise-browser-behavior),
[benchmark migration](#use-the-version-5-benchmark-fixture), or
[migration checks](#verify-the-migrated-consumers) for the decision in scope.
The shared [testing rules](../../../references/testing.md) own test purpose,
independent expectations, lifecycle and cross-runtime evidence.

## Select the version and host

Vitest runs tests through Vite. Browser Mode runs test code in a real browser;
`jsdom` and `happy-dom` provide emulated environments. Playwright supplies
browser automation to Vitest through `@vitest/browser-playwright`. Playwright
Test remains a separate runner for its own application journeys and fixtures.
Choose the smallest existing test owner that exercises the changed contract.

For 5.1.2, the published Vitest manifest requires Node
`^22.12.0 || ^24.0.0 || >=26.0.0` and Vite
`^6.4.0 || ^7.0.0 || ^8.0.0`. Vite is a peer dependency. The matching
`@vitest/browser-playwright` package requires Vitest 5.1.2 and a compatible
Playwright installation. Inspect their installed manifests and browser
binaries together. A general Deno-first preference does not establish support
for running this Node-based harness under Deno or Bun.

Use `test.projects` when different test groups need distinct environments,
setup or compiler configuration. Use `browser.instances` when the same
browser tests and configuration need several browsers. Keep discovery patterns
intentional so adding Browser Mode does not execute every unit test twice.
Preserve the installed renderer's compiler plugin, including its SSR behavior.
Verify renderer adapters against that renderer's major version before use.

## Exercise browser behavior

This minimal configuration selects Chromium for files ending in
`.browser.test.ts`. Its pattern is an example; preserve an existing project's
equivalent naming and discovery contract.

```ts
import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';

/** Run only the selected browser fixtures through real Chromium automation. */
export default defineConfig({
  test: {
    include: ['**/*.browser.test.ts'],
    browser: {
      enabled: true,
      headless: true,
      provider: playwright(),
      instances: [{ browser: 'chromium' }],
    },
  },
});
```

Run it through the repository's Vitest task after installing the selected
provider and its browser binary. Do not replace real automation with the
Preview provider in CI. Add Firefox or WebKit only when the supported-host
contract or changed risk requires their behavior.

The following harness example shows an awaited action, an observable result
and cleanup. A product test should render the actual component through the
renderer adapter selected by that project, then dispose that rendered owner.

```ts
import { expect, test } from 'vitest';
import { page } from 'vitest/browser';

test('shows the completed save', async ({ onTestFinished }) => {
  const button = document.createElement('button');
  button.textContent = 'Save';
  document.body.append(button);
  onTestFinished(() => button.remove());
  button.addEventListener('click', () => {
    button.textContent = 'Saved';
  }, { once: true });

  await page.getByRole('button', { name: 'Save' }).click();
  await expect.element(page.getByRole('button', { name: 'Saved' })).toBeVisible();
});
```

On 2026-12-08, this save-button fixture passed in Vitest 5.1.2 with
`@vitest/browser-playwright` 5.1.2, Playwright 1.65.1 and Chromium 158.0.8127.0.
The probe selected an available `@sparticuz/chromium` 158.0.1 executable through
the provider's `launchOptions`; ordinary consumers should use the browser
installation already selected by their project. This establishes the fixture's
real browser interaction, not a product component, another browser or hydration.

Use `vitest/browser` for browser helpers. Await locator actions and
`expect.element()` assertions so Vitest can observe their completion and retry
eligible assertions. Prefer user-visible roles and names over incidental DOM
structure. Wait for the required state instead of a fixed sleep.

Vitest's Playwright provider does not create a fresh browser context for each
test or file. Tests within a file share browser state, and files can share
storage. Own cleanup for rendered trees, listeners, subscriptions, storage and
workers. Test fresh versus persistent state explicitly when that distinction
is the contract. A successful Chromium test does not prove another browser,
SSR, hydration, permissions or an end-to-end application journey.

## Use the version 5 benchmark fixture

Preserve Mitata or another selected benchmark owner. For a Vitest 5 benchmark,
import `test` and destructure `bench` from its context. Register a measurement
with `bench(name, callback)`, then await `.run()` or `bench.compare(...)`.
Version 4's top-level `import { bench } from 'vitest'` is not the version 5 API.

The fixture exists only in files matched by `benchmark.include`, whose default
matches `.bench` and `.benchmark` filenames. Moving a test into that project
requires the matching filename or an intentional include change. Merely adding
`{ bench }` to an ordinary test fails. `vitest bench` enables the benchmark
project; `benchmark.enabled` can include it alongside ordinary tests.

Keep correctness checks outside the timed operation. Define representative
inputs, an independent expectation and a baseline before claiming improvement.
Consume measured results and keep setup, cleanup and memory behavior explicit.
Follow the shared [benchmark rules](../../../references/benchmarks.md).
Vitest's benchmark API remains experimental, so verify its installed version
before changing result persistence or reports.

## Verify the migrated consumers

Inspect relevant version 5 changes instead of translating imports alone:

| Changed contract | What to inspect |
| --- | --- |
| Mock state | `clearMocks` defaults to `true`, clearing call history before each test while retaining implementations. Setup or `beforeAll` calls cannot supply the next test's expected history. |
| Test selection | `testNamePattern` matches the full name joined by ` > `. Check CI filters, shards and task arguments when names change. |
| Browser locators | Exact matching defaults to `true`. Use a deliberate partial match when the user-visible contract needs one. |
| Text assertions | `toHaveTextContent` checks exact text; use `toMatchTextContent` for partial or regular-expression matching. |
| Configuration | Move obsolete `browser.api` settings to `test.api`; inspect the migration guide for other removed or relocated options. |
| Benchmarks | Replace removed `bench.skip/only/todo` with the surrounding test modifiers. Migrate benchmark reporters, result files and comparison inputs with their consumers. |
| Framework adapters | Vue and Svelte browser render helpers are async in the documented version 5 migration. Inspect the actual adapter rather than extending that claim to every framework. |

List discovered files before and after a move. Check imports, package exports,
fixture paths, setup, selectors, snapshots, reports, coverage, CI and cache
inputs. Run the selected task and inspect the produced result. Zero discovered
tests, a successful type check or a generated report file does not prove the
intended browser behavior. Record the runner, provider, browser, compiler and
actual cases exercised, plus blocked hosts or unavailable package artifacts.

## Primary sources

Version-sensitive details were checked against the
[5.1.2 release](https://github.com/vitest-dev/vitest/releases/tag/v5.1.2),
[published manifest](https://registry.npmjs.org/vitest/5.1.2), and source revision
[`a718e12109d7b98bac10c9f376dfeb6fe1ec309f`](https://github.com/vitest-dev/vitest/tree/a718e12109d7b98bac10c9f376dfeb6fe1ec309f).
Use the official [Browser Mode guide](https://vitest.dev/guide/browser/),
[Playwright provider](https://vitest.dev/config/browser/playwright),
[projects guide](https://vitest.dev/guide/projects),
[version 5 migration](https://vitest.dev/guide/migration/), and
[benchmarking guide](https://vitest.dev/guide/benchmarking) for the installed
version's full contract. Recheck moving documentation when the dependency changes.
