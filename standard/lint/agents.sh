#!/usr/bin/env bash
# Run the engineering style for agents: every rule, with one command. The rules come with
# the skills, so nobody installs them. A project adds this to its mise.toml:
#
#   [tasks."lint:agents"]
#   description = "The engineering style, for agents"
#   run = "bash .agents/work-standard/lint/agents.sh"
#
# mise run lint:agents                  every file, and manifests, tasks and workflows
# mise run lint:agents src/page.tsx     only these files and folders
#   --fix       repair what keeps the behavior of the program
#   --suggest   apply suggestions too, in the files that you name. They change the behavior
#   --errors    show mistakes only, and leave out the warnings
set -uo pipefail
rules=$(dirname "$0")
fix='' suggest='' errors='' paths=()
for word in "$@"; do
  case $word in
    --fix) fix=yes ;;
    --suggest) suggest=yes ;;
    --errors) errors=yes ;;
    -*)
      echo "Unknown option $word. Use --fix, --suggest or --errors." >&2
      exit 2
      ;;
    *) paths+=("$word") ;;
  esac
done
if [[ $suggest && ${#paths[@]} == 0 ]]; then
  echo "Name the files for --suggest. It changes what they do, so somebody must read the diff." >&2
  exit 2
fi

# The rules were tested with this version. A project with its own Oxlint uses that one.
lint=(oxlint)
command -v oxlint > /dev/null || lint=(mise exec npm:oxlint@1.99.0 -- oxlint)
# Every rule, or the choice of this project.
config=$rules/all.json
[[ -e oxlint.agents.jsonc ]] && config=oxlint.agents.jsonc
# Oxlint does not take over what a preset ignores, so say it here.
options=(--config "$config" --ignore-pattern '.agents/**' --ignore-pattern '.claude/**')
# Some public rules need the types, and those need one more program.
if command -v tsgolint tsrs-lint > /dev/null; then options+=(--type-aware); fi
[[ $fix ]] && options+=(--fix)
# The suggestion of `no-unused-vars` deletes code, also the import that you wrote a minute ago.
[[ $suggest ]] && options+=(--fix --fix-suggestions --allow no-unused-vars)
[[ $errors ]] && options+=(--quiet)

failed=0
if [[ ${#paths[@]} == 0 ]]; then
  # `--node-modules-dir=none` takes the parsers from the cache of Deno, so the project
  # needs no package for them. `--allow-ffi` is for the compiler of Astro.
  deno run --quiet --no-lock --node-modules-dir=none --allow-env --allow-read --allow-ffi \
    --allow-write=. "$rules/structure/cli.ts" ${fix:+--fix} || failed=1
  paths=(.)
fi
"${lint[@]}" "${options[@]}" "${paths[@]}" || failed=1
exit "$failed"
