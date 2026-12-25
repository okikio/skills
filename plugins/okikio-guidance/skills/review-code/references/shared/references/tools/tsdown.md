# tsdown: build a program, a worker or a library

Read this before you add a build, change `tsdown.config.ts`, or decide that something
needs a build at all.

tsdown is Rolldown with good defaults for TypeScript. It turns entries into JavaScript,
writes types, and checks which dependencies end up inside.

## First ask if you need a build

| Code | Build it? |
| --- | --- |
| A package that only this workspace uses | No. Its `exports` point at the source, and every runtime reads it |
| A tool or a test | No |
| A service, a worker or a command that you deploy | Yes: one folder with everything inside |
| A package that you publish to npm | Yes: JavaScript and `.d.ts`, with dependencies outside |
| A package for JSR | No. JSR takes the TypeScript |

## One config for the repository

Put `tsdown.config.ts` at the root. `tsdown` looks for its config in the parent folders,
and it builds in the folder where it started. So each `build` script is only `tsdown`.
What is in the folder decides the build, and a new file is built without an edit:

```ts
import { globSync, readFileSync } from "node:fs";
import { basename } from "node:path";
import { defineConfig, type UserConfig } from "tsdown";

/** What every build shares. */
const shared = {
  format: "esm",
  target: "esnext",
  failOnWarn: true,
  logLevel: "warn",
} satisfies UserConfig;

/** One program: a folder that needs only a runtime. */
const host = (file: string): UserConfig => ({
  ...shared,
  name: basename(file, ".ts"),
  entry: { main: file },
  outDir: `dist/${basename(file, ".ts")}`,
  platform: "node",
  dts: false,
  fixedExtension: false,
  deps: { alwaysBundle: [/.*/], neverBundle: [/^node:/], onlyBundle: false },
});

/** A library: the exports of `package.json`, with every dependency outside. */
function library(): UserConfig {
  const { name, exports, dependencies, peerDependencies } = JSON.parse(readFileSync("package.json", "utf8"));
  return {
    ...shared,
    name,
    entry: Object.values<string>(exports).filter((file) => file.endsWith(".ts")),
    platform: "neutral",
    unbundle: true,
    dts: true,
    deps: {
      neverBundle: true,
      onlyImport: [/^node:/, name, ...Object.keys({ ...dependencies, ...peerDependencies })],
    },
  };
}

const hosts = globSync("hosts/*.ts");
export default defineConfig(hosts.length ? hosts.map(host) : [library()]);
```

Every config file must be able to load without work: it reads files, and it starts
nothing.

## The three kinds

| | Program | Worker thread | Library |
| --- | --- | --- | --- |
| Entry | One file in `hosts/` | A second entry of the same program | Each file in `exports` |
| Dependencies | Inside: `deps.alwaysBundle` | Inside | Outside: `deps.neverBundle` |
| Guard | Start `dist/<name>/` in an empty folder | The program loads it by URL | `deps.onlyImport` with the declared ones |
| `unbundle` | No. One file starts faster | No | Yes. Users drop what they do not need |
| `dts` | No | No | Yes |
| `platform` | `node`, or `neutral` with your own conditions | The same | `neutral` |

- **A program that Deno runs** wants the `deno` condition of its packages. Set
  `platform: "neutral"` and `inputOptions.resolve.conditionNames` to
  `["deno", "import", "module", "default"]`.
- **A worker thread** starts with `new Worker(new URL("./worker.ts", import.meta.url))`.
  tsdown does not follow that URL. Add the file as an entry, give it a fixed name, and use
  the built name in the URL, or pass the URL from the host.
- **Files beside the code**, such as SQL, go in `copy`. Better: list them once in `files`
  of `package.json`, and copy that list.
- **Native packages** cannot go into a bundle. Leave them outside and install them in the
  image.

## Options

| Option | Default | Use |
| --- | --- | --- |
| `entry` | `src/index.ts` | A glob, a list, or `{ "lib/*": "src/*.ts" }`. `!` leaves files out |
| `format` | `esm` | Keep it. CommonJS adds a second copy of your state |
| `platform` | `node` | `node`, `browser` or `neutral`. It chooses conditions and Node built-ins |
| `target` | From `engines.node` | `esnext` when you choose the runtime |
| `outDir`, `clean` | `dist`, `true` | Give each program its own folder, or one build cleans the other |
| `deps` | `dependencies` outside | See below |
| `dts` | On when `package.json` has `types` | `{ sourcemap: true }` lets an editor jump to the source |
| `unbundle` | `false` | One output for each source file |
| `minify` | `dce-only` | Removes dead code and keeps names, so a stack trace is readable |
| `treeshake` | `true` | `{ moduleSideEffects: "no-external" }` when no package needs to run at load |
| `sourcemap` | `false` | `true` for a program that you debug in production |
| `nodeProtocol` | `false` | `true` writes `node:fs` for `fs` |
| `fixedExtension` | `true` on `node` | `false` gives `.js` in a package with `"type": "module"` |
| `hash` | `true` | The hash in the name of a chunk |
| `define`, `env`, `envFile` | None | Values at build time. Never a secret: it is text in the output |
| `copy` | None | Files that belong beside the code |
| `exports` | `false` | Writes `exports` into `package.json`. Do not use it when that file is the source |
| `publint`, `attw`, `unused` | `false` | Checks for a package that you publish |
| `failOnWarn` | `false` | `true`. A warning about a missing dependency is a failure in production |
| `checks` | All on | Turn off one that is wrong for you, by its name |
| `exe` | `false` | One binary with Node inside. Needs Node 25.7, and it is experimental |
| `workspace` | Off | Builds many packages in one process. Mise already does this, with a cache |
| `hooks`, `plugins` | None | Rolldown plugins. Use them last |
| `inputOptions`, `outputOptions` | None | The options of Rolldown itself |

An option such as `dts`, `publint` or `failOnWarn` also takes `"ci-only"` and
`"local-only"`. Avoid them: a build that differs in CI hides its failure from you.

### `deps`

| Field | Meaning |
| --- | --- |
| `neverBundle` | Stays an `import`. `true` for everything outside the package |
| `alwaysBundle` | Goes inside, also when it is in `dependencies` |
| `onlyBundle` | A list of what may go inside. Anything else fails the build. `false` says that you want all of it |
| `onlyImport` | A list of what the output may import. Anything else fails the build |

Without them, tsdown leaves `dependencies` and `peerDependencies` outside, and it puts a
`devDependency` that you import **inside**. That is how a test library gets into a release, so
set `onlyBundle` or `onlyImport` for each kind of build.

## Types

With `isolatedDeclarations` in `tsconfig.json`, Oxc writes the `.d.ts` files in
milliseconds. It asks for a written type on each export, which is also what JSR wants.
Without it, the TypeScript compiler does the work, and `typescript` must be installed.

## Prove the result

A build that ends without an error can still be wrong. Test what you ship:

- **Program:** copy `dist/<name>/` to an empty folder, and start it there. It must not
  need `node_modules`.
- **Library:** `pnpm pack`, install the archive in an empty project, import each export,
  and run a type check there.
- Look at `import` lines in the output, and at its size. A jump in size is a dependency.

Give the build `sources`, `outputs = ["dist/**"]` and a cache in
[Mise](mise-tasks.md). Then nobody builds twice.

## Common mistakes

| Mistake | Result |
| --- | --- |
| A config in each package | They drift apart. One config and one rule for each kind |
| A file name for each entry in a `build` script | The next service is not in the release |
| Two programs with the same `outDir` | The second build deletes the first |
| `noExternal`, `external` | Old names. Use `deps.alwaysBundle` and `deps.neverBundle` |
| `require` shims for an ES module | Load the module with `import`. Node can `require()` it |
| Building before a test in the workspace | Slow, and the test runs old code. Read the source |

## Sources and limits

tsdown 0.23.12 and its [options](https://tsdown.dev/options/config-file). The config above built a
program and a library on 2026-12-25 with Node 26.15.1, and the program ran in an empty
folder on Node and Deno. `exe` and `workspace` come from the documentation only.
