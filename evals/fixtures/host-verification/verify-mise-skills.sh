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

# Load lint from a packed dependency in a project without agent files.
(
  archive=$(npm pack ./standard/lint --ignore-scripts --pack-destination "$fixture")
  mkdir "$fixture/lint"
  cd "$fixture/lint"
  npm install --offline --ignore-scripts --no-audit --no-fund "../$archive"
  echo '{"lint":{"plugins":["./node_modules/@okikio/engineering-lint/plugin.js"]}}' > deno.json
  echo '{"extends":["./node_modules/@okikio/engineering-lint/oxlint.json"]}' > .oxlintrc.json
  cat > good.ts <<'TS'
/** Return the supplied value. */
export function identity(value: string) { return value; }
export { identity as alias };
/** A plain string is not an import. */
const example = "./.agents/skills/example.ts";
export { example };
TS
  cat > bad.ts <<'TS'
export function missing() {}
export * from "./.agents/skills/example.ts";
TS
  awk 'BEGIN {for (i=1; i<=501; i++) print "// line"}' > long.ts
  for engine in deno oxlint; do
    if [[ "$engine" == deno ]]; then
      command=("$deno_bin" lint)
    else
      command=("$tools/oxlint")
    fi
    "${command[@]}" good.ts
    for example in 'function localPublic() {} export { localPublic as api };' \
      '/** @returns a value */ export function tagsOnly() {}' \
      'const { item } = { item: 1 }; export { item };' \
      'const local = 1; export default local;'; do
      printf '%s\n' "$example" > undocumented.ts
      if "${command[@]}" undocumented.ts > "$engine.log" 2>&1; then
        echo "$engine missed $example" >&2
        exit 1
      fi
      grep -Eq 'okikio[/(]export-docs' "$engine.log" || { cat "$engine.log"; exit 1; }
    done
    printf '%s\n' '/** Explain the file rather than the export. */' '' 'export function detached() {}' > detached.ts
    if "${command[@]}" detached.ts > "$engine.log" 2>&1; then
      echo "$engine treated a detached comment as export documentation" >&2
      exit 1
    fi
    grep -Eq 'okikio[/(]export-docs' "$engine.log"
    if "${command[@]}" bad.ts long.ts > "$engine.log" 2>&1; then
      echo "$engine missed invalid input" >&2
      exit 1
    fi
    for rule in export-docs no-skill-import file-size; do
      grep -Eq "okikio[/(]$rule" "$engine.log" || { cat "$engine.log"; exit 1; }
    done
    printf '%s\n' 'import { bench, run } from "mitata";' 'bench("parse", () => JSON.parse("[]"));' \
      'await run({ throw: true });' > rows.bench.ts
    # The same lines are correct in a test.
    printf '%s\n' 'import { ok } from "node:assert";' 'ok(true);' > rows.test.ts
    "${command[@]}" rows.bench.ts rows.test.ts
    for example in 'import { ok } from "node:assert/strict"; ok(true);' \
      'import { expect } from "@std/expect"; expect(1);' \
      'import { expect } from "vitest"; expect(1);' \
      'if (!process.argv.includes("--check")) console.log(1);'; do
      printf '%s\n' "$example" > checked.bench.ts
      if "${command[@]}" checked.bench.ts > "$engine.log" 2>&1; then
        echo "$engine missed a check in a benchmark: $example" >&2
        exit 1
      fi
      grep -Eq 'okikio[/(]benchmark-only' "$engine.log" || { cat "$engine.log"; exit 1; }
    done
    rm rows.test.ts checked.bench.ts
  done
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
