#!/usr/bin/env bash
# The template's own check (spec A10). Not the one a new project gets: that
# is recipes/base/scripts/check.sh. CI runs all of it on every PR and every
# push to main, the Stop hook runs the fast part when a session ends, and
# every session runs all of it before opening a pull request.
#
#   scripts/check.sh            everything, or the fast part when a Claude
#                               Code hook runs it (see below)
#   scripts/check.sh --full     everything, always
#   scripts/check.sh --fast     the fast part only
#   scripts/check.sh --install  install what the check needs: shellcheck,
#                               actionlint (a pinned release binary, no Go
#                               needed) and check-jsonschema
#
# CI is the org's shared check.yml, the same file a new project gets: its
# gate action runs `bash scripts/check.sh --install` and then
# `bash scripts/check.sh`, with no flag and no Go set up. So --install gets
# everything on its own, and with no flag in CI (CI is set, as GitHub sets
# it) everything runs.
#
# The fast part, offline once --install has run, a few seconds: shellcheck
# on every shell script, the shape of recipes/base/CLAUDE.md, the pointer
# line in it and in the root CLAUDE.md (check_pointer), the shared
# callers in both workflow folders, the root's copies of base files,
# actionlint on every workflow (root and recipes/base/, with shellcheck on
# their run: scripts), both .claude/settings.json files, every
# dependabot.yml against Dependabot's schema and the weekly bundles' shape
# (test/dependabot_test.sh), no stack recipe under recipes/ (spec A27), and
# the copy check other repos' CI runs, actions/working-docs/
# (test/working_docs_test.sh: compare.sh against made-up repos).
#
# The rest: the install test (test/install_test.sh: --install gets
# actionlint without Go and refuses a download whose checksum is wrong;
# it needs the network), the acceptance tests (test/acceptance/, see
# check_acceptance) and the scaffold test: test/scaffold_test.sh scaffolds
# the base in a temp directory and checks the tree, and that its own check
# fails until a first build writes the recipe body. Together they take
# longer than a stop should wait. So with no argument,
# when CLAUDE_PROJECT_DIR is set (Claude Code sets it for hook commands, not
# for a session's own commands) and CI isn't, only the fast part runs. That
# keeps the root .claude/settings.json byte-identical to base's.
set -euo pipefail

cd "$(dirname "$0")/.."

base=recipes/base

# The sections of a new project's brief (A2), in order, after the title and
# its opening paragraph. Changing these means changing the spec first.
sections=(
  "Commands"
  "Done means"
  "Where we are"
  "Conventions"
  "Gotchas"
  "Deploy"
  "Pull requests"
  "Don't touch"
)

# Files at the root that share a path with a base file but are the
# template's own, so they may differ. Every other shared path is a copy and
# must stay byte-identical.
own=(
  CLAUDE.md
  README.md
  .gitignore
  docs/SPEC.md
  docs/PLAN.md
  scripts/check.sh
  .github/dependabot.yml
)

# The org's shared callers: copies of poob-labs/org's templates/workflows/,
# byte for byte, which run its shared actions (the gate, auto-merge, the
# after-merge label). recipes/base/.github/workflows/ (what a new project
# gets) and the root's (what the template runs) each hold exactly these,
# and the root copies step holds each root file equal to base's. They
# change by copying the org's new version into both folders, never by hand.
callers=(after-merge.yml auto-merge.yml check.yml conflicts.yml)

# Pinned tools, kept outside the repo in the user's cache folder. Dependabot
# can't see these pins: a bump is by hand, and the PR body says why.
# actionlint is the release's own binary, checked against the SHA-256 below
# (from the release's actionlint_<version>_checksums.txt), so no Go is
# needed; on any other platform it's built with Go from Go's module proxy,
# which checks it against Go's checksum database. check-jsonschema comes
# from PyPI, into its own venv. Bumping actionlint changes the version and
# all four checksums.
actionlint_version=1.7.12
actionlint_sha256() {
  case $1 in
    linux_amd64) echo 8aca8db96f1b94770f1b0d72b6dddcb1ebb8123cb3712530b08cc387b349a3d8 ;;
    linux_arm64) echo 325e971b6ba9bfa504672e29be93c24981eeb1c07576d730e9f7c8805afff0c6 ;;
    darwin_amd64) echo 5b44c3bc2255115c9b69e30efc0fecdf498fdb63c5d58e17084fd5f16324c644 ;;
    darwin_arm64) echo aba9ced2dee8d27fecca3dc7feb1a7f9a52caefa1eb46f3271ea66b6e0e6953f ;;
  esac
}
check_jsonschema_version=0.39.0
tools=${XDG_CACHE_HOME:-$HOME/.cache}/project-template
actionlint=$tools/actionlint-$actionlint_version/actionlint
check_jsonschema_dir=$tools/check-jsonschema-$check_jsonschema_version
check_jsonschema=$check_jsonschema_dir/bin/check-jsonschema

# Every file under a directory (default: the whole repo): tracked and
# untracked, minus what .gitignore ignores.
list_files() {
  local dir=${1:-.}
  if git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
    git ls-files -co --exclude-standard -- "$dir"
  else
    find "$dir" -name .git -prune -o -type f -print | sed 's|^\./||'
  fi
}

need_shellcheck() {
  if ! command -v shellcheck >/dev/null 2>&1; then
    echo "shellcheck isn't installed: run scripts/check.sh --install"
    return 1
  fi
}

check_shellcheck() {
  local scripts=()
  need_shellcheck
  mapfile -t scripts < <(list_files | grep '\.sh$')
  shellcheck "${scripts[@]}"
  echo "${#scripts[@]} script(s) clean: ${scripts[*]}"
}

check_brief() {
  local brief=$base/CLAUDE.md lines found=() expected opening problems=0
  lines=$(wc -l <"$brief" | tr -d ' ')
  if [ "$lines" -ge 100 ]; then
    echo "$brief has $lines lines; it must stay under 100"
    problems=1
  fi
  if ! head -n 1 "$brief" | grep -q '^# '; then
    echo "$brief must start with its title, a '# ' line"
    problems=1
  fi
  # Text between the title and the first section: the opening paragraph.
  opening=$(awk 'NR > 1 && /^## / { exit } NR > 1 && NF { n++ } END { print n + 0 }' "$brief")
  if [ "$opening" -eq 0 ]; then
    echo "$brief has no opening paragraph between the title and the first section"
    problems=1
  fi
  # Every heading outside code fences, other than the title.
  mapfile -t found < <(awk '/^```/ { fence = !fence; next }
    !fence && NR > 1 && /^#+ / { print }' "$brief")
  expected=$(printf '## %s\n' "${sections[@]}")
  if [ "$(printf '%s\n' "${found[@]}")" != "$expected" ]; then
    echo "$brief must have exactly these sections, in this order:"
    echo "$expected"
    echo "It has:"
    printf '%s\n' "${found[@]}"
    problems=1
  fi
  [ "$problems" -eq 0 ] || return 1
  echo "$brief: $lines lines; title and opening paragraph, then the ${#sections[@]} sections"
}

# The pointer line (spec A23, A26): both briefs, the base one a new project
# gets and this repo's own, have it exactly once, on a line of its own, in
# the opening paragraph (between the title and the first section). Its text
# is actions/working-docs/pointer.txt, which the copy check reads too.
check_pointer() {
  local file=actions/working-docs/pointer.txt pointer brief own any opening problems=0
  if [ -L "$file" ] || [ ! -f "$file" ] || [ ! -s "$file" ]; then
    echo "$file isn't there or is empty: it holds the pointer line"
    return 1
  fi
  pointer=$(<"$file")
  for brief in "$base/CLAUDE.md" CLAUDE.md; do
    if [ ! -f "$brief" ]; then
      echo "$brief isn't there"
      problems=1
      continue
    fi
    # The text from the environment, not awk -v, so no backslash in it is
    # read as an escape. any counts every time the text appears, even twice
    # on one line.
    own=$(P=$pointer awk '$0 == ENVIRON["P"] { n++ } END { print n + 0 }' "$brief")
    any=$(P=$pointer awk '{ s = $0; while ((i = index(s, ENVIRON["P"])) > 0) { n++; s = substr(s, i + 1) } }
      END { print n + 0 }' "$brief")
    opening=$(P=$pointer awk 'NR > 1 && /^## / { exit } $0 == ENVIRON["P"] { n++ } END { print n + 0 }' "$brief")
    if [ "$own" -eq 0 ]; then
      echo "$brief lacks the pointer line, on a line of its own: $pointer"
      problems=1
    elif [ "$own" -gt 1 ] || [ "$any" -gt 1 ]; then
      echo "$brief has the pointer more than once; it must be there once"
      problems=1
    elif [ "$opening" -ne 1 ]; then
      echo "$brief has the pointer, but not in its opening paragraph (before the first section)"
      problems=1
    fi
  done
  [ "$problems" -eq 0 ] || return 1
  echo "$base/CLAUDE.md and CLAUDE.md have the pointer once, in their opening paragraph"
}

check_copies() {
  local file rel copies=() differ=0
  while IFS= read -r file; do
    rel=${file#"$base"/}
    [ -f "$rel" ] || continue
    if printf '%s\n' "${own[@]}" | grep -qxF "$rel"; then
      continue
    fi
    if cmp -s "$file" "$rel"; then
      copies+=("$rel")
    else
      echo "$rel differs from $file; change both in the same PR"
      diff -u "$file" "$rel" || true
      differ=1
    fi
  done < <(list_files "$base")
  [ "$differ" -eq 0 ] || return 1
  echo "${#copies[@]} root copies identical to $base/: ${copies[*]}"
}

# Plain names (spec A41): nothing a thread or Justin reads to do work names
# someone retired. History keeps its words (docs/progress/, and the spec
# and the plan, whose earlier sections are dated notes), and test/ holds
# the names only as what its tests look for. Two lines in the working
# documents name an old heading to say how to move off it.
# shellcheck disable=SC2016 # the backticks are Markdown code spans, meant literally
check_plain_names() {
  local names hits
  names='jar''vis|(^|[^a-z])(co''dy|d''oe)([^a-z]|$)|d''oe-managed|(^|[^a-z])direc''tor([^iy]|$)|ci fix''er'
  hits=$(list_files | grep -vE '^(docs/SPEC\.md|docs/PLAN\.md|docs/progress/|test/)' | tr '\n' '\0' |
    xargs -0 grep -nIEi -e "$names" -- 2>/dev/null |
    grep -vF -e '`## Jarvis: after merge` gets the new heading' -e '`## Jarvis API` section, the old' || true)
  if [ -n "$hits" ]; then
    echo "these lines name someone retired (spec A41); say who does it now:"
    printf '%s\n' "$hits"
    return 1
  fi
  echo "no retired name outside the spec, the plan, docs/progress/ and test/"
}

# Both workflow folders hold exactly the shared callers: nothing missing,
# and nothing else (the old pr-body.yml and ci-change.yml are the gate's
# now). The root copies step checks that each root file is base's.
check_callers() {
  local dir want got problems=0
  want=$(printf '%s\n' "${callers[@]}" | LC_ALL=C sort)
  for dir in "$base/.github/workflows" .github/workflows; do
    got=$(list_files "$dir" | sed "s|^$dir/||" | LC_ALL=C sort)
    if [ "$got" != "$want" ]; then
      echo "$dir/ must hold exactly the shared callers, nothing else (< wanted, > found):"
      diff <(printf '%s\n' "$want") <(printf '%s\n' "$got") || true
      problems=1
    fi
  done
  [ "$problems" -eq 0 ] || return 1
  echo "$base/.github/workflows/ and .github/workflows/ hold exactly the shared callers: ${callers[*]}"
}

# actionlint on every workflow, the root's and base's. Given the path
# to shellcheck, it also runs shellcheck on each run: script.
check_workflows() {
  local files=()
  need_shellcheck
  if [ ! -x "$actionlint" ]; then
    echo "actionlint $actionlint_version isn't installed: run scripts/check.sh --install"
    return 1
  fi
  mapfile -t files < <(list_files | grep -E '^(recipes/[^/]+/)?\.github/workflows/[^/]+\.ya?ml$')
  if [ "${#files[@]}" -eq 0 ]; then
    echo "no workflow files found"
    return 1
  fi
  "$actionlint" -no-color -shellcheck "$(command -v shellcheck)" "${files[@]}"
  echo "${#files[@]} workflow(s) clean, run: scripts included: ${files[*]}"
}

# Both .claude/settings.json files: valid JSON holding what spec A5 asks
# for, and every hook command plain POSIX sh, because that's what runs it.
check_settings() {
  local files=(.claude/settings.json "$base/.claude/settings.json") file cmd i n=0
  need_shellcheck
  python3 - "${files[@]}" <<'PY'
import json
import sys


def get(obj, *keys):
    """obj[k1][k2]..., or None when a key is missing or a level is the wrong type."""
    for key in keys:
        if not isinstance(obj, dict) or key not in obj:
            return None
        obj = obj[key]
    return obj


def commands(settings, event):
    found = []
    for group in get(settings, "hooks", event) or []:
        for hook in get(group, "hooks") or []:
            if get(hook, "type") == "command" and isinstance(get(hook, "command"), str):
                found.append(hook["command"])
    return found


problems = []
for path in sys.argv[1:]:
    try:
        with open(path, encoding="utf-8") as f:
            settings = json.load(f)
    except (OSError, ValueError) as e:
        problems.append(f"{path}: not valid JSON: {e}")
        continue
    if not isinstance(settings, dict):
        problems.append(f"{path}: not a JSON object")
        continue
    stop = commands(settings, "Stop")
    if not any("scripts/check.sh" in c and "exit 2" in c for c in stop):
        problems.append(f"{path}: no Stop hook that runs scripts/check.sh and exits 2 when it fails")
    start = commands(settings, "SessionStart")
    if not any(
        "scripts/check.sh" in c and "--install" in c and "CLAUDE_CODE_REMOTE" in c for c in start
    ):
        problems.append(
            f"{path}: no SessionStart hook that runs scripts/check.sh --install "
            "only when CLAUDE_CODE_REMOTE is set"
        )
    for key in ("commit", "pr"):
        if get(settings, "attribution", key) != "":
            problems.append(f'{path}: attribution.{key} must be "" (no Claude credit lines)')
    deny = get(settings, "permissions", "deny")
    if not isinstance(deny, list) or "Read(**/.env*)" not in deny:
        problems.append(f'{path}: permissions.deny must hold "Read(**/.env*)"')

for problem in problems:
    print(problem)
sys.exit(1 if problems else 0)
PY
  for file in "${files[@]}"; do
    i=0
    while IFS= read -r -d '' cmd; do
      i=$((i + 1))
      n=$((n + 1))
      if ! sh -n -c "$cmd"; then
        echo "$file: hook command $i isn't valid sh: $cmd"
        return 1
      fi
      if ! printf '%s\n' "$cmd" | shellcheck -s sh -; then
        echo "$file: hook command $i isn't plain POSIX sh (shellcheck above): $cmd"
        return 1
      fi
    done < <(python3 -c '
import json, sys
for groups in json.load(open(sys.argv[1], encoding="utf-8"))["hooks"].values():
    for group in groups:
        for hook in group["hooks"]:
            if hook.get("type") == "command":
                sys.stdout.write(hook["command"] + "\0")
' "$file")
  done
  echo "${files[*]}: valid JSON, with the Stop and SessionStart hooks,"
  echo "attribution off and .env reads denied; all $n hook commands are plain POSIX sh"
}

# Both dependabot.yml files against Dependabot's schema (it ships inside
# check-jsonschema, so no network): the root's and base's, which is what a
# new project gets.
check_dependabot() {
  local files=(.github/dependabot.yml "$base/.github/dependabot.yml") out
  if [ ! -x "$check_jsonschema" ]; then
    echo "check-jsonschema $check_jsonschema_version isn't installed: run scripts/check.sh --install"
    return 1
  fi
  if ! out=$("$check_jsonschema" --builtin-schema vendor.dependabot "${files[@]}" 2>&1); then
    echo "$out"
    return 1
  fi
  echo "${#files[@]} dependabot.yml files match Dependabot's schema: ${files[*]}"
}

# The weekly bundles: a new project's dependabot.yml (base's) against
# test/dependabot.schema.json, the template's
# own against test/dependabot-root.schema.json, and each rule broken by hand
# refused (issue #170).
check_dependabot_shape() {
  if [ ! -x "$check_jsonschema" ]; then
    echo "check-jsonschema $check_jsonschema_version isn't installed: run scripts/check.sh --install"
    return 1
  fi
  CHECK_JSONSCHEMA=$check_jsonschema test/dependabot_test.sh 2>&1 | awk '
    /^== / || /^-- / || /^dependabot test:/ { print; detail = 0; next }
    /^FAIL/ { print; detail = 1; next }
    /^      / && detail { print; next }
    { detail = 0 }'
}

# The base only (spec A27): recipes/ holds base/ and nothing else, so no
# stack recipe or starter comes back by accident.
check_base_only() {
  local got
  got=$(list_files recipes | cut -d / -f 2 | LC_ALL=C sort -u)
  if [ "$got" != base ]; then
    echo "recipes/ must hold only base/ (spec A27: a new project gets the base only); it holds:"
    printf '%s\n' "$got"
    return 1
  fi
  echo "recipes/ holds base/ alone: a new project gets the base only"
}

# Progress, one file per pull request (spec A36): the base ships
# docs/progress/ with its README alone and a docs/PROGRESS.md that only
# points at the folder; this repo's own entries are dated files there.
check_progress() {
  local got bad=0 f name
  got=$(list_files recipes/base/docs/progress | LC_ALL=C sort)
  if [ "$got" != recipes/base/docs/progress/README.md ]; then
    echo "recipes/base/docs/progress/ must hold README.md alone (a new project starts with no entry); it holds:"
    printf '%s\n' "${got:-nothing}"
    bad=1
  fi
  if ! grep -qF 'docs/progress/' recipes/base/docs/PROGRESS.md 2>/dev/null ||
    [ "$(grep -c . recipes/base/docs/PROGRESS.md)" -gt 2 ]; then
    echo "recipes/base/docs/PROGRESS.md must be its heading and one line pointing at docs/progress/"
    bad=1
  fi
  while IFS= read -r f; do
    name=${f##*/}
    case $name in
      README.md) ;;
      [0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]-?*.md) ;;
      *)
        echo "$f: a progress file is named <date>-<issue number>-<a few words>.md"
        bad=1
        ;;
    esac
  done < <(list_files docs/progress)
  [ "$bad" -eq 0 ] || return 1
  echo "progress is one file per pull request: $(list_files docs/progress | grep -vc 'README\.md$') file(s) in docs/progress/"
}

# The copy check's own test: actions/working-docs/compare.sh against
# made-up repos beside a made-up source, every way to pass or fail (A25).
check_working_docs() {
  test/working_docs_test.sh 2>&1 | awk '
    /^copy check test:/ { print; next }
    /^FAIL/ { print; detail = 1; next }
    /^      / && detail { print; next }
    { detail = 0 }'
}

# The install test: --install gets actionlint without Go, checked against
# its pinned checksum.
check_install() {
  test/install_test.sh
}

# The scaffold test, cut down to the section headers, the timings, any
# failure with its detail, and the totals. The full output is
# test/scaffold_test.sh's own.
check_scaffold() {
  ACTIONLINT=$actionlint test/scaffold_test.sh 2>&1 | awk '
    /^== / || /^-- / || /^scaffold test:/ { print; detail = 0; next }
    /^FAIL/ { print; detail = 1; next }
    /^      / && detail { print; next }
    { detail = 0 }'
}

# The plans' acceptance tests: test/acceptance/*.test.mjs, node:test. Each
# is written before its task is built and marked as an expected failure
# naming that task ({ todo: "task N" }) until the build takes its marker
# off, so they pass with their markers in. Some scaffold copies of the repo
# and run this check's fast part in copies, so they run with the scaffold
# test, not on every stop.
check_acceptance() {
  local files=()
  if ! command -v node >/dev/null 2>&1; then
    echo "node isn't installed; the acceptance tests need it"
    return 1
  fi
  mapfile -t files < <(list_files test/acceptance | grep '\.test\.mjs$')
  if [ "${#files[@]}" -eq 0 ]; then
    echo "no acceptance tests found in test/acceptance/"
    return 1
  fi
  # The spec reporter repeats every failure's detail at the end, expected
  # failures too: keep only the detail of tests with no todo marker, so a
  # real failure stands out. node's exit status is the step's (pipefail).
  node --test --test-reporter=spec "${files[@]}" 2>&1 | awk '
    /^✖ failing tests:/ { tail = 1; next }
    !tail { print; next }
    /^test at / { block = $0; keep = -1; next }
    keep == -1 {
      keep = ($0 !~ /# task [0-9]+$/)
      if (keep && !shown) { print ""; print "✖ failing tests, not marked as expected:"; shown = 1 }
      if (keep) { print block; print }
      next
    }
    keep { print }'
}

# One line of versions, so every CI log says what the runner had.
tool_versions() {
  local sc=none al=none cj=none nd=none py=none
  if command -v shellcheck >/dev/null 2>&1; then
    sc=$(shellcheck --version | sed -n 's/^version: //p')
  fi
  if [ -x "$actionlint" ]; then al=$actionlint_version; fi
  if [ -x "$check_jsonschema" ]; then cj=$check_jsonschema_version; fi
  if command -v node >/dev/null 2>&1; then nd=$(node --version); fi
  if command -v python3 >/dev/null 2>&1; then py=$(python3 --version 2>&1 | cut -d ' ' -f 2); fi
  echo "tools: bash ${BASH_VERSION%%(*}, shellcheck $sc, actionlint $al," \
    "check-jsonschema $cj, node $nd, python $py"
}

install_shellcheck() {
  local sudo=()
  if command -v shellcheck >/dev/null 2>&1; then
    echo "shellcheck is already installed"
  elif command -v apt-get >/dev/null 2>&1; then
    [ "$(id -u)" -eq 0 ] || sudo=(sudo)
    "${sudo[@]}" apt-get update -qq
    "${sudo[@]}" apt-get install -y -qq shellcheck
  elif command -v brew >/dev/null 2>&1; then
    brew install shellcheck
  else
    echo "install shellcheck by hand: https://github.com/koalaman/shellcheck#installing"
    return 1
  fi
}

# The SHA-256 of a file, with whichever tool this machine has.
sha256_of() {
  if command -v sha256sum >/dev/null 2>&1; then
    sha256sum "$1" | cut -d ' ' -f 1
  else
    shasum -a 256 "$1" | cut -d ' ' -f 1
  fi
}

# actionlint, the release's own binary where one is pinned above (Linux and
# macOS, Intel and ARM), else built with Go. The download goes in a temp
# folder next to the install and moves into place only once its checksum
# matches, so a bad or half-finished one is never taken for the real thing.
install_actionlint() {
  local dir os arch platform want archive url got
  dir=$(dirname "$actionlint")
  if [ -x "$actionlint" ]; then
    echo "actionlint $actionlint_version is already installed"
    return 0
  fi
  os=$(uname -s | tr '[:upper:]' '[:lower:]')
  arch=$(uname -m)
  case $arch in
    x86_64 | amd64) arch=amd64 ;;
    aarch64 | arm64) arch=arm64 ;;
  esac
  platform=${os}_$arch
  want=$(actionlint_sha256 "$platform")
  if [ -z "$want" ]; then
    echo "actionlint $actionlint_version has no pinned release binary for $platform; building it with Go"
    if ! command -v go >/dev/null 2>&1; then
      echo "Go isn't installed: get it from https://go.dev/dl/ (or brew install go),"
      echo "then run scripts/check.sh --install again"
      return 1
    fi
    mkdir -p "$dir"
    GOBIN=$dir go install "github.com/rhysd/actionlint/cmd/actionlint@v$actionlint_version"
    echo "actionlint $actionlint_version installed in $dir"
    return 0
  fi
  archive=actionlint_${actionlint_version}_$platform.tar.gz
  url=https://github.com/rhysd/actionlint/releases/download/v$actionlint_version/$archive
  mkdir -p "$tools"
  # Not local: the trap reads it after the function returns. The install
  # runs in a subshell, so the trap fires when it ends.
  download=$(mktemp -d "$tools/.actionlint.XXXXXX")
  trap 'rm -rf "$download"' EXIT
  curl -fsSL --retry 3 -o "$download/$archive" "$url"
  got=$(sha256_of "$download/$archive")
  if [ "$got" != "$want" ]; then
    echo "actionlint $actionlint_version: $archive's SHA-256 is $got,"
    echo "not the pinned $want. The checksum doesn't match, so it's not installed."
    return 1
  fi
  tar -xzf "$download/$archive" -C "$download" actionlint
  if ! "$download/actionlint" -version | head -n 1 | grep -qxF "$actionlint_version"; then
    echo "actionlint from $archive doesn't say it's version $actionlint_version; not installed"
    return 1
  fi
  mkdir -p "$dir"
  mv "$download/actionlint" "$actionlint"
  echo "actionlint $actionlint_version installed in $dir (the release binary for $platform, checksum matched)"
}

install_check_jsonschema() {
  # The last thing written, so a half-finished install is never taken for
  # a finished one.
  local stamp=$check_jsonschema_dir/.installed
  if [ -f "$stamp" ] && [ -x "$check_jsonschema" ]; then
    echo "check-jsonschema $check_jsonschema_version is already installed"
    return 0
  fi
  if ! python3 -c 'import sys; sys.exit(sys.version_info < (3, 11))' 2>/dev/null; then
    echo "check-jsonschema needs python3 3.11 or newer, with its venv module"
    return 1
  fi
  mkdir -p "$tools"
  python3 -m venv --clear "$check_jsonschema_dir"
  "$check_jsonschema_dir/bin/python" -m pip install --quiet --disable-pip-version-check \
    "check-jsonschema==$check_jsonschema_version"
  touch "$stamp"
  echo "check-jsonschema $check_jsonschema_version installed in $check_jsonschema_dir"
}

# Each install in its own subshell with `set -e`; all three are tried even
# when one fails.
install_deps() {
  local tool status failed=0
  for tool in shellcheck actionlint check_jsonschema; do
    set +e
    ( set -e; "install_$tool" )
    status=$?
    set -e
    [ "$status" -eq 0 ] || failed=1
  done
  return "$failed"
}

results=()
ran=0
failed=0

# step NAME FUNCTION: run FUNCTION in a subshell with `set -e`, record how
# it went, and carry on to the next step whatever happened.
step() {
  local name=$1 fn=$2 status t0=$SECONDS
  echo
  echo "== $name"
  ran=$((ran + 1))
  set +e
  ( set -e; "$fn" )
  status=$?
  set -e
  if [ "$status" -eq 0 ]; then
    results+=("ok      $name ($((SECONDS - t0))s)")
  else
    results+=("FAILED  $name ($((SECONDS - t0))s)")
    failed=$((failed + 1))
  fi
}

mode=full
case "${1:-}" in
  # A Claude Code hook gets the fast part; CI always gets everything.
  "") if [ -n "${CLAUDE_PROJECT_DIR:-}" ] && [ -z "${CI:-}" ]; then mode=fast; fi ;;
  --full) mode=full ;;
  --fast) mode=fast ;;
  --install)
    install_deps
    exit
    ;;
  *)
    echo "usage: scripts/check.sh [--full | --fast | --install]" >&2
    exit 2
    ;;
esac

start=$SECONDS
tool_versions
step shellcheck check_shellcheck
step "base brief" check_brief
step pointer check_pointer
step callers check_callers
step "root copies" check_copies
step workflows check_workflows
step settings check_settings
step dependabot check_dependabot
step "dependabot bundles" check_dependabot_shape
step "base only" check_base_only
step progress check_progress
step "plain names" check_plain_names
step "copy check" check_working_docs
if [ "$mode" = full ]; then
  step "install test" check_install
  step "scaffold test" check_scaffold
  step "acceptance tests" check_acceptance
else
  results+=("skipped install test, scaffold test and acceptance tests (fast part only; CI and scripts/check.sh --full run them)")
fi
elapsed=$((SECONDS - start))

echo
echo "-- summary (the template's own check, $mode)"
printf '%s\n' "${results[@]}"
if [ "$elapsed" -gt 120 ]; then
  echo "note: ${elapsed}s is over the two-minute target; speed up the slowest step"
fi
if [ "$failed" -gt 0 ]; then
  echo "check: FAILED ($failed of $ran steps) in ${elapsed}s"
  exit 1
fi
echo "check: passed in ${elapsed}s"
