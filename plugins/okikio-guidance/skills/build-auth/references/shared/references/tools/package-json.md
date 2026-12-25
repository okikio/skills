# package.json: identity, exports, dependencies and scripts

Read this before you create a package, add an export, a dependency or a script, or
publish. Versions of outside packages are in the [pnpm catalog](pnpm.md).

`package.json` is the contract of a package. It says what others may import, what the
package needs, and which work it can do. Node, Deno, Bun, TypeScript, pnpm, Mise and
bundlers all read it, so nothing in it is a detail.

## A package inside the workspace

```json
{
  "name": "@demo/db",
  "version": "1.0.0",
  "description": "PostgreSQL schema and client for the services",
  "private": true,
  "type": "module",
  "imports": { "#/*": "./*" },
  "exports": {
    ".": "./src/mod.ts",
    "./client": "./src/client.ts"
  },
  "scripts": {
    "check": "deno check .",
    "test": "deno test -P=build .",
    "build": "tsdown"
  },
  "dependencies": {
    "@demo/env": "workspace:*",
    "zod": "catalog:"
  },
  "devDependencies": { "@std/expect": "catalog:" }
}
```

- `exports` points at the TypeScript source. Deno, Node, Bun and Vite run it as it is,
  so nobody builds first. This works because pnpm links the folder: Node does not
  remove types from a file that is really inside `node_modules`.
- `imports` gives short names inside the package. Bun 1.4.5 does not read `#/`. A package that
  also runs on Bun names a folder: `"#src/*": "./src/*"`.
- `private: true` until somebody decides to publish.
- `"type": "module"` always. Without it, Node reads `.js` as CommonJS.

## `exports`

An export is a promise. Only what is listed can be imported, and everything else is
free to change. Add a path when a caller needs it, and not before.

| You write | Others import |
| --- | --- |
| `".": "./mod.ts"` | `@demo/db` |
| `"./client": "./src/client.ts"` | `@demo/db/client` |
| `"./icons/*": "./src/icons/*.ts"` | `@demo/db/icons/close` |
| `"./icons/internal/*": null` | Nothing: this part stays closed |
| `"./package.json": "./package.json"` | The manifest, for tools |

- One path for one capability: `./client`, `./testing`. A caller then loads only that,
  and the import says what it uses.
- The key has no extension. The target has the real one.
- A pattern opens every file that fits it. Prefer names, except for a real collection.
- The package can import itself by its name. An example or a test then proves the
  export.

A published package can give each reader its own file. The first condition that fits
wins, so the order matters:

```json
{
  "exports": {
    ".": {
      "types": "./dist/mod.d.ts",
      "deno": "./mod.ts",
      "browser": "./dist/browser.js",
      "default": "./dist/mod.js"
    }
  }
}
```

`types` is first and `default` is last. Do not add `require`: Node loads an ES module
with `require()`. Do not add `main` or `module`: `exports` replaces them.

## `imports`

`"#/*": "./*"` gives the package a root, so a file deep inside writes `#/store/rows.ts`
and not `../../store/rows.ts`. Node 24.14, 25.4 and later, Deno and TypeScript read it. Bun 1.4.5 does not, but it reads
a name such as `#src/*`. Every name
starts with `#`, and nobody outside can use it.

It can also choose a file for a runtime:

```json
{ "imports": { "#socket": { "deno": "./socket/deno.ts", "default": "./socket/node.ts" } } }
```

## Dependencies

| Group | Put here |
| --- | --- |
| `dependencies` | What the exported code loads |
| `devDependencies` | Tests, benchmarks and build tools of this package |
| `peerDependencies` | A library that the caller must share, such as React or Drizzle. Give a wide range |
| `peerDependenciesMeta` | `{ "optional": true }` for a peer that only one export needs |
| `optionalDependencies` | Native code that can fail to install |

- Declare what you import, in the package that imports it. pnpm hides the rest, so a
  package that works by luck fails somewhere else.
- A type in your public API belongs to `dependencies` or to a peer, not to
  `devDependencies`.
- `"zod": "catalog:"` for outside packages, and `"@demo/db": "workspace:*"` for ours.
- A published package with a `jsr:` dependency becomes `npm:@jsr/…`. Its users then need the
  `@jsr` registry in their npm config. Use it only for development, or bundle it.

## Scripts

A script is one command for this package. [Mise](mise-tasks.md) imports it as a task,
orders it and caches it.

- Use the same names in each package: `check`, `test`, `build`, `dev`, `bench`. Then
  `mise run '//...:test'` finds them all.
- Select files with a folder or a glob: `deno test .`, never `deno test rows.test.ts`.
- No `cd ../..`, no loop over packages and no `pnpm run` that calls another script.
- `test:unit` and `test:browser` when a kind needs other things.
- A script runs with the package's own `node_modules/.bin`, so `tsdown` needs no path.
- Avoid `pre…` and `post…` names. pnpm runs them, Mise and Deno do not show them, and
  nobody expects the extra work. `prepare` and `prepublishOnly` belong to publishing.

Keep a root script only for a person who does not have Mise, and let it call the task.

## Publish

```json
{
  "name": "@okikio/duration",
  "version": "0.1.1",
  "description": "Exact lengths of time, without a calendar",
  "license": "MIT",
  "type": "module",
  "sideEffects": false,
  "engines": { "node": ">=24" },
  "exports": { ".": { "types": "./dist/mod.d.ts", "default": "./dist/mod.js" } },
  "files": ["dist"],
  "repository": { "type": "git", "url": "git+https://github.com/okikio/utils.git", "directory": "packages/duration" },
  "publishConfig": { "access": "public" }
}
```

| Field | Why |
| --- | --- |
| `files` | The list of what goes into the package. Without it, tests and fixtures go too |
| `sideEffects` | `false` lets a bundler drop what is not used. List the files that do something when they load, such as `"./polyfill.js"` |
| `engines` | The oldest runtime that you test |
| `repository.directory` | npm needs it to link a package of a monorepo, and to check provenance |
| `publishConfig.exports` | pnpm puts it in place of `exports` at publication. Source paths in the workspace, `dist` for others |
| `publishConfig.directory` | Publish a folder that the build writes, with its own manifest |

Before you publish, look at the result and not at the source:

```sh
pnpm pack --pack-destination .tmp
tar -tzf .tmp/*.tgz          # only what users need
pnpm exec publint            # exports, files and types
pnpm exec attw --pack .      # do the types resolve?
```

Then install the archive in an empty project, and import each export there. Raise the
version with the release tool of the repository, not by hand.

## Fields that you can leave out

`main`, `module`, `types` at the top, `browser`, `directories`, `keywords: []` and
`author: ""`. They are old, empty, or a second owner of what `exports` says.
`packageManager` and `devEngines` are useful without Mise. With Mise, `mise.toml` has the
versions.

## Common mistakes

| Mistake | Result |
| --- | --- |
| `default` before `types` | TypeScript reads the JavaScript, and everything is `any` |
| An export of a file that moved | It fails at the user, not in your tests. The lint rule `export-file` finds it |
| TypeScript source in a published `exports` | Node refuses to remove types inside `node_modules` |
| `../db/src/rows.ts` from another package | The boundary is gone, and the package cannot change |
| `sideEffects: false` with a polyfill | A bundler drops the polyfill |
| `*` or `latest` as a version | Another version on each machine |
| A script that starts with `npx` | It can download code. Declare the tool |

## Sources and limits

Node 26.15.1 [packages](https://nodejs.org/api/packages.html), pnpm 12.30.1
[package.json](https://pnpm.io/package_json), and Deno 2.9.10. The import, export and
type rules ran in a workspace on 2026-12-25. Nothing was published for this page.
