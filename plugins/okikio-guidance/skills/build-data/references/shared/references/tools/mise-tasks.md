# Mise tasks: .mise/tasks, package scripts and the cache

Read this before you add or change a task, a script in `package.json`, or a CI step.
[mise.toml](mise.md) describes the tools and the environment that a task gets.

A task is the only door to the work of a repository. A person, an agent and CI all
use the same one, so nobody learns a second command.

## Where a command goes

| The command | Goes in |
| --- | --- |
| Works on one package: check, test, build, dev | `scripts` in its `package.json`, without a tool version or a flag that every package repeats |
| Works on the repository: setup, database, release, lint | A file in `.mise/tasks/` |
| Combines tasks and nothing else | One line in `mise.toml` |
| Sets inputs, outputs and order for one name in every package | `[monorepo.task_defaults.<name>]` |
| Needs types or a library | A TypeScript file in `.mise/tasks/`, which imports the packages of the repository |
| Is a program with parts and tests of its own | A package in `tools/`, and a task that calls it |

A task starts programs. TypeScript does not: it has no child processes, and it
never starts a check or a test. A small task stays one file. When it grows parts that
need tests, it is a program, so move it to a package.

## Ask Mise before you add a flag

A `--` in a command, a new flag in a script and a loop over packages have one thing in
common: they often repeat something that Mise does already. Look here first.

| You are about to write | Mise has |
| --- | --- |
| A flag that selects packages | `//...:test`, `--affected`, path aliases such as `db:test` |
| A script that reads `Deno.args` or `process.argv` | `#USAGE` lines. The value arrives as `usage_*` |
| `mise run dev -- --port 9000` | A `#USAGE` flag: `mise run dev --port 9000` |
| A flag that only passes a setting on | A flag with `env="PORT"`, and `env` on the task that needs it |
| A script that splits test files over CI jobs | `shard`, and `mise run --shard 2/4 test` |
| A check for "did something change?" | `sources`, `outputs` and `cache` |
| The same five lines in four tasks | `[task_templates.<name>]` and `extends` |
| A script that starts a database and waits for it | `[daemons]`, with `ready_port` or `ready_cmd` |
| A script that starts several programs together | A daemon group, or `depends` |
| A loop that tries again | `retry`, and first the reason why it fails |
| "Are you sure?" | `confirm` |
| A file lock | `lock` |
| A script that starts something on each change | `mise watch <task>` |

`mise run` gives everything after the name of the task to the task. So a flag of Mise comes
first: `mise run --shard 1/2 test`. In the other order the test program gets `--shard`.

## Write a file task

```bash
#!/usr/bin/env bash
#MISE description="Start the local database"
#MISE sources=["compose.yaml"]
#MISE outputs={auto=true}
#USAGE flag "--analytics" help="Start ClickHouse too"
#USAGE arg "[service]" help="One service only" default="postgres"
set -euo pipefail

docker compose up --detach --wait "${usage_service?}"
if [[ "${usage_analytics:-false}" == true ]]; then
  docker compose --profile analytics up --detach --wait clickhouse
fi
```

- The path is the name: `.mise/tasks/db/start` is `db:start`. The file `_default`
  has the name of its folder. Mise leaves `.sh` out of the name.
- The file must be executable: `chmod +x`. Mise does not list it otherwise.
- `#MISE` lines hold TOML. `run`, `file` and `usage` have no effect there.
- `#USAGE` lines stay together, above the first blank line or code. Mise checks the
  arguments, writes `--help` and completes them in the shell.
- A value arrives as `$usage_name`. `${usage_name?}` stops when it is missing.
- `set -euo pipefail` is needed as soon as there are two commands. A task that must show
  every failure has `set -uo pipefail`, `|| failed=1` after each command, and
  `exit "$failed"` at the end.
- One command at the end can use `exec`, so signals reach it.

| Usage | Meaning |
| --- | --- |
| `arg "<file>"`, `arg "[file]"` | Needed, and optional |
| `arg "[files]" var=#true` | Any number |
| `flag "-f --force"` | On or off |
| `flag "--kind <kind>" default="all" { choices "all" "types" }` | One of a list |
| `flag "--region <name>" env="AWS_REGION"` | The environment can give the value |

Help is `mise run <task> --help`. A flag of Mise goes before the name of the task,
and a flag of the task goes after it.

## Write a task in TypeScript

Use it when Bash would need a parser, a loop over data or a library. The file can import
every package of the repository.

```ts
#!/usr/bin/env -S deno run -P=workspace
//MISE description="Create the tables of the development database"
//USAGE flag "--port <port>" default="5432" help="Port of PostgreSQL"
import * as env from '@okikio/env';
import * as schema from '@okikio/schema';

const Arguments = env.define({
  usage_port: env.variable(
    schema.coerce.number({ integer: true, minimum: 1, maximum: 65535 }),
    { description: 'Port of PostgreSQL' },
  ),
});

const { usage_port: port } = Arguments.parseSync(env.ambient);
```

`.mise/tasks/db/setup.ts` is the task `db:setup`. The permissions come from the named set
`workspace` in `deno.jsonc`. Use choices in the usage line where the values are known,
because Mise then refuses a wrong one before the script starts.

## Write a TOML task

```toml
[tasks.verify]
description = "Everything that CI runs"
depends = ["lint", "//...:check", "//...:test"]

[tasks.release]
description = "Build, then publish"
confirm = { message = "Publish?", default = "no" }
run = [
  { task = "//...:build" },
  { tasks = ["pack:npm", "pack:jsr"] },
  "sampo publish",
]
```

| Property | Use it for |
| --- | --- |
| `depends` | Work that must pass first. Entries run at the same time |
| `depends_post` | Cleanup. It also runs when the task fails |
| `wait_for` | Order, but only if the other task runs anyway |
| `run = [ … ]` | Steps in order. `{ tasks = [ … ] }` and `{ parallel = [ … ] }` run together |
| `env`, `tools`, `dir` | Things that only this task needs |
| `timeout`, `retry` | A limit, and a second try. A retry hides a flaky test, so find the cause |
| `lock = "app-test-db"` | One run at a time on this machine, over all worktrees |
| `raw`, `interactive` | A program that needs the terminal. No labels, no cache, no redaction |
| `hide`, `alias`, `tags` | The list that people see. `mise run --tag lint` runs a kind |
| `extends` | A `[task_templates.<name>]` with shared fields |
| `deny_net`, `allow_env`, `allow_write` | A sandbox around the command |

`depends` runs its entries in parallel, so two of them must not write the same
files. `confirm` asks after `depends` ran. Put dangerous work in `run`.

## Give a flag to another task

`{{ usage.name }}` works in `run`, and not in the `env` of the same task. Pass it to the
task that needs it:

```toml
[tasks.dev]
description = "Start the application"
usage = '''
flag "--without <service>" var=#true help="Leave out a service" {
  choices "support" "documents"
}
'''

[[tasks.dev.run]]
task = "gateway:dev"
env = { WITHOUT = "{{ usage.without | join(sep=',') }}" }
```

`mise run dev --without support` then starts `gateway:dev` with `WITHOUT=support`. The
program reads one setting, from a deployment or from a person.

## Keep a program running

A task ends. A **daemon** is a program that keeps running until you stop it, such as a
database or a development server. Mise starts it, waits until it is ready, and starts what
depends on it.

```toml
[daemons.database]
run = "exec docker compose up --no-log-prefix postgres"
ready_cmd = "docker compose exec -T postgres pg_isready"

[daemons.api]
task = "gateway:dev"
depends = ["database"]
ready_port = 8000

[daemon_groups]
default = ["api"]
```

| Command | Does |
| --- | --- |
| `mise daemons start` | Starts the group `default`, in the right order |
| `mise daemons start database` | Starts one |
| `mise daemons` | Shows what runs |
| `mise daemons logs api` | Shows the output of one |
| `mise daemons stop` | Stops all of this project |

A task that needs one says `daemons = "database"`. The definition of a container stays in
`compose.yaml`, so its version is in one place. Daemons are experimental and need the tool
`pitchfork`, 2.28 or later for `task`.

## Run tasks in a workspace

With `task.auto_infer = ["node"]`, each script of a workspace package is a task.
The edges come from `package.json`, so the order is always right.

| Command | Runs |
| --- | --- |
| `mise run //packages/db:test` | One package |
| `mise run db:test` | The same, with `[monorepo.path_aliases]` `db = "packages/db"` |
| `mise run :test` | The package around this folder |
| `mise run '//...:test'` | Every package |
| `mise run '//packages/...:test'` | Every package below a folder |
| `mise run '//...:test:*'` | Each `test:unit`, `test:browser` and so on |
| `mise run lint ::: '//...:check'` | Two selections at the same time |
| `mise run --affected test` | Only the packages that changed, and those that use them |
| `mise run --affected --affected-explain --dry-run test` | Why, without a run |

`^` means the packages that this one depends on. Write the rule once for all:

```toml
[vars]
root = "{{ config_root }}"

[monorepo.task_defaults.build]
depends = ["^build"]
sources = ["**/*", "^**/*", "{{ vars.root }}/pnpm-lock.yaml", "!@gitignore"]
outputs = ["dist/**"]
cache = { enabled = true }

[monorepo.task_defaults.test]
sources = ["**/*", "^**/*", "{{ vars.root }}/pnpm-lock.yaml", "!@gitignore"]
outputs = []
cache = { enabled = true }
```

In a default, `{{ config_root }}` is the folder of each package. A variable of the root
config keeps the folder of the root.

A lockfile names a workspace package and not its contents. Without `^**/*`, a
change in a package does not repeat the tests of the packages that use it.

Never write a list of packages or of files in a command. Use `//...`, a glob or
`--affected`, so the next package runs without a change. A name of one test file
in a command is a mistake for the same reason.

## Skip work that is done

| You declare | When nothing changed |
| --- | --- |
| `sources` | Skipped. Mise keeps a mark in place of outputs |
| `sources` and `outputs` | Skipped when the outputs exist |
| The same, and `cache = { enabled = true }` | Skipped, or restored with its log after a branch switch |
| `sources`, `outputs = []` and the cache | For a check or a test, which writes no file |
| `outputs` alone | Runs every time. The lint rule `task-cache` reports it |

- List everything that changes the result: the config of the tool, the lock, a
  shared `tsconfig.json`. Add a variable with `cache.env`, and a tool version with
  `cache.command_inputs`.
- End `sources` with `!@gitignore`, so an ignored folder is not read.
- `cache.audit` on Linux reports a file that the task read and did not list.
- `mise run --force` runs it anyway. A result is only as good as its inputs: use
  `--force` when you prove a fix.
- A task with a side effect, such as a deployment or a migration, has no `sources`.
- The cache is on one machine. A **remote cache** shares results between CI and people: set
  `task.cache.remote_url` and `task.cache.remote_namespace`. Only CI on a protected branch
  writes. The server is `mbx-cache`, which can keep its files in S3 storage. It has no
  release yet, so build it from a fixed commit.
- A skip says that the inputs are the same. It does not say that a generated file is
  right, so a generator also has a mode that compares its output with the file.
- `mise tasks info <task>` prints the inputs that Mise uses.

## Control a run

| Flag | Effect |
| --- | --- |
| `--jobs 4` | At most four at once |
| `--continue-on-error` | Show every failure, not only the first. Use it in CI |
| `--dry-run` | Print the commands |
| `--force` | Leave the freshness check out |
| `--skip-deps` | Without `depends` |
| `--output summary` | One line for a task that passes |
| `--report-file report.json` | The state of each task: `passed`, `cached`, `flaky`, `not_run` |
| `--shard 2/4` | One part of the files in `shard` |

`mise watch <task>` repeats a task when its `sources` change. `mise tasks deps`
draws the order, and `mise tasks graph --explain` shows where each edge comes from.

## Give a repository few tasks

A person must be able to read `mise tasks` and pick. Start with these names, and
add one only when it does something else:

| Task | Does |
| --- | --- |
| `setup` | Everything for a new checkout, and it can run twice |
| `dev` | The application, with what it needs |
| `check`, `test`, `build`, `lint` | One kind of work. `--fix` for lint |
| `verify` | All that CI runs |
| `db:*`, `release:*` | A subject with several verbs |

A new variation is a flag, not a new task. Hide what people do not start.

## Common mistakes

| Mistake | Result |
| --- | --- |
| A script that calls `mise run` for each package in a loop | No order, no cache, and it stops at the first failure |
| `mise run a && mise run b` in CI | You see one failure in each push. Use `:::` with `--continue-on-error` |
| `deno task` that calls `pnpm`, that calls `mise` | Three owners for one command |
| A `package.json` script that names a file | The next file never runs |
| Two tasks that differ in one flag | People run the wrong one |
| A test task with no `sources` and a slow setup | Each run pays again |
| Reading `$1` in a task with a usage spec | The value is in `$usage_name` |

## Sources and limits

Mise 2026.12.17: `docs/tasks/` in the
[source](https://github.com/jdx/mise/tree/main/docs/tasks). The examples ran on
Linux x64 on 2026-12-25. The artifact cache, `auto_infer`, `retry`, `shard` and
`lock` pools are experimental, so check their names after an upgrade.
