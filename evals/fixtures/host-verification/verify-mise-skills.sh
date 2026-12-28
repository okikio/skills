#!/usr/bin/env bash
# Exercise both native installers and both lint engines in isolated projects.
set -euo pipefail

plugin_path=plugins/okikio-guidance
skills_path="$plugin_path/skills"
distribution="$(cd -- "$1" && pwd -P)"
fixture="$(mktemp -d)"
trap 'rm -rf -- "$fixture"' EXIT
producer="$fixture/producer"
consumer="$fixture/consumer"
mkdir -p "$producer/$plugin_path" "$consumer" "$fixture/home"
cp -R "$distribution/$skills_path" "$producer/$plugin_path/"
tools="$(cd -- "$(dirname "$0")/node_modules/.bin" && pwd -P)"
# Resolve runtimes before isolating the package manager's home.
deno_bin="$(mise which deno)"
node_bin="$(mise which node)"
PATH="$(dirname "$node_bin"):$PATH"
export PATH

# Verify the same relative config in copied and symlinked catalogs.
verify_consumer() (
  cd "$1"
  for skill in "$producer/$skills_path"/*/; do
    name="$(basename "$skill")"
    diff -r "$skill" ".agents/skills/$name"
    diff -r "$skill" ".claude/skills/$name"
    grep -q '## Work with the collection' ".agents/skills/$name/SKILL.md"
    test -s ".agents/skills/$name/references/shared/START.md"
    test -s ".agents/skills/$name/references/shared/guides/software-quality.md"
  done
  test ! -e .agents/mise.toml
  test ! -e .github/workflows/guidance.yml
  test ! -e .agents/skills/build-devtools/assets/lint
)

# Load lint from a packed dependency in a project without agent files. Both engines
# must agree with every case of the lint test, before and after a repair.
(
  source=$PWD
  archive=$(npm pack "$distribution/lint" --ignore-scripts --pack-destination "$fixture")
  mkdir "$fixture/lint"
  cd "$fixture/lint"
  echo '{"private":true,"type":"module"}' > package.json
  npm install --prefer-offline --ignore-scripts --no-audit --no-fund "../$archive"
  echo '{"lint":{"plugins":["./node_modules/@okikio/engineering-lint/plugin.js"]}}' > deno.json
  echo '{"extends":["./node_modules/@okikio/engineering-lint/oxlint.json"]}' > .oxlintrc.json
  cases() {
    "$deno_bin" run --quiet --config "$source/deno.json" --allow-read --allow-write \
      "$source/tests/lint_project.ts" "$@"
  }
  for engine in deno oxlint; do
    if [[ "$engine" == deno ]]; then
      command=("$deno_bin" lint --json)
    else
      command=("$tools/oxlint" --format json)
    fi
    rm -rf cases
    cases "$PWD/cases"
    # Each run ends with an error, because the cases are wrong on purpose.
    "${command[@]}" cases > found.json || true
    cases "$PWD/cases" found < found.json
    "${command[@]}" --fix cases > /dev/null || true
    "${command[@]}" cases > repaired.json || true
    cases "$PWD/cases" repaired < repaired.json
  done
  # The structure checker comes with the same package.
  "$node_bin" node_modules/.bin/okikio-structure .
  mkdir -p .github/actions/setup
  echo 'name: setup' > .github/actions/setup/action.yml
  if "$node_bin" node_modules/.bin/okikio-structure . > structure.log; then
    echo "The structure checker missed an action" >&2
    exit 1
  fi
  grep -q '^.github/actions/setup/action.yml:1: own-action: ' structure.log
)

mkdir "$fixture/copied"
(
  cd "$fixture/copied"
  "$tools/skills" add "$distribution" --skill '*' --agent codex --agent claude-code --copy --yes
)
verify_consumer "$fixture/copied"
export HOME="$fixture/home"
git -C "$producer" init -q
git -C "$producer" add "$skills_path"
git -C "$producer" -c user.name=Fixture -c user.email=fixture@example.test commit -qm 'Record portable skill catalog'
revision="$(git -C "$producer" rev-parse HEAD)"

cd "$consumer"
export MISE_CONFIG_DIR="$fixture/config" MISE_STATE_DIR="$fixture/state"
export MISE_DATA_DIR="$fixture/data" MISE_CACHE_DIR="$fixture/cache"
export MISE_TRUSTED_CONFIG_PATHS="$consumer/mise.toml"
cat > mise.toml <<TOML
[settings]
experimental = true
lockfile = true

[skills.okikio]
source = "git::file://$producer"
path = "$skills_path/*"
ref = "$revision"
TOML

if mise install --locked > "$fixture/locked-refusal.log" 2>&1; then
  echo 'Locked skill install accepted a missing lockfile.' >&2
  exit 1
fi
[[ $(< "$fixture/locked-refusal.log") == *'is not in the lockfile'* ]]
mise install
[[ $(< mise.lock) == *"commit = \"$revision\""* ]]
# Each member must have a content checksum as well as the locked group.
expected=("$producer/$skills_path"/*/SKILL.md)
test "${#expected[@]}" -gt 1
test "$(grep -cE '^checksum = "blake3:[[:xdigit:]]{64}"$' mise.lock)" -eq "${#expected[@]}"
mise lock --check
cp mise.lock "$fixture/expected.lock"

# A second install must reconstruct the same bundle without the first install's cache.
export MISE_DATA_DIR="$fixture/replay-data" MISE_CACHE_DIR="$fixture/replay-cache"
mise install --locked
cmp mise.lock "$fixture/expected.lock"
# On a fresh consumer, Mise's defaults expose the same skills to both hosts.
mise skills sync
for entrypoint in "${expected[@]}"; do
  skill_dir="$(dirname "$entrypoint")"
  name="$(basename "$skill_dir")"
  test -L ".agents/skills/$name"
done
verify_consumer "$consumer"
installed=(.agents/skills/*)
test "${#installed[@]}" -eq "${#expected[@]}"

mkdir -p managed/skills/build-devtools
printf 'Existing managed skill\n' > managed/skills/build-devtools/SKILL.md
mise skills sync --dir managed/skills
test ! -L managed/skills/build-devtools
[[ $(< managed/skills/build-devtools/SKILL.md) == 'Existing managed skill' ]]
