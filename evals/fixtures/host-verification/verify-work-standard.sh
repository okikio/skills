#!/usr/bin/env bash
# Install the authored collection from one branch and replay the locked revision.
set -euo pipefail
fixture=$(mktemp -d)
trap 'rm -rf -- "$fixture"' EXIT
producer="$fixture/upstream"
source=$PWD
deno_bin=$(mise which deno)
oxlint_bin=$(realpath .dist/tools/node_modules/.bin/oxlint)
mkdir "$producer" "$fixture/consumer" "$fixture/replay"
cp -R standard "$producer/"
export MISE_CONFIG_DIR="$fixture/config" MISE_STATE_DIR="$fixture/state"
export MISE_DATA_DIR="$fixture/data" MISE_CACHE_DIR="$fixture/cache"
export MISE_TRUSTED_CONFIG_PATHS="$fixture"
# The branch fixture tests upgrades without overriding Mise's release-age policy.
commit_fixture() {
  GIT_AUTHOR_DATE="$1" GIT_COMMITTER_DATE="$1" git -C "$producer" \
    -c user.name=Fixture -c user.email=fixture@example.test commit -qm "$2"
}
git -C "$producer" init -qb main
git -C "$producer" add standard
commit_fixture 2020-01-01T00:00:00Z 'Record the standard'
cd "$fixture/consumer"
git init -q
cat > mise.toml <<TOML
[settings]
experimental = true
lockfile = true

[settings.skills]
dirs = [".agents"]

[skills.work-standard]
source = "git::file://$producer"
ref = "main"
path = "standard"
TOML
mise lock
check_installation() {
  mise install --locked
  mise skills sync
  mkdir -p .claude
  ln -s work-standard/skills .agents/skills
  ln -s ../.agents/skills .claude/skills
  test -f .agents/work-standard/handbook/playbook.md
  test -f .agents/work-standard/references/comments.md
  test -f .agents/skills/build-apis/../../guides/software-quality.md
  test .agents/skills/build-apis/SKILL.md -ef .claude/skills/build-apis/SKILL.md
  test -f .agents/work-standard/lint/plugin.ts
}
check_installation
mkdir "$producer/standard/skills/install-probe"
printf '%s\n' '---' 'name: install-probe' 'description: Verify that the catalog grows without a consumer edit.' '---' > "$producer/standard/skills/install-probe/SKILL.md"
printf '\nInstall fixture revision.\n' >> "$producer/standard/handbook/playbook.md"
printf '\nInstall fixture revision.\n' >> "$producer/standard/guides/software-quality.md"
sed 's/Explain this export/Describe this export/' "$producer/standard/lint/rules/comments/export-docs.ts" > "$fixture/export-docs.ts"
mv "$fixture/export-docs.ts" "$producer/standard/lint/rules/comments/export-docs.ts"
git -C "$producer" add standard
commit_fixture 2020-01-02T00:00:00Z 'Update guidance, skills, and lint together'
mise skills upgrade work-standard
mise skills sync
test -f .claude/skills/install-probe/SKILL.md
grep -q 'Install fixture revision.' .agents/work-standard/handbook/playbook.md
grep -q 'Install fixture revision.' .agents/work-standard/guides/software-quality.md
cp mise.toml mise.lock "$fixture/replay/"
cd "$fixture/replay"
git init -q
export MISE_DATA_DIR="$fixture/replay-data" MISE_CACHE_DIR="$fixture/replay-cache"
check_installation
cmp mise.lock ../consumer/mise.lock
test -f .claude/skills/install-probe/SKILL.md
printf '%s\n' '{"lint":{"plugins":["./.agents/work-standard/lint/plugin.ts"]}}' > deno.json
printf '%s\n' '{"extends":["./.agents/work-standard/lint/oxlint.json"]}' > .oxlintrc.json
printf '%s\n' '/** Describe this file. */' '' 'export function count() { return 1; }' > probe.ts
# A missing comment is a warning. Oxlint prints it and succeeds, and Deno lint has no
# warnings, so there each finding is an error.
if "$deno_bin" lint probe.ts > lint.log 2>&1; then
  echo "Expected the synced lint plugin to reject an undocumented export" >&2
  exit 1
fi
grep -q 'Describe this export' lint.log
"$oxlint_bin" probe.ts > lint.log 2>&1
grep -q 'Describe this export' lint.log
printf '%s\n' '/** Return the number of staged rows in the fixture. */' 'export function count() { return 1; }' > probe.ts
"$deno_bin" lint probe.ts
"$oxlint_bin" probe.ts

# Both engines must agree with every case of the lint test, before and after a repair.
# They read the rules from the skills, as an agent does. Nothing is installed.
cases() {
  "$deno_bin" run --quiet --config "$source/deno.json" --allow-read --allow-write \
    "$source/tests/lint_project.ts" "$@"
}
for engine in deno oxlint; do
  if [[ "$engine" == deno ]]; then
    command=("$deno_bin" lint --json)
  else
    command=("$oxlint_bin" --format json)
  fi
  rm -rf cases
  cases "$PWD/cases"
  # Each run ends with an error, because the cases are wrong on purpose.
  "${command[@]}" cases > found.json 2> lint.log || true
  cases "$PWD/cases" plain < found.json
  "${command[@]/--json/--fix}" cases > /dev/null 2>&1 || true
  if [[ "$engine" == oxlint ]]; then "$oxlint_bin" --fix cases > /dev/null 2>&1 || true; fi
  "${command[@]}" cases > repaired.json 2> lint.log || true
  cases "$PWD/cases" repaired < repaired.json
done
# Oxlint has suggestions too: repairs that change what the program does.
# The rules that Oxlint turns on by itself stay out. One of them deletes unused code.
"$oxlint_bin" --allow correctness --fix --fix-suggestions cases > /dev/null 2>&1 || true
"$oxlint_bin" --format json cases > suggested.json 2> lint.log || true
cases "$PWD/cases" suggested < suggested.json

# The checker for manifests and tasks takes its parsers from the package.json beside it.
printf '%s\n' '{ "name": "demo", "type": "module" }' > package.json
structure() {
  "$deno_bin" run --quiet --no-lock --node-modules-dir=none --allow-env --allow-read --allow-ffi \
    .agents/work-standard/lint/structure/cli.ts --off tool-version .
}
structure
# A warning is printed, and the command still succeeds.
printf '%s\n' '---' 'import Row from "./Row.tsx";' '---' '{rows.map((row) => <Row client:load row={row} />)}' > list.astro
structure > structure.log
grep -q '^list.astro:4: warning: island-list: ' structure.log
rm list.astro

# Two lines in mise.toml turn everything on, and one command runs it.
printf '%s\n' '[tasks."lint:agents"]' 'run = "bash .agents/work-standard/lint/agents.sh"' >> mise.toml
mkdir list
printf '%s\n' '/** Show the staged rows. */' 'export const List = ({ rows }: { rows: string[] }) => <p>{rows.length && rows[0]}</p>;' > list/list.tsx
if PATH="$(dirname "$oxlint_bin"):$PATH" mise run lint:agents list > lint.log 2>&1; then
  echo "The shared task missed a mistake" >&2
  exit 1
fi
grep -q 'rendered-zero' lint.log
PATH="$(dirname "$oxlint_bin"):$PATH" mise run lint:agents --suggest list
grep -q 'rows.length > 0' list/list.tsx
rm -r list
mkdir -p .github/actions/setup
echo 'name: setup' > .github/actions/setup/action.yml
if structure > structure.log; then
  echo "The structure checker missed an action" >&2
  exit 1
fi
grep -q '^.github/actions/setup/action.yml:1: own-action: ' structure.log
