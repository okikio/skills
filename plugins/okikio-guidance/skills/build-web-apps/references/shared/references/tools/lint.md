# Lint rules for the engineering style

Read this before you write a check, turn on a rule or answer a finding. A rule in
a guide is advice. A lint makes it stick, and `--fix` does the work for you.

**These rules are for agents.** An agent writes much code, has no taste of its own, and
does not remember the last review. The rules give it one. A person has taste and can decide
otherwise, and a rule that is wrong one time in ten is in the way. So keep the rules out of
the command that people and CI run, until a person asks for them there.

**An error is a mistake, and a warning is taste.** An error stops the command: the code does
something wrong, or a tool cannot run it. A warning is a better way to write it, and it never
stops anything. A person can ignore each warning.

The rules come with the skills, in `lint/` beside the guides. Without the skills there are no
rules, and nothing installs them apart. The two then always have one revision.

| Part of `lint/` | Reads | Runs in |
| --- | --- | --- |
| `plugin.ts`, preset `oxlint.json` | TypeScript, TSX and Astro scripts, file names and folder names | Oxlint or Deno lint |
| `structure/cli.ts` | `package.json`, `pnpm-workspace.yaml`, `deno.jsonc`, `mise.toml`, `.mise/tasks/`, workflows | Deno |
| `strict.json` | The public Oxlint rules for likely bugs (errors) and for one way to write a thing (warnings). It fits people too | Oxlint |
| `all.json` | `oxlint.json`, `strict.json` and `pages.json` together | Oxlint |
| `agents.sh` | The command that runs everything | Bash |
| `react.json`, `pages.json` | The public Oxlint rules for React, and for accessible elements in any JSX | Oxlint |

`pages.json` leaves out five rules on purpose, such as `control-has-associated-label` and
`label-has-associated-control`. They read one element, and a component gives it the name or
the control: `<Row render={<button />}>Groceries</Row>`. A browser test with
`getByRole("button", { name })` proves the name.

## Turn it on

`mise install` and `mise skills sync` put the skills in `.agents/work-standard`. Then one task
turns on everything: our rules, the public ones, and the checks of manifests, tasks,
workflows and islands.

```toml
# mise.toml
[tasks."lint:agents"]
description = "The engineering style, for agents"
run = "bash .agents/work-standard/lint/agents.sh"
```

| Command | What it does |
| --- | --- |
| `mise run lint:agents` | Reads the whole project. Mistakes stop it, and warnings do not |
| `mise run lint:agents --errors` | Shows only the mistakes |
| `mise run lint:agents --fix` | Repairs what keeps the behavior of the program |
| `mise run lint:agents --suggest src/page.tsx` | Applies the suggestions too, in the files that you name. Read the diff |

The task uses the Oxlint of the project. Without one, it takes the tested version through Mise.
The rules of Oxlint that need types run when the project has `oxlint-tsgolint` or `tsrs`.

`all.json` holds every rule except the ones for React, because Solid needs the opposite of
some. Our own rules find out which framework a file uses, and the ones of Oxlint cannot. So a
project with React, or with an exception, has a config at its root. The task then reads that:

```jsonc
// oxlint.agents.jsonc
{
  "extends": [
    "./.agents/work-standard/lint/all.json",
    "./.agents/work-standard/lint/react.json"
  ],
  "categories": { "correctness": "off" },
  "ignorePatterns": ["**/*.generated.ts"],
  "rules": {
    // Say why a rule is off.
    "okikio/std-expect": "off"
  }
}
```

Give `ignorePatterns` in this file. Oxlint does not take them over from a preset.

Name this task in `AGENTS.md`, as a step before the normal lint. In a project with Deno lint,
add the plugin to a second Deno config in place of the Oxlint one. Deno turns on every rule of
a plugin, and `rules.exclude` leaves one out.

## Rules for code

A rule with a **fix** repairs the code with `--fix`, and the program does the same as before. A
rule with a **suggestion** has a repair that changes what the program does, such as the 0 that
no longer appears. `--fix` leaves it alone. Oxlint applies it with `--fix-suggestions`, and
Deno lint prints it as a hint. The others need a decision from a person.

### Files and folders

| Rule | What it asks |
| --- | --- |
| `file-name` | kebab-case, one concept, no `utils` or `helpers`, no copy of the folder's name, `.test.ts` and not `.spec.ts`. An Astro component keeps its component name |
| `folder-name` | One capability in each folder, at most four levels in a package, no `utils/`, `classes/` or `__tests__/`, and no copy of the source tree under `tests/` |
| `folder-prefix` | A folder `preview/` in place of `preview-page.ts`, `preview-size.ts` and `preview-theme.ts`. `oauth-*` and `use-*` may stay |
| `handler-pair` | `pay.definition.ts` beside `pay.handler.ts`. The definition says what goes in and out, and the handler does the work |
| `one-operation` | One job or endpoint in a `*.definition.ts`, and one handler in a `*.handler.ts`. A second one gets files of its own |
| `file-size` | At most 500 lines. From about 300 lines, look for a second responsibility |
| `typescript` | TypeScript in place of a `.js` or `.mjs` file |

### Imports

| Rule | What it asks |
| --- | --- |
| `root-import` | `#/store/rows.ts` in place of `../store/rows.ts`, when `imports` maps `#/*` or a name such as `#src/*`. **fix**. Without a map, only `../../` is reported |
| `package-import` | `@demo/db/rows` in place of a path into another package. **fix** when that file is exported |
| `package-url` | No `new URL("../other/file", import.meta.url)` that leaves the package |
| `file-extension` | The real file in a relative import, such as `./rows.ts`. **fix** |
| `bare-import` | `zod` in place of `npm:zod@4`. The manifest or the catalog has the version. **suggestion** |
| `named-types` | `import type { Store }` in place of `storage.Store`. The same for a schema, also in `typeof rows.RowSchema`. A namespace is for operations: `storage.open()`. **fix** |
| `namespace-export` | `export * as pool from "./pool.ts"` in place of an import and an export. **fix**, or a **suggestion** when another import stands between |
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
| `task-arguments` | No `Deno.args` and no `process.argv`. Mise reads the arguments of a task from its `#USAGE` lines, and Optique reads those of a published command |
| `every-row` | No `delete` and no `update` of a database without `where`. When every row is the plan, write `Every row: …` above it |
| `raw-sql` | No SQL text without a reason. Write the query with its builder. Where the builder cannot, write `Only raw SQL can do this: …` above it. A file that declares tables is free |
| `no-enum` | An object with `as const` |
| `delay` | A wait that takes a signal |
| `portable-test` | `node:test`, so Deno, Node and Bun run one file. No `test.only`. **suggestion** for `Deno.test` and `@std/testing/bdd` |
| `std-expect` | One assertion library: `@std/expect` |
| `blind-equal` | No `toEqual` with a `Temporal` value, a `Response` or a `Blob`. It passes for different values |
| `kept-result` | `do_not_optimize` around the result of a synchronous benchmark |
| `benchmark-only` | No assertion and no `--check` in a `*.bench.ts` file, and `run({ throw: true })`. **suggestion** for `throw` |

### Components and pages

Each of these finds out itself what a file uses: from its imports, from `@jsxImportSource`, or
from the manifest. In a project with React and Solid, a file that does not tell gets no
advice. So there is nothing to configure.

| Rule | What it asks |
| --- | --- |
| `effect-cleanup` | A stop for each timer, listener, observer and socket of an effect. It reads React, Solid and `astro:page-load` |
| `effect-event` | Work in the event handler, not in an effect that waits for its state |
| `effect-parent` | No effect that copies state to the parent |
| `effect-store` | `useSyncExternalStore` for a store of the browser or a library |
| `boolean-props` | At most four switches such as `isCompact` in one component. Write one component for each real case. States such as `disabled` do not count |
| `hover-only` | A control that also a keyboard and a finger can show, not only `group-hover:opacity-100`. It reads fixed classes, and it leaves out `aria-hidden` |
| `rendered-zero` | `rows.length > 0 && …` in JSX. Without `> 0`, the page shows a 0. **suggestion** |
| `late-event` | `currentTarget` and `preventDefault()` before the first `await` |
| `modern-react` | `<Theme value>`, `use(Theme)` and `ref` as a prop, from React 19 on. **fix** for the first two |

### Solid

| Rule | What it asks |
| --- | --- |
| `solid-props` | `props.name` where it is used, and no `({ name })`. **suggestion** without a default or a rest |
| `solid-return` | One `return`, with the choice in the JSX. **suggestion** for a choice in the `return` |
| `solid-snapshot` | `const total = () => props.price * 2`, when the page shows it |
| `solid-accessor` | `count()` where a value is needed. `count > 3` compares a function. **suggestion** |
| `solid-write` | Changes of a store through its setter, and none in a memo |
| `solid-deps` | No list of dependencies. **fix** |
| `solid-for` | `<For>` in place of `.map()` in the JSX. **suggestion** without an index |
| `solid-attribute` | `class` and `for`, and no `key`. **suggestion** |

### TanStack

| Rule | What it asks |
| --- | --- |
| `query-key` | Each input of `queryFn` in the key. Without it, one account can see the answer of another |
| `query-options` | The key and the function together in `queryOptions` |
| `query-client` | One `QueryClient`, not a new one in each render |
| `query-deps` | A field of a query in a dependency list, not the whole result |
| `query-rest` | The fields that a component uses, not `...rest` |
| `query-result` | A `queryFn` that returns something, or `null` |
| `option-order` | The order in which TypeScript reads the types of a route, an infinite query and a mutation. **fix** |
| `state-select` | `select` for the router and a store, so a component renders for its own part only |
| `stable-rows` | One `data` and one `columns` for a table across renders |

### Data and resources

| Rule | What it asks |
| --- | --- |
| `zod-trap` | No `z.coerce.boolean()` for text, no `throw` in `refine`, no `pick` after `refine`, no `trim` in a record key |
| `zod-form` | The form of Zod 4: `z.email()`, `z.int()`, `z.strictObject()`. **fix**, or a **suggestion** when the message stands on the method |
| `boolean-fields` | Rows with a key in place of three or more `z.boolean()` fields, when those make up at least half of the schema. See [when to leave it](#three-yesno-fields-can-be-right) |
| `schema-place` | A schema at the top of the file, unless it needs a value of its function |
| `outer-database` | The transaction inside a transaction, and not the database around it |
| `using-escape` | No `return` of something that `using` closes |
| `abort-timeout` | `AbortSignal.timeout(ms)` in place of a controller and a timer |
| `kept-format` | A formatter of `Intl` at the top of the file. To make one takes 20 µs, and to use it 0.4 µs |
| `bench-setup` | Test data outside the measured function of a benchmark |
| `benchmark-only` | No assertion and no `--check` in a `*.bench.ts` file, and `run({ throw: true })`. **fix** for `throw` |
| `plain-bench` | `bench(…)` outside loops and questions, so each run measures the same. Use `.args()` for sizes. The measured function may loop |

### Comments

| Rule | What it asks |
| --- | --- |
| `export-docs` | TSDoc on each public declaration. One with a `description` or `.describe("…")` of its own needs none |
| `copied-docs` | No comment that only repeats the `description` or `.describe("…")` below it. **suggestion** |
| `useful-docs` | More than the name again. "Gets the root" above `getRoot` tells nothing |
| `plain-comments` | `use` in place of `utilize`, and no em dash. A name between backticks stays. **fix** for the words |

### Three yes/no fields can be right

`boolean-fields` counts, and it cannot know what a field means. Ask one question: **can the
product add another one of these?**

| The fields | Answer | What to do |
| --- | --- | --- |
| `money`, `events` and `groups` of the email settings | Yes. A new kind of news is a new field, and an old app cannot show it | [Use rows with a key](https://github.com/okikio/skills/blob/bb5481cae6f8af0db60dc6406d21fe3940dbbc0f/standard/skills/build-apis/references/contracts.md#do-not-freeze-a-list-that-the-product-will-extend) |
| `valid`, `posted` and `possibleDuplicate` of an imported row | No. Each is a fact with a meaning of its own, and the page asks for it by name | Leave the warning |
| `dryRun`, `force` and `json` of a command | No. The program that reads them ships with them | Leave the warning |

A schema where other fields are in the majority gets no warning, because a record often has a few
facts. A list can hide there too, so a reviewer still asks the question. The rule also reads only
`z.object`, `z.strictObject` and `z.looseObject`, and not the fields that `extend` adds.

### A comment and a description

`copied-docs` reports a comment when all its words stand in the description, in the same order.
A comment with one more fact stays, and so does one that says the same in other words. The rule
cannot see that second kind, so a reviewer looks for it.

The suggestion removes the comment. An editor and `deno doc` read only TSDoc, so they then show
no text for that name. Some packages have a check that asks for TSDoc on each export, such as
`deno doc --lint`. Write a better comment there, and do not take the suggestion.
[Make a contract readable alone](https://github.com/okikio/skills/blob/bb5481cae6f8af0db60dc6406d21fe3940dbbc0f/standard/skills/build-apis/references/contracts.md#make-a-contract-readable-alone)
says what each text is for.

## Rules that others wrote

Nobody installs a package to get our rules. We copy a good rule into the plugin, in
TypeScript and with its cases. `lint/THIRD_PARTY.md` says where each one comes from.
[Copy a rule](write-a-lint.md#copy-a-rule-from-a-package) says how, and which packages may not
be copied.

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

Oxlint and Deno lint read only the script of an `.astro` file. These checks read the
template, with the compiler of Astro:

| Rule | What it asks |
| --- | --- |
| `island-directive` | `client:only="react"` with its name, `client:*` on a component that has a script, and `server:defer` on an Astro component |
| `island-props` | No function in the props of an island. It arrives empty in the browser |
| `island-content` | `set:html` or content, not both |
| `island-fallback` | Something in the place of `client:only` and `server:defer` while it loads. A warning |
| `island-list` | One island for a list, not one for each row. A warning |

## Answer a finding

Repair each error. Read each warning, repair it when it is right for this code, and leave it
when it is not. Never turn a rule off, and never change a design, only to silence a warning.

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
Oxlint 1.99.0, before and after a repair, and both wrote the same text. The cases of
`copied-docs`, `boolean-fields` and a described export ran on 2026-12-30 with Deno 2.9.6 and
Oxlint 1.98.0.
