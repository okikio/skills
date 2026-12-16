#!/usr/bin/env bash
# Verify the portable artifact through Mise without fetching another branch.
set -euo pipefail

skill_path=plugins/okikio-guidance/skills/build-devtools
distribution="$(cd -- "$1" && pwd -P)"
fixture="$(mktemp -d)"
trap 'rm -rf -- "$fixture"' EXIT
producer="$fixture/producer"
consumer="$fixture/consumer"
mkdir -p "$producer/$skill_path" "$consumer" "$fixture/home"
cp -R "$distribution/$skill_path/." "$producer/$skill_path/"
export HOME="$fixture/home"
git -C "$producer" init -q
git -C "$producer" add "$skill_path"
git -C "$producer" -c user.name=Fixture -c user.email=fixture@example.test commit -qm 'Record portable skill'
revision="$(git -C "$producer" rev-parse HEAD)"

cd "$consumer"
export MISE_CONFIG_DIR="$fixture/config" MISE_STATE_DIR="$fixture/state"
export MISE_DATA_DIR="$fixture/data" MISE_CACHE_DIR="$fixture/cache"
export MISE_TRUSTED_CONFIG_PATHS="$consumer/mise.toml"
cat > mise.toml <<TOML
[settings]
experimental = true
lockfile = true

[skills.build-devtools]
source = "git::file://$producer"
path = "$skill_path"
ref = "$revision"
TOML

if mise install --locked > "$fixture/locked-refusal.log" 2>&1; then
  echo 'Locked skill install accepted a missing lockfile.' >&2
  exit 1
fi
[[ $(< "$fixture/locked-refusal.log") == *'is not in the lockfile'* ]]
mise install
[[ $(< mise.lock) == *"commit = \"$revision\""* ]]
[[ $(< mise.lock) =~ checksum[[:space:]]*=[[:space:]]*\"blake3:[[:xdigit:]]{64}\" ]]
cp mise.lock "$fixture/expected.lock"

# A second install must reconstruct the same bundle without the first install's cache.
export MISE_DATA_DIR="$fixture/replay-data" MISE_CACHE_DIR="$fixture/replay-cache"
mise install --locked
cmp mise.lock "$fixture/expected.lock"
mise skills sync --dir .agents/skills
test -L .agents/skills/build-devtools
diff -r "$producer/$skill_path" .agents/skills/build-devtools

mkdir -p managed/skills/build-devtools
printf 'Existing managed skill\n' > managed/skills/build-devtools/SKILL.md
mise skills sync --dir managed/skills
test ! -L managed/skills/build-devtools
[[ $(< managed/skills/build-devtools/SKILL.md) == 'Existing managed skill' ]]
