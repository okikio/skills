# mise.toml: tools, settings, packages and CI

Read this before you change `mise.toml`, `mise.lock` or a CI workflow. For a task,
read [Mise tasks](mise-tasks.md) also.

Mise does four jobs in one file: it installs the tools, sets the environment, runs
the tasks and installs the packages. So a new person needs one command, and CI
needs the same one.

## How we use it

- **One `mise.toml`, at the root.** A package has none. Mise reads `package.json`
  scripts as tasks, so a package does not need a config.
- **Commit `mise.lock`.** It has the exact version, address and checksum of each
  tool for each platform. CI installs with `--locked`.
- **`mise.toml` has settings, and `.mise/tasks/` has the work.** Keep a table in
  TOML and a script in a file, where an editor can check it.
- **Mise owns the environment.** Write each variable once in `[env]`, with its
  default and a comment. The application reads it through its own schema.
- **CI runs `mise run <task>`.** If CI needs a step that a person cannot run, make
  a task for it. Do not write a GitHub Action of your own.
- **Turn on experimental features when they remove code.** Set `min_version`, so an
  older Mise stops with a clear message.

```toml
min_version = "2026.12.17"
monorepo_root = true
redactions = ["*_SECRET", "*_KEY", "*DATABASE_URL"]

[settings]
experimental = true
lockfile = true
lockfile_platforms = ["linux-x64", "linux-arm64", "macos-arm64", "windows-x64"]
task.auto_infer = ["node"]
task.output = "keep-order"
task.source_freshness_hash_contents = true

[tools]
node = "26"
deno = "2"
pnpm = "12"
"aqua:koalaman/shellcheck" = { version = "0.12.0", lazy = true, lazy_bins = ["shellcheck"] }

[deps.pnpm]
auto = true

[vars]
root = "{{ config_root }}"

[env]
_.path = ["node_modules/.bin"]
_.file = [".env", ".env.local"]
POSTGRES_PORT = { default = "5432" }
DATABASE_URL = { default = "postgresql://postgres@localhost:${POSTGRES_PORT}/app" }

[monorepo]
lockfile = true
config_roots = [".", "apps/*", "packages/*"]
```

## Which file wins

Mise reads every config from the current folder up to `/`, and then the one of the
user. The nearest file wins. In one folder the order is, from strong to weak:

| File | Commit it |
| --- | --- |
| `mise.<env>.local.toml` | No |
| `mise.local.toml` | No |
| `mise.<env>.toml`, read when `MISE_ENV=<env>` or `-E <env>` | Yes |
| `mise.toml`, or `.mise/config.toml`, or `.config/mise.toml` | Yes |

`mise config ls` lists the files that Mise read, and `mise config get <key>` shows
one value. Look there first when a value surprises you.

`.node-version`, `.nvmrc` and `rust-toolchain.toml` are other owners of the same
version. Mise ignores them until `idiomatic_version_file_enable_tools` names the
tool. Keep one owner: delete such a file, or let Mise read it and leave the tool
out of `[tools]`.

A config can run code, so a new checkout needs `mise trust` once. Read the file
before you trust it. Do not trust a folder of other people's code to make a script
green.

## `[tools]`

| You write | You get |
| --- | --- |
| `node = "26"` | The newest 26 that `mise.lock` allows |
| `node = "26.15.1"` | That version |
| `node = "latest"` | The version in the lock. Without a lock, a different one on each machine |
| `node = ["26", "24"]` | Both, and the first one on `PATH` |
| `"aqua:rhysd/actionlint" = "1.7.12"` | A tool from a named backend |
| `{ version = "1.7.12", lazy = true, lazy_bins = ["actionlint"] }` | An install at the first use of the command |
| `{ version = "3", os = ["linux"] }` | A tool for one system |

Name the backend for a tool that is not a core tool. A short name can move to
another backend later. Prefer `aqua:` and `github:`, because they check a
signature or a checksum. `npm:`, `pipx:`, `cargo:` and `go:` build or run on
another tool, so that tool must be in `[tools]` too.

Use `lazy` for linters and deployment tools. A test job then does not download them.

### `mise.lock`

```sh
mise lock                    # resolve the tools and write the lock
mise lock --check            # fail if the lock is old; for CI
mise lock --bump node        # the newest version that mise.toml allows
mise install --locked        # install what the lock says, and nothing else
```

`lockfile_platforms` lists the platforms of your team and of CI. Without it, the
lock has only the machine that wrote it, and CI on another system fails.
Mise checks the signature of the file that it downloads. An entry for another
platform comes from the release data only, and its first install there checks it.
In a monorepo, `[monorepo] lockfile = true` keeps one lock at the root.

## `[env]`

| You write | What happens |
| --- | --- |
| `PORT = "8000"` | The value **replaces** what your shell says, and a `_.file` above it |
| `PORT = { default = "8000" }` | `.env`, your shell and a deployment win |
| `TOKEN = { required = "Ask in #platform" }` | A command stops with this text when it is empty |
| `TOKEN = { value = "…", redact = true }` | The value is `[redacted]` in task output |
| `PORT = false` | The variable is removed |
| `NODE_VERSION = { value = "{{ tools.node.version }}", tools = true }` | Read after the tools are there |
| `_.file = ".env"` | Read a dotenv, JSON, YAML or TOML file. A file that does not exist is skipped |
| `_.path = ["node_modules/.bin"]` | Added in front of `PATH` |
| `_.source = "scripts/env.sh"` | The exports of a Bash script |

Use `default` for almost everything. A plain value looks harmless, but nobody can
override it, and a deployment then runs with the value of your laptop.

Values expand `$NAME` and `{{ … }}`, and they can use only what is written above
them. When both have a name, `.env` wins over your shell: `PORT=9 mise run dev` does
nothing if `.env` has `PORT`. `mise set` lists each variable, its value and the file that it comes from.

Put a wide pattern in `redactions` only for secrets. If `POSTGRES_DB=app` is
hidden, the word "app" disappears from every message. Mise hides text line by line,
and not at all in a `raw` or `interactive` task. Let CI mask its own secrets too.

A secret never goes in `mise.toml`. Let the setup task write a random one into
`.env`, or read it from a store with `[secrets.fnox]` and give it to one task.

## `[deps]`

`[deps.pnpm]` with `auto = true` runs `pnpm install` before a task when a manifest
or the lock changed. A person then never has old packages. `mise deps install
--explain` says why it runs. There are providers for npm, pnpm, Yarn, Bun, Deno,
uv, Go and others. A table with `sources`, `outputs` and `run` makes your own, for
example to write a client from a schema.

## `[settings]` that matter

| Setting | Why |
| --- | --- |
| `experimental = true` | The artifact cache, `deps`, `skills` and locks need it |
| `lockfile`, `lockfile_platforms` | See above |
| `task.auto_infer = ["node"]` | Each script in a `package.json` becomes a task |
| `task.output = "keep-order"` | The lines of one task stay together |
| `task.source_freshness_hash_contents` | Compare contents. A branch switch does not repeat the work |
| `jobs` | How many tasks run at once. The default is 8 |

`mise settings` lists the values in use, and `mise settings ls --all` lists every
one with its default. Read that before you invent a flag.

## `[skills.*]`

Mise can install a skill collection as it installs a tool, with its revision in
the lock:

```toml
[settings.skills]
dirs = [".agents"]
auto_sync = true

[skills.work-standard]
source = "git::https://github.com/okikio/skills.git"
ref = "main"
path = "standard"
```

`mise skills upgrade work-standard` moves to a new revision.

## CI

`jdx/mise-action` installs Mise and the tools, and caches them. The rest is one
line for each job:

```yaml
jobs:
  test:
    runs-on: ubuntu-26.04
    timeout-minutes: 15
    steps:
      - uses: actions/checkout@v7
      - uses: jdx/mise-action@v5
        with: { version: 2026.12.17 }
      - run: mise run test
```

- Give each independent check its own job, or run them with `:::` in one job. All
  the failures then come at once.
- For one slow suite, use `--shard ${{ matrix.shard }}/4`.
- Pin an action by its commit when the workflow has a secret. Mise's
  `github-actions` upgrade keeps the pins new.
- `--affected` compares with `HEAD~1`, so the checkout needs `fetch-depth: 0`, or the
  revisions in `--affected-base` and `--affected-head`.
- Run the same command on your own machine before you push.
- `mise upgrade --pr` opens the update pull requests for tools, packages, actions
  and images, from one scheduled job.

Cache downloads and packages, not large images. Restoring a cache of some hundred
megabytes is often slower than a pull from a registry.

## When something is wrong

| You see | Look at |
| --- | --- |
| Another version than you expect | `mise ls --current`, and then `mise config ls` |
| A value that you cannot change | A plain value in `[env]` in place of `default` |
| `mise lock` or `install --monorepo` finds nothing | `config_roots` without `"."` |
| CI fails with "not in lockfile" | `lockfile_platforms`, and then `mise lock` |
| A task that is missing | The execute bit, `mise tasks --all`, and `mise tasks validate` |
| On Windows, `//name:task` becomes a path | Git Bash. Use PowerShell in the workflow |
| "experimental" in the message | `[settings] experimental = true` |

`mise doctor` prints the rest.

## Sources and limits

Mise 2026.12.17: its [docs](https://github.com/jdx/mise/tree/main/docs) and
commands, read and run on Linux x64 on 2026-12-25. `mise settings ls --all` and
`mise <command> --help` describe the version that you have, and they win over this
page.
