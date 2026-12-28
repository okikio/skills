# Lint rules for the engineering style

Read this before you write a check, turn on a rule or answer a finding. A rule in
a guide is advice. A lint makes it stick, and `--fix` does the work for you.

The package `@okikio/engineering-lint` has three parts. A project chooses which
ones it turns on.

| Part | Reads | Command |
| --- | --- | --- |
| `plugin.ts`, preset `oxlint.json` | TypeScript, TSX and Astro scripts, file names and folder names | `oxlint` or `deno lint` |
| `strict.json` | The public Oxlint rules for likely bugs and for one way to write a thing | `oxlint` |
| `okikio-structure` | `package.json`, `pnpm-workspace.yaml`, `deno.jsonc`, `mise.toml`, `.mise/tasks/`, workflows | `okikio-structure` |

## Turn it on

The rules are TypeScript, and both linters read a `.ts` plugin as it is. That works
for a plugin in your own repository and for the one in a folder of skills. It does not
work in `node_modules`: Node and Deno both refuse to remove the types there. So the
package has a build, and the `install` branch holds the result.

The package is not on npm. In a pnpm workspace, take it from that branch. The lock file
keeps the commit:

```yaml
# pnpm-workspace.yaml
catalog:
  "@okikio/engineering-lint": github:okikio/skills#install&path:/lint
```

Oxlint reads both presets. `strict.json` has rules that need types, so the project
also needs `oxlint-tsgolint`:

```jsonc
// .oxlintrc.jsonc
{
  "extends": [
    "./node_modules/@okikio/engineering-lint/oxlint.json",
    "./node_modules/@okikio/engineering-lint/strict.json"
  ]
}
```

Deno lint takes the plugin and turns on every rule. Leave one out by its name:

```jsonc
// deno.jsonc
{
  "lint": {
    "plugins": ["./node_modules/@okikio/engineering-lint/plugin.js"],
    "rules": { "exclude": ["okikio/no-program"] }
  }
}
```

One Mise task runs them all, so a person and CI use the same command:

```sh
#!/usr/bin/env bash
#MISE description="Check the style, and repair what has one right answer"
#USAGE flag "--fix" help="Repair the findings"
set -euo pipefail
oxlint ${usage_fix:+--fix} .
okikio-structure ${usage_fix:+--fix} .
```

A skill installation has the source under `.agents/work-standard/lint/`. The plugin has
no dependency, so `plugin.ts` runs from there. `okikio-structure` needs its three
parsers, so install the package for it.

## Rules for code

A rule with a repair says **fix**. The others need a decision from a person.

### Files and folders

| Rule | What it asks |
| --- | --- |
| `file-name` | kebab-case, one concept, no `utils` or `helpers`, no copy of the folder's name, `.test.ts` and not `.spec.ts`. An Astro component keeps its component name |
| `folder-name` | One capability in each folder, at most four levels in a package, no `utils/`, `classes/` or `__tests__/`, and no copy of the source tree under `tests/` |
| `folder-prefix` | A folder `preview/` in place of `preview-page.ts`, `preview-size.ts` and `preview-theme.ts`. `oauth-*` and `use-*` may stay |
| `handler-pair` | `pay.definition.ts` beside `pay.handler.ts`. The definition says what goes in and out, and the handler does the work |
| `one-operation` | Keep one job or endpoint declaration in `*.definition.ts` and one handler in `*.handler.ts`. Split a second operation into its own pair. |
| `file-size` | At most 500 lines. From about 300 lines, look for a second responsibility |
| `typescript` | TypeScript in place of a `.js` or `.mjs` file |

### Imports

| Rule | What it asks |
| --- | --- |
| `root-import` | `#/store/rows.ts` in place of `../store/rows.ts`, when `imports` maps `#/*` or a name such as `#src/*`. **fix**. Without a map, only `../../` is reported |
| `package-import` | `@demo/db/rows` in place of a path into another package. **fix** when that file is exported |
| `package-url` | No `new URL("../other/file", import.meta.url)` that leaves the package |
| `file-extension` | The real file in a relative import, such as `./rows.ts`. **fix** |
| `bare-import` | `zod` in place of `npm:zod@4`. The manifest or the catalog has the version. **fix** |
| `named-types` | `import type { Store }` in place of `storage.Store`. The same for a schema, also in `typeof rows.RowSchema`. A namespace is for operations: `storage.open()`. **fix** |
| `namespace-export` | `export * as pool from "./pool.ts"` in place of an import and an export. **fix** |
| `no-skill-import` | No import from an installed skill |

### Names

| Rule | What it asks |
| --- | --- |
| `short-name` | At most four words in an exported name. One is best. The file and the namespace carry the rest |
| `exact-name` | No `Manager`, `Helper`, `Utils` or `Processor`, no `I` before an interface, no `res`, `tmp`, `tx` or `cb`, also not as a parameter |
| `name-case` | `camelCase` for values and `PascalCase` for types. `UPPER_CASE` only for a fixed constant |
| `schema-name` | `RowSchema`, `RowCodec` and `RowType` for Zod, and no interface that repeats the shape |

### Layout

A formatter keeps a line break that somebody typed. These rules take back a break
that adds height and no information. They read the line width of the project's
formatter, and they stop at 100.

| Rule | What it asks |
| --- | --- |
| `compact` | A short call, object, array or import on one line. **fix** |
| `guard` | `if (signal.aborted) return;` without braces. **fix** |
| `plain-ternary` | One simple question before the `?`, and no ternary inside another. Name a longer condition, or write `if` or `switch` |
| `hover-only` | Give hover-revealed controls keyboard and touch alternatives. JSX checks cover literal utility classes for opacity, visibility and display. Verify focus and tapping in the rendered UI. |
| `member-access` | No `public`, `#name` in place of `private`, and a declared field in place of `constructor(public name)`. **fix** for `public` |

### Behavior

| Rule | What it asks |
| --- | --- |
| `inert-module` | No setting, connection, timer or worker at import time. A program or a config may start work |
| `no-program` | No child process in TypeScript. Call the library, or let a Mise task run the command |
| `every-row` | No `delete` and no `update` of a database without `where`. When every row is the plan, write `Every row: …` above it |
| `raw-sql` | No SQL text without a reason. Write the query with its builder. Where the builder cannot, write `Only raw SQL can do this: …` above it. A file that declares tables is free |
| `no-enum` | An object with `as const` |
| `delay` | A wait that takes a signal |
| `portable-test` | `node:test`, so Deno, Node and Bun run one file. No `test.only`. **fix** for `Deno.test` and `@std/testing/bdd` |
| `std-expect` | One assertion library: `@std/expect` |
| `blind-equal` | No `toEqual` with a `Temporal` value, a `Response` or a `Blob`. It passes for different values |
| `kept-result` | `do_not_optimize` around the result of a synchronous benchmark |
| `benchmark-only` | No assertion and no `--check` in a `*.bench.ts` file, and `run({ throw: true })`. **fix** for `throw` |
| `plain-bench` | Register Mitata measurements outside loops and branches in `*.bench.ts`. Use `.args()` for several sizes. A measured callback can still loop over its input. |

### Comments

| Rule | What it asks |
| --- | --- |
| `export-docs` | TSDoc on each public declaration |
| `useful-docs` | More than the name again. "Gets the root" above `getRoot` tells nothing |
| `plain-comments` | `use` in place of `utilize`, and no em dash. A name between backticks stays. **fix** for the words |

## Rules that others wrote

Look for a public rule before you write one. `oxlint --rules` lists the ones that are
built in. They are in Rust, so they cost almost nothing, and `strict.json` turns on the
ones that find mistakes. A package for ESLint also works in Oxlint, through `jsPlugins`.

`eslint-plugin-regexp` is worth its place in a project that has patterns. It reads the
pattern itself, and it finds the ones that a long text makes slow:

```jsonc
{
  "jsPlugins": [{ "name": "regexp", "specifier": "eslint-plugin-regexp" }],
  "rules": {
    "regexp/no-super-linear-backtracking": "error",
    "regexp/no-super-linear-move": "error",
    "regexp/no-dupe-characters-character-class": "error",
    "regexp/no-contradiction-with-assertion": "error"
  }
}
```

Its other rules are about taste. Try a package on the whole project before you turn it on,
and count what is right. In one repository `eslint-plugin-drizzle`, without its option for the name of the database, reported 84 calls of
`delete`, nearly all of them of a `Map` or of headers.

## Rules for the repository

`okikio-structure --fix` repairs a finding that has one right answer. `--off <rule>`
leaves a rule out. The exit code is 1 when something is left.

| Rule | What it asks |
| --- | --- |
| `catalog` | `catalog:` in each member of a pnpm workspace. **fix** when the catalog has the same version |
| `workspace-version` | `workspace:*` for a package of the same workspace. **fix** |
| `catalog-unused` | No catalog entry without a user |
| `deno-npm` | npm packages in `package.json`, not in the `deno.jsonc` beside it |
| `es-module` | `"type": "module"`. **fix** |
| `private-root` | `"private": true` at the root of a workspace. **fix** |
| `export-file` | Each file in `exports` exists |
| `export-order` | `types` first and `default` last |
| `publish-fields` | `license`, `exports`, `files` and `sideEffects` in a published package |
| `one-mise-config` | One `mise.toml`, at the root |
| `tool-version` | No `latest` without `mise.lock` |
| `task-file` | A shebang, a description, a file that can run, and `set -euo pipefail` when there is more than one command, or `\|\| failed=1` after each one |
| `task-cache` | `sources` beside `outputs` |
| `glob` | A pattern in a command, not the name of one test or benchmark |
| `own-action` | A Mise task in place of an action in `.github/actions/` |
| `job-timeout`, `workflow-permissions` | A time limit for each job, and listed rights |
| `bench-types` | `**/*.bench.ts` outside the type check |

## Answer a finding

1. Run the command with `--fix` first. Oxlint repairs a file once in a run, and skips a
   repair that touches another one, so repeat it until nothing changes. Then run the
   formatter and the tests.
2. Repair the cause of what is left. Move the file or rename the export, and update
   each caller.
3. If the rule is wrong for one place, turn it off there, with the reason in the
   same comment. If it is wrong for a kind of file, use an override in the config.
4. If a rule is wrong everywhere, change the rule and its cases. Do not teach
   people to ignore it. [Write a lint rule](write-a-lint.md) says how.

A first run on an old project finds hundreds of things. Turn on the rules with a
fix first, and commit the result alone. Then turn on the others one at a time.

## What no lint can see

A lint cannot tell if a comment is true, if a folder has one responsibility, if a
name is the word that the domain uses, or if a test would fail for the right
reason. A review owns those questions.

## Sources and limits

The rules and their cases are in the
[plugin source](https://github.com/okikio/skills/tree/main/standard/lint) and in
`tests/lint_cases.ts` there. Each case ran on 2026-12-28 with Deno 2.9.8 and
Oxlint 1.99.0, before and after a repair, and both wrote the same text.
