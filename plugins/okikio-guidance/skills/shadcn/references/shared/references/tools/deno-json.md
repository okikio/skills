# deno.jsonc: what Deno reads, and what it must not own

Read this before you add or change `deno.json` or `deno.jsonc`. The
[deno-software skill](https://github.com/okikio/skills/blob/f87b6d8be913b4291ea90217739fd399cebd75bd/standard/skills/deno-software/SKILL.md) covers the runtime itself.

`deno.jsonc` configures Deno's own tools: the type check, the formatter, the linter,
the test runner and the permissions. In a repository that also has `package.json`,
it does not have versions or package names.

## Who owns what

| Thing | In a workspace with pnpm | In a package for JSR | In a Deno-only project |
| --- | --- | --- | --- |
| npm versions | [Catalog](pnpm.md) | The same | `imports` |
| JSR versions | Catalog, as `jsr:^1.0.20` | `imports`, because `deno publish` reads it | `imports` |
| Name, exports, version | `package.json` | Both files, and a build step keeps them equal | `deno.json` |
| Tasks | `package.json` scripts and [Mise](mise-tasks.md) | The same | `tasks` |
| Install and lock | pnpm. `"lock": false` here | pnpm | `deno install`, `deno.lock` |
| Format, lint, compiler, permissions, exclude | Here | The root file | Here |

Use `.jsonc`, so a field can have a comment. Put one file at the root. A member needs
its own only when it publishes to JSR or needs other compiler options.

## The root file

```jsonc
{
  "nodeModulesDir": "manual",
  "workspace": ["apps/*", "packages/*/*", "tools/*"],
  // package.json and the pnpm catalog own every version, so there is one lock file.
  "lock": false,
  // A benchmark only measures. Nothing checks its types.
  "exclude": ["**/*.bench.ts", "**/dist/", ".tmp/"],
  "compilerOptions": {
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "lib": ["deno.window", "dom", "dom.iterable"],
    "types": ["npm:@types/node"]
  },
  "permissions": {
    "default": { "read": true, "env": true },
    "database": { "read": true, "env": true, "net": ["127.0.0.1", "localhost"] }
  },
  "fmt": { "useTabs": true, "singleQuote": true, "lineWidth": 120 },
  "lint": { "plugins": ["./node_modules/@okikio/engineering-lint/plugin.js"] }
}
```

`"nodeModulesDir": "manual"` means that another tool fills `node_modules`. Deno then
only reads it. This is the right value beside pnpm.

## Fields

| Field | Use |
| --- | --- |
| `workspace` | Members, with globs. A folder needs a `deno.json(c)` or a `package.json`. `!packages/old` leaves one out |
| `imports`, `scopes` | An import map. In our workspace, only an alias that `package.json` cannot say |
| `catalog`, `catalogs` | The same idea as in pnpm, for a workspace that Deno installs |
| `exports`, `name`, `version`, `license` | The identity on JSR |
| `publish` | `include` and `exclude` for JSR. `"publish": false` keeps a member private |
| `nodeModulesDir` | `none`, `auto` or `manual` |
| `jsrDepsInNodeModules` | Put `jsr:` packages into `node_modules`, as pnpm does |
| `preferPackageJson` | `deno add` writes into `package.json` |
| `minimumDependencyAge` | The youngest release that an install may take |
| `allowScripts` | npm packages that may run a build script |
| `lock` | `true`, a path, `{ "frozen": true }` or `false` |
| `exclude` | Files that every command leaves out |
| `compilerOptions` | A part of `tsconfig.json`. `lib` and `types` matter most |
| `unstable` | Names of features, such as `["kv"]` |
| `permissions` | Named sets for `-P` |
| `tasks` | Commands, with `dependencies`, `files`, `output` and `env` |
| `fmt`, `lint`, `test`, `bench`, `coverage`, `compile` | One tool each, with `include` and `exclude` |

The [schema](https://github.com/denoland/deno/blob/main/cli/schemas/config-file.v1.json)
of your version has the rest. Point `$schema` to it, and the editor completes names.

## Permissions

Name a set for a kind of program, and give it to the command with `-P`:

```sh
deno run -P=database tools/seed/main.ts
deno test -P=database packages/
```

`-P` alone means `default`. With `"test": { "permissions": "database" }`, `deno test -P`
uses that set. Without `-P` the command stops, so nobody runs the tests with other rights.
The field is experimental and prints a warning.

- Never write `-A` in a script that people run. The set is the list of what the
  program does, and a reviewer reads it.
- `"env": ["DATABASE_*"]` allows a prefix.
- Leave `run` out. TypeScript does not start programs here.
- A Node API can read a variable that you do not expect. `globSync` from `node:fs`
  asks for `__MINIMATCH_TESTING_PLATFORM__`.

## Tasks

A Deno-only project can keep its tasks here, and they have a cache:

```jsonc
{
  "tasks": {
    "generate": {
      "description": "Write the client from the schema",
      "command": "deno run -P=files tools/generate/main.ts",
      "files": ["schema/**/*.json", "tools/generate/**/*.ts"],
      "output": ["generated/"],
      "env": ["API_VERSION"]
    },
    "check": { "command": "deno check .", "dependencies": ["generate"] }
  }
}
```

Without `files`, a task always runs. With it, Deno skips the task until an input, the
command, a listed variable or a dependency changes. `output` comes back from the cache
when somebody deletes it. `dependencies` run in parallel.

`deno task` uses its own small shell on every system. It has `&&`, `||`, pipes,
`$VAR` and `*`, but not Bash's `[[ … ]]`.

When Mise owns the tasks, do not copy them here. Two lists drift apart.

## Imports

- Write `import { z } from "zod"`. No `npm:` and no version in a source file. The
  lint rule `bare-import` repairs it.
- Write the file extension in a relative import.
- `#/store/rows.ts` needs `"imports": { "#/*": "./*" }` in `package.json`, and Deno,
  Node and TypeScript all read that.
- A member is imported by its name, `@demo/db/rows`, through its `exports`.

## Publish to JSR

A package for both registries has two files, because each registry reads its own:

```jsonc
// packages/duration/deno.jsonc
{
  "name": "@demo/duration",
  "version": "0.1.1",
  "license": "MIT",
  "exports": { ".": "./mod.ts", "./format": "./format.ts" },
  "publish": { "exclude": ["**/*.test.ts", "**/*.bench.ts", "**/fixtures/**"] }
}
```

Let a build task copy the name, the version and the exports from `package.json`, and
let a check compare them. `deno publish --dry-run` reports slow types and missing
files. JSR wants an explicit type on each export.

## When something is wrong

| You see | Cause |
| --- | --- |
| "Could not find a matching package … in the node_modules directory" | The package is not in `package.json`, or pnpm did not run |
| `package.json` at the root suddenly has `workspaces` and `catalog` | A type check could not find an npm package, for example `@types/node`. Deno then copies `pnpm-workspace.yaml` into `package.json`. Restore the file, and install the missing package |
| A new `deno.lock` beside `pnpm-lock.yaml` | `"lock": false` is missing |
| `deno install` fails on `jsr:^1.0.20` in the catalog | pnpm owns the install. Do not run it here |
| A global such as `document` has no type | `"dom"` is missing in `lib` |
| `NotCapable` in a test | The permission set. Add the one name that the message has |
| Settings of a member have no effect | Only the root may have `lock`, `nodeModulesDir`, `workspace` and most others |

## Sources and limits

Deno 2.9.10 on Linux x64, 2026-12-25: its config schema, and the
[configuration](https://docs.deno.com/runtime/fundamentals/configuration/) and
[workspace](https://docs.deno.com/runtime/fundamentals/workspaces/) pages. The table of
problems comes from runs beside pnpm 12.30.1. `deno publish` to the real registry was
not run.
