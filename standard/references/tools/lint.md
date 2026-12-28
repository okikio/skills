# Lint rules for the engineering style

Read this before you write a check, turn on a rule or answer a finding. A rule in
a guide is advice. A lint makes it stick, and `--fix` does the work for you.

**These rules are for agents.** An agent writes much code, has no taste of its own, and
does not remember the last review. The rules give it one. A person has taste and can decide
otherwise, and a rule that is wrong one time in ten is in the way. So keep the rules out of
the command that people and CI run, until a person asks for them there.

The rules come with the skills, in `lint/` beside the guides. Without the skills there are no
rules, and nothing installs them apart. The two then always have one revision.

| Part of `lint/` | Reads | Runs in |
| --- | --- | --- |
| `plugin.ts`, preset `oxlint.json` | TypeScript, TSX and Astro scripts, file names and folder names | Oxlint or Deno lint |
| `structure/cli.ts` | `package.json`, `pnpm-workspace.yaml`, `deno.jsonc`, `mise.toml`, `.mise/tasks/`, workflows | Deno |
| `strict.json` | The public Oxlint rules for likely bugs and for one way to write a thing. It fits people too | Oxlint |

## Turn it on

`mise install` and `mise skills sync` put the skills in `.agents/work-standard`. Both linters
read `plugin.ts` there as it is, without a build. Give the agents a config of their own at
the root:

```jsonc
// oxlint.agents.jsonc
{
  "extends": ["./.agents/work-standard/lint/oxlint.json"],
  "categories": { "correctness": "off" },
  "ignorePatterns": [".agents/**"],
  "rules": {
    // Say why a rule is off.
    "okikio/std-expect": "off"
  }
}
```

One Mise task runs both parts. It says what to do when the skills are absent:

```sh
#!/usr/bin/env bash
#MISE description="The engineering style, for agents. Its rules come with the skills"
#USAGE flag "--fix" help="Repair every finding that has one right answer"
set -uo pipefail
rules=.agents/work-standard/lint
if [[ ! -e $rules/plugin.ts ]]; then
  echo "The rules come with the skills. Run: mise install" >&2
  exit 1
fi
failed=0
deno run --no-lock --node-modules-dir=none --allow-env --allow-read --allow-write=. "$rules/structure/cli.ts" ${usage_fix:+--fix} || failed=1
oxlint --config oxlint.agents.jsonc ${usage_fix:+--fix} . || failed=1
exit "$failed"
```

`--node-modules-dir=none` lets Deno take the parsers of the checker from its own cache. A
project needs no `node_modules` for it, and the first run needs the npm registry.

Name this task in `AGENTS.md`, as a step before the normal lint. In a project with Deno lint,
add the plugin to a second Deno config in place of the Oxlint one. Deno turns on every rule of
a plugin, and `rules.exclude` leaves one out.

## Rules for code

A rule with a repair says **fix**. The others need a decision from a person.

### Files and folders

| Rule | What it asks |
| --- | --- |
| `file-name` | kebab-case, one concept, no `utils` or `helpers`, no copy of the folder's name, `.test.ts` and not `.spec.ts`. An Astro component keeps its component name |
| `folder-name` | One capability in each folder, at most four levels in a package, no `utils/`, `classes/` or `__tests__/`, and no copy of the source tree under `tests/` |
| `folder-prefix` | A folder `preview/` in place of `preview-page.ts`, `preview-size.ts` and `preview-theme.ts`. `oauth-*` and `use-*` may stay |
| `handler-pair` | `pay.definition.ts` beside `pay.handler.ts`. The definition says what goes in and out, and the handler does the work |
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

Its other rules are about taste. A rule about taste is worth it only when it repairs what
it finds. Try a package on the whole project before you turn it on, and count what is
right. In one repository `eslint-plugin-drizzle`, without its option for the name of the database, reported 84 calls of
`delete`, nearly all of them of a `Map` or of headers.

## Rules for the repository

`structure/cli.ts --fix` repairs a finding that has one right answer. `--off <rule>`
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
3. Never write strange code to please a rule. If you think that a rule is wrong, tell the
   person what it asks and why it does not fit.
4. When the person agrees that it is wrong for one place, turn it off there, with the reason in the
   same comment. If it is wrong for a kind of file, use an override in the config.
5. If a rule is wrong everywhere, change the rule and its cases. Do not teach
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
