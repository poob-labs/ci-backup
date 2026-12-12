#!/usr/bin/env bash
# The one gate (CLAUDE.md, Commands). CI runs it as `check`, the Stop hook
# runs it when a session ends, and every session runs it before opening a
# pull request. Target: under two minutes.
#
#   scripts/check.sh            run every check: placeholders, lint, test, smoke
#   scripts/check.sh --install  install the project's dependencies (the
#                               SessionStart hook and CI both use this)
#   scripts/check.sh --update-screenshots
#                               rewrite the screenshots that changed: the
#                               only way to change them (a project with
#                               pages whose body defines recipe_visual)
#   scripts/check.sh --mutation mutation testing, where the body defines
#                               recipe_mutation: not part of the gate, too
#                               slow and noisy for every pull request
#
# Two parts. The shared head is the same in every project: the placeholder
# scan, the step runner and the summary. The recipe body sits between the two
# marker lines below. A new project starts with it empty, so lint, test and
# smoke fail until its first build picks the stack and writes the body, as
# docs/GATE.md says. The body sets `recipe=<stack>` and defines these
# functions, each run from the repo root in its own subshell with `set -e`:
#
#   recipe_lint      required: linters, formatters in check mode
#   recipe_test      required: the test suite
#   recipe_smoke     required: boot the thing and check it answers
#   recipe_install   optional: install dependencies; skip quickly when
#                    nothing changed, because it runs at every session start
#   recipe_visual    optional, for a project with pages: compare each page
#                    with its screenshot, in a pinned container. Given the
#                    argument "update", rewrite the screenshots that changed
#                    instead (--update-screenshots).
#   recipe_image     optional, for a service: build the container
#                    image and boot it.
#   recipe_mutation  optional, never part of the gate: mutation testing for
#                    --mutation. It writes reports/mutation.md (the score
#                    and each surviving mutant) and fails only when it
#                    can't run, never for a low score.
#
# recipe_visual and recipe_image may exit 77, meaning they can't run here
# (they say why, Docker being the usual reason); the summary says skipped.
# Anywhere else, a step's exit status other than 0 fails it.
#
# A body that measures test coverage reads its floor with coverage_floor
# and reports with coverage_report, below.
#
# A required function that's missing fails its step.
set -euo pipefail

cd "$(dirname "$0")/.."

# >>> recipe body >>>
# The stack (docs/PLAN.md, Architecture): plain Node 22 ES modules in src/,
# no runtime package, Node's own test runner with line coverage, ESLint,
# and a smoke run that boots the real watcher against a stand-in GitHub
# (test/smoke.js). npm installs the development packages, from the lockfile.

# shellcheck disable=SC2034 # the shared head reads it
recipe=node

need_packages() {
  if [ ! -d node_modules ]; then
    echo "node_modules is missing: run scripts/check.sh --install"
    return 1
  fi
}

# npm ci, quick when package.json and the lockfile haven't changed since the
# last install, because this runs at every session start.
recipe_install() {
  local stamp=node_modules/.check-install sum
  sum=$(cksum package.json package-lock.json 2>/dev/null || true)
  if [ -f "$stamp" ] && [ "$(cat "$stamp")" = "$sum" ]; then
    echo "npm packages: up to date"
    return 0
  fi
  npm ci --no-audit --no-fund
  cksum package.json package-lock.json >"$stamp" 2>/dev/null || true
}

recipe_lint() {
  need_packages
  node_modules/.bin/eslint --max-warnings 0 .
  echo "eslint: clean"
  # Every JSON file this repo keeps must parse.
  git ls-files -z -- '*.json' | xargs -0 -r node -e '
    let bad = 0;
    for (const file of process.argv.slice(1)) {
      try { JSON.parse(require("fs").readFileSync(file, "utf8")); } catch (error) { console.log(`${file}: not valid JSON (${error.message})`); bad = 1; }
    }
    process.exit(bad);'
  echo "json: every file parses"
}

# Every *.test.js outside node_modules and the dot folders, with line
# coverage of the code they load (not of the tests or the stand-in).
recipe_test() {
  local tests=() file floor out status=0
  need_packages
  floor=$(coverage_floor)
  while IFS= read -r file; do
    tests+=("$file")
  done < <(find . \( -name node_modules -o -path './.*' \) -prune -o -type f \
    -name '*.test.js' -print | sort)
  if [ "${#tests[@]}" -eq 0 ]; then
    echo "no *.test.js files: every project has tests"
    return 1
  fi
  out=$(node --test --test-reporter=spec --experimental-test-coverage \
    --test-coverage-exclude='**/*.test.*' --test-coverage-exclude='test/**' \
    --test-coverage-lines="$floor" "${tests[@]}" 2>&1) || status=$?
  printf '%s\n' "$out"
  [ "$status" -eq 0 ] || return "$status"
  coverage_report "$(sed -nE 's/.*all files[[:space:]]*\|[[:space:]]*([0-9.]+).*/\1/p' <<<"$out" | tail -n 1)" "$floor"
}

# The real watcher, `node src/watch.js`, against the stand-in GitHub.
recipe_smoke() {
  need_packages
  node test/smoke.js
}
# <<< recipe body <<<

# The lowest line coverage the tests may have, in percent: the first line of
# coverage-floor.txt that isn't blank or a # comment. It only goes up:
# nothing but care holds that, so a pull request never lowers it to get
# green, and one that must says what and why in its body.
coverage_floor() {
  local floor
  if [ ! -f coverage-floor.txt ]; then
    echo "coverage-floor.txt is missing: it holds the lowest line coverage the tests may have" >&2
    return 1
  fi
  floor=$(awk '!/^[[:space:]]*(#|$)/ { gsub(/[[:space:]]/, ""); print; exit }' coverage-floor.txt)
  if ! [[ $floor =~ ^[0-9]+(\.[0-9]+)?$ ]] || ! awk -v f="$floor" 'BEGIN { exit !(f <= 100) }'; then
    echo "coverage-floor.txt must hold a percentage from 0 to 100, not '$floor'" >&2
    return 1
  fi
  echo "$floor"
}

# coverage_report ACTUAL FLOOR: where line coverage stands, and a nudge to
# raise the floor once coverage is a whole point or more above it.
coverage_report() {
  local actual=$1 floor=$2 whole
  if [ -z "$actual" ]; then
    echo "coverage: couldn't read the total from the output above (floor $floor%)"
    return 0
  fi
  whole=$(awk -v a="$actual" 'BEGIN { print int(a) }')
  if awk -v w="$whole" -v f="$floor" 'BEGIN { exit !(w > f) }'; then
    echo "coverage: $actual% of lines, above the floor of $floor%. Raise coverage-floor.txt"
    echo "to $whole in this pull request: the floor only goes up."
  else
    echo "coverage: $actual% of lines (the floor is $floor%)"
  fi
}

# Built from two strings so this file doesn't match its own scan.
marker='TODO''(newproject)'

# Files that may keep blanks until planning is done, because the scaffold
# can't fill them all: what the project is, its conventions, the spec and
# the plan are the planning session's to write.
planning_files='CLAUDE.md README.md docs/SPEC.md docs/PLAN.md'

# Planning is done once docs/progress/ has its first entry: a file whose
# name starts with a date ("2026-11-08-12-sign-in-page.md"). The folder's
# README.md doesn't count.
planning_done() {
  local f
  for f in docs/progress/[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]-*.md; do
    [ -f "$f" ] && return 0
  done
  return 1
}

# Every line holding the marker, as "path:line:text". Searches tracked and
# untracked files, and skips what .gitignore ignores.
find_blanks() {
  if git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
    git grep -nIF --untracked -e "$marker" -- .
  else
    grep -rnIF --exclude-dir=.git --exclude-dir=node_modules \
      --exclude-dir=.venv -e "$marker" . | sed 's|^\./||'
  fi
}

check_placeholders() {
  local hits rc=0 outside
  hits=$(find_blanks) || rc=$?
  if [ "$rc" -gt 1 ]; then
    echo "the scan itself failed (exit $rc)"
    return 1
  fi
  if [ -z "$hits" ]; then
    echo "no blanks left"
    return 0
  fi
  echo "$hits"
  if planning_done; then
    echo "$(wc -l <<<"$hits" | tr -d ' ') blank(s) left. Fill each one; once"
    echo "docs/progress/ has an entry, the marker may not appear anywhere,"
    echo "not even in prose."
    return 1
  fi
  outside=$(awk -v files="$planning_files" '
    BEGIN { n = split(files, f, " ") }
    { for (i = 1; i <= n; i++) if (index($0, f[i] ":") == 1) next; print }
  ' <<<"$hits")
  if [ -n "$outside" ]; then
    echo "blanks outside $planning_files can't wait for planning:"
    echo "$outside"
    return 1
  fi
  echo "planning: $(wc -l <<<"$hits" | tr -d ' ') blank(s) left in the planning files."
  echo "Allowed until docs/progress/ has its first dated file."
}

results=()
failed=0

# step NAME FUNCTION [may-skip]: run FUNCTION in a subshell with `set -e`,
# record how it went, and carry on to the next step whatever happened. With
# may-skip (the visual and image steps only), exit status 77 records the
# step as skipped rather than failed.
step() {
  local name=$1 fn=$2 may_skip=${3:-} status t0=$SECONDS
  echo
  echo "== $name"
  if ! declare -F "$fn" >/dev/null; then
    echo "the recipe body defines no $fn: the project's first build writes it (docs/GATE.md)"
    status=1
  else
    set +e
    ( set -e; "$fn" )
    status=$?
    set -e
  fi
  if [ "$status" -eq 0 ]; then
    results+=("ok      $name ($((SECONDS - t0))s)")
  elif [ "$status" -eq 77 ] && [ "$may_skip" = may-skip ]; then
    results+=("skipped $name ($((SECONDS - t0))s): it couldn't run here, and said why above")
  else
    results+=("FAILED  $name ($((SECONDS - t0))s)")
    failed=$((failed + 1))
  fi
}

case "${1:-}" in
  "") ;;
  --install)
    if declare -F recipe_install >/dev/null; then
      ( set -e; recipe_install )
    else
      echo "nothing to install (recipe: ${recipe:-none})"
    fi
    exit
    ;;
  --update-screenshots)
    if declare -F recipe_visual >/dev/null; then
      ( set -e; recipe_visual update )
    else
      echo "no screenshots to update (recipe: ${recipe:-none})"
    fi
    exit
    ;;
  --mutation)
    if declare -F recipe_mutation >/dev/null; then
      ( set -e; recipe_mutation )
    else
      echo "no mutation testing in this recipe (${recipe:-none})"
    fi
    exit
    ;;
  *)
    echo "usage: scripts/check.sh [--install | --update-screenshots | --mutation]" >&2
    exit 2
    ;;
esac

start=$SECONDS
step placeholders check_placeholders
step lint recipe_lint
step test recipe_test
step smoke recipe_smoke
if declare -F recipe_visual >/dev/null; then
  step visual recipe_visual may-skip
fi
if declare -F recipe_image >/dev/null; then
  step image recipe_image may-skip
fi
elapsed=$((SECONDS - start))

echo
echo "-- summary (recipe: ${recipe:-none})"
printf '%s\n' "${results[@]}"
if [ "$elapsed" -gt 120 ]; then
  echo "note: ${elapsed}s is over the two-minute target; speed up the slowest step"
fi
if [ "$failed" -gt 0 ]; then
  echo "check: FAILED ($failed of ${#results[@]} steps) in ${elapsed}s"
  exit 1
fi
echo "check: passed in ${elapsed}s"
