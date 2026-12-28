#!/usr/bin/env bash
# Install the authored collection from one branch and replay the locked revision.
set -euo pipefail
fixture=$(mktemp -d)
trap 'rm -rf -- "$fixture"' EXIT
producer="$fixture/upstream"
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
  mkdir -p .claude tools
  ln -s work-standard/skills .agents/skills
  ln -s ../.agents/skills .claude/skills
  ln -s ../.agents/work-standard/lint tools/lints
  test -f .agents/work-standard/handbook/playbook.md
  test -f .agents/work-standard/references/comments.md
  test -f .agents/skills/build-apis/../../guides/software-quality.md
  test .agents/skills/build-apis/SKILL.md -ef .claude/skills/build-apis/SKILL.md
  test tools/lints/plugin.ts -ef .agents/work-standard/lint/plugin.ts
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
printf '%s\n' '{"lint":{"plugins":["./tools/lints/plugin.ts"]}}' > deno.json
printf '%s\n' '{"extends":["./tools/lints/oxlint.json"]}' > .oxlintrc.json
printf '%s\n' '/** Describe this file. */' '' 'export function count() { return 1; }' > probe.ts
for engine in deno oxlint; do
  if [[ "$engine" == deno ]]; then
    command=("$deno_bin" lint)
  else
    command=("$oxlint_bin")
  fi
  if "${command[@]}" probe.ts > lint.log 2>&1; then
    echo "Expected the synced lint plugin to reject an undocumented export" >&2
    exit 1
  fi
  grep -q 'Describe this export' lint.log
done
printf '%s\n' '/** Return the number of staged rows in the fixture. */' 'export function count() { return 1; }' > probe.ts
"$deno_bin" lint probe.ts
"$oxlint_bin" probe.ts
