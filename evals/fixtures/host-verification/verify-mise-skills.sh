#!/usr/bin/env bash
# Verify the whole portable catalog through Mise using an isolated Git source.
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
  diff -r "$skill_dir" ".agents/skills/$name"
  diff -r "$skill_dir" ".claude/skills/$name"
done
installed=(.agents/skills/*)
test "${#installed[@]}" -eq "${#expected[@]}"

mkdir -p managed/skills/build-devtools
printf 'Existing managed skill\n' > managed/skills/build-devtools/SKILL.md
mise skills sync --dir managed/skills
test ! -L managed/skills/build-devtools
[[ $(< managed/skills/build-devtools/SKILL.md) == 'Existing managed skill' ]]
