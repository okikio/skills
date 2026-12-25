# pnpm-workspace.yaml: members, catalogs and install policy

Read this before you add a dependency, change a version, or touch
`pnpm-workspace.yaml` or `pnpm-lock.yaml`. For the fields of one package, read
[package.json](package-json.md).

`pnpm-workspace.yaml` answers three questions for the whole repository: which
folders are packages, which version of each outside package we use, and what an
install may do.

## How we use it

```yaml
packages:
  - apps/*
  - packages/*/*
  - tools/*

catalogMode: strict
catalog:
  "@std/expect": jsr:^1.0.20
  tsdown: ^0.23.12
  zod: ^4.6.6

allowBuilds:
  esbuild: true
  sharp: true
```

- **Each outside version is here, once.** A `package.json` says `catalog:`.
- **Our own packages use `workspace:*`.** An install can then never take a copy from
  the registry.
- **A JSR package goes here too**, as `jsr:^1.0.20`. The import stays bare.
- **One lock file.** Commit `pnpm-lock.yaml`, and never edit it by hand. After a merge
  conflict in it, run `pnpm install`.
- **The settings are here, not in `.npmrc`.** Since version 11, pnpm reads only
  registry, login, TLS and proxy settings from `.npmrc`.
- **Mise installs pnpm**, so `package.json` needs no `packageManager` field that
  could name another version.

## Add, change and remove

| You want to | Command |
| --- | --- |
| Add a package to one member | `pnpm --filter @demo/app add zod` |
| Add a development package | `pnpm --filter @demo/app add --save-dev tsdown` |
| Add from JSR | `pnpm --filter @demo/app add jsr:@std/expect` |
| Use another member | `pnpm --filter @demo/app add @demo/db --workspace` |
| Change a version for everybody | Edit the line in `catalog`, then `pnpm install` |
| See what is old | `pnpm outdated --recursive` |
| Update everything in the catalog | `pnpm update --recursive --latest` |
| Move old versions into the catalog | `pnpm catalog migrate` |
| Ask why a package is here | `pnpm why --recursive <name>` |

With `catalogMode: strict`, `pnpm add` writes the version into the catalog and
`catalog:` into the package. It refuses a version that does not fit the entry that is
there. That is what you want: change the entry for everybody, or do not change it.

| `catalogMode` | `pnpm add` |
| --- | --- |
| `manual`, the default | Writes the version into `package.json` |
| `prefer` | Uses the catalog, and warns for another version |
| `strict` | Uses the catalog, and fails for another version |

### Catalogs

`catalog:` works in `dependencies`, `devDependencies`, `peerDependencies`,
`optionalDependencies` and in `overrides`. `pnpm pack` and `pnpm publish` replace it
with the real range, and `workspace:*` with the real version.

Give a second version a named catalog, only while a migration runs:

```yaml
catalogs:
  react18:
    react: ^18.3.1
```

The package then says `"react": "catalog:react18"`.

To let an install remove entries without a user, use the longer form. The packages
then go under `entries`:

```yaml
catalog:
  mode: strict
  unused: prune
  entries:
    zod: ^4.6.6
```

Two errors tell what is missing. `ERR_PNPM_CATALOG_ENTRY_NOT_FOUND_FOR_SPEC` means
that a package says `catalog:` and the catalog has no such name. "The 'default'
catalog was defined multiple times" means that both `catalog` and `catalogs.default`
exist.

### `workspace:`

| You write | A published package has |
| --- | --- |
| `workspace:*` | `1.5.0` |
| `workspace:~` | `~1.5.0` |
| `workspace:^` | `^1.5.0` |

Use `workspace:^` in a library that you publish, so its users can share one copy.
Use `workspace:*` in everything else.

## Run something in many packages

Let [Mise](mise-tasks.md) run tasks, because it also has the cache and the inputs. Use
`--filter` for pnpm's own work, such as `add` and `why`:

| Filter | Selects |
| --- | --- |
| `@demo/app` | One package |
| `@demo/app...` | It, and what it depends on |
| `...@demo/db` | It, and what depends on it |
| `./packages/**` | A folder |
| `[origin/main]` | What changed since that commit |
| `!@demo/old` | Everything except this one |

Quote a filter that has `!`, `*` or `[`. Add `--fail-if-no-match` in a script. Without it, a wrong name
is a success that did nothing.

## What an install may do

These defaults are safe in pnpm 12. Do not turn them off to make an install pass.

| Setting | Default | Meaning |
| --- | --- | --- |
| `strictDepBuilds` | `true` | An install fails when a package has a build script that nobody approved |
| `allowBuilds` | Empty | The approved ones: `esbuild: true`, or `core-js: false` to refuse |
| `minimumReleaseAge` | `1440` minutes | A version must be a day old. `minimumReleaseAgeExclude` lists your own packages |
| `blockExoticSubdeps` | `true` | A package of a package cannot come from Git or a tarball |
| `verifyDepsBeforeRun` | `install` | `pnpm run` installs first when `node_modules` is old |
| `frozenLockfile` | `true` in CI | An install fails when the lock is old |
| `nodeLinker` | `isolated` | A package can load only what it declares |
| `autoInstallPeers` | `true` | A missing peer is installed |

Read a build script before you approve it, with `pnpm approve-builds`. A package that
works only with `nodeLinker: hoisted` or `shamefullyHoist` uses a package that it did
not declare. Declare it, or add it with `packageExtensions`.

## Repair a dependency of a dependency

In this order:

1. Update the package that brings it in.
2. `overrides` in this file: `"bar@^2.1.0": 3.0.0`. Say why in a comment, and when it
   can go. An override changes every user of that package.
3. `packageExtensions`, when a package forgot to declare something.
4. `pnpm patch <name>` for a small repair in its code. The patch file is in the
   repository, under `patchedDependencies`.

## Deno in the same workspace

Deno reads `package.json`, `workspace:*` and `catalog:`, and it uses the same
`node_modules`. So do not write a version again in [deno.jsonc](deno-json.md), and do not run
`deno install` where pnpm owns the install. Two installers would each write their
own lock.

## Common mistakes

| Mistake | Result |
| --- | --- |
| `"zod": "^4.0.0"` in one package, `^4.6.0` in another | Two copies. `instanceof` fails, and types do not match |
| `"@demo/db": "^1.0.0"` for our own package | pnpm can download an old copy. `linkWorkspacePackages` is off by default |
| A folder that no pattern in `packages` has | The package is not in the workspace, and no message says it |
| `workspaces` in the root `package.json` | pnpm ignores it when this file exists |
| Settings in `.npmrc` | Ignored, without an error |
| `pnpm install --no-frozen-lockfile` in CI | CI tests versions that nobody reviewed |
| `minimumReleaseAge: 0` for one urgent update | Every package loses the protection. Use the exclude list |

The [structure lint](lint.md#rules-for-the-repository) reports the first two, and a catalog entry
that nobody uses.

## Sources and limits

pnpm 12.30.1 on Linux x64, 2026-12-25: the
[settings](https://pnpm.io/settings), [catalogs](https://pnpm.io/catalogs) and
[workspaces](https://pnpm.io/workspaces) pages, and each command in a workspace with
two packages. `pnpm config list` shows the values in use.
