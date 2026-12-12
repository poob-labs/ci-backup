#!/usr/bin/env bash
# The scaffold's test (spec A9, A24, A27), plain bash, no bats. A new
# project gets recipes/base/ and nothing else. It copies this repo as it is
# now (uncommitted edits included) into a temp directory as a fresh
# one-commit git repo, switches to a branch (the scaffold refuses main),
# runs scripts/scaffold.sh --name there, and checks the new tree:
#
# - it holds exactly recipes/base/ and .scaffolded, so nothing of the
#   template's own is left: no recipes/, no scaffold, no tests
# - its .github/workflows/ is exactly the org's four shared callers, which
#   actionlint passes (given ACTIONLINT, which the root scripts/check.sh
#   passes), and nothing in it tells the project to set a secret of its
#   own: no AUTOMERGE_TOKEN anywhere, and the only secret its workflows read
#   is the org's MERGE_BOT_PRIVATE_KEY
# - every file is base's byte for byte, but CLAUDE.md and README.md, which
#   differ only in their name heading; every other blank is in one of the
#   four planning files; the brief is under 100 lines
# - it has docs/GATE.md, and the brief points at it
# - AGENTS.md is at its root, short, with the review guidelines Claude reads
# - the pull request template, the brief and the README's "Pull requests"
#   say what the after-merge section is now
# - it has exactly the six working documents of spec A22, byte for byte
#   recipes/base/'s, its brief has the pointer line once, and
#   actions/working-docs/compare.sh passes on it
# - it's staged for its commit, check.sh as 100755; a second run says it's
#   done and exits 0, before and after that commit, and another name is
#   refused
# - its own scripts/check.sh fails, as it should until the first build
#   writes the recipe body: the placeholder step passes, and lint, test and
#   smoke each fail saying the body defines no function for them and
#   pointing at docs/GATE.md
#
# Then, once, the working documents as a set (spec A22), the source and
# the root copies: exactly the six, no blank or {{, .claude/ named only as
# CI files (spec A31), no line sending a thread to another session, and
# no retired name (spec A39).
#
# Then, once, the first pull request the way a new project gets it now
# (README.md, "Starting a new project"), against a local stand-in for the
# new repo: a bare repo whose main holds the template, copied in as org's
# New app button copies it, and refuses every push to main, as the org's
# ruleset does. The scaffold runs on a branch; a push to main is refused;
# the branch pushes; main is untouched; squashed onto main it's exactly the
# new project; and a run on main after that merge says it's done.
#
# Then, once: the refusals (on main, a dirty tree, a tree without git) and
# bad arguments, the old --stack, --service and --deploy among them.
#
#   test/scaffold_test.sh
set -euo pipefail

repo=$(cd "$(dirname "$0")/.." && pwd)

# Built from two strings so this file doesn't read as holding a blank.
marker='TODO''(newproject)'
marker_re='TODO''\(newproject\)'
planning_files='CLAUDE.md README.md docs/SPEC.md docs/PLAN.md'
nl=$'\n'
# The org's shared callers, all a new project's .github/workflows/ holds
# and nothing else; the
# same list as scripts/check.sh's.
callers=(after-merge.yml auto-merge.yml check.yml conflicts.yml)

tmp=$(mktemp -d "${TMPDIR:-/tmp}/scaffold-test.XXXXXX")
trap 'rm -rf "$tmp"' EXIT

passed=0
failed=0
out=''
status=0

ok() {
  passed=$((passed + 1))
  echo "ok    $*"
}

not_ok() {
  failed=$((failed + 1))
  echo "FAIL  $*"
}

indent() { sed 's/^/      /'; }

# expect WHAT COMMAND...: passes when COMMAND succeeds.
expect() {
  local what=$1
  shift
  if "$@"; then ok "$what"; else not_ok "$what"; fi
}

# run_in DIR COMMAND...: run COMMAND in DIR; sets $out and $status.
run_in() {
  local dir=$1
  shift
  status=0
  out=$(cd "$dir" && "$@" 2>&1) || status=$?
}

# expect_result WHAT CODE TEXT: the last run_in exited CODE and said TEXT.
expect_result() {
  local what=$1 code=$2 text=$3
  if [ "$status" -eq "$code" ] && grep -qF -e "$text" <<<"$out"; then
    ok "$what"
  else
    not_ok "$what: wanted exit $code and \"$text\", got exit $status:"
    printf '%s\n' "$out" | tail -n 15 | indent
  fi
}

# Every file's checksum and git's view of the tree, to show nothing moved.
snapshot() {
  (
    cd "$1"
    find . -path ./.git -prune -o -type f -exec cksum {} + | LC_ALL=C sort
    git status --porcelain --ignored --untracked-files=all 2>/dev/null || true
  )
}

# The repo's files as they are now: tracked and untracked, minus what
# .gitignore ignores and any installed packages.
repo_files() {
  local file
  if git -C "$repo" rev-parse --is-inside-work-tree >/dev/null 2>&1; then
    git -C "$repo" ls-files -co --exclude-standard
  else
    (cd "$repo" && find . -name .git -prune -o -type f -print | sed 's|^\./||')
  fi | grep -vE '(^|/)(node_modules|\.venv)/' | while IFS= read -r file; do
    if [ -f "$repo/$file" ]; then printf '%s\n' "$file"; fi
  done
}

commit() {
  git -C "$1" -c user.name="scaffold test" -c user.email=scaffold-test@localhost \
    -c commit.gpgsign=false commit -q -m "$2"
}

# copy_repo DEST [nogit]: the repo copied to DEST as a fresh git repo with
# one commit, or with no git at all.
copy_repo() {
  local dest=$1
  mkdir -p "$dest"
  repo_files | (cd "$repo" && tar -cf - -T -) | (cd "$dest" && tar -xf -)
  if [ "${2:-}" != nogit ]; then
    git -C "$dest" -c init.defaultBranch=main init -q
    git -C "$dest" add -A
    commit "$dest" "the template, copied for a test"
  fi
}

# has_lines FILE TEXT: every line of TEXT is a whole line of FILE.
has_lines() {
  local file=$1 text=$2 line
  while IFS= read -r line; do
    grep -qxF -e "$line" "$file" || return 1
  done <<<"$text"
}

# lacks_line FILE LINE: LINE isn't a whole line of FILE.
lacks_line() {
  ! grep -qxF -e "$2" "$1"
}
# flat FILE: the file on one line, every run of spaces and line ends one
# space, so a phrase matches however the prose wraps.
flat() {
  tr -s '[:space:]' ' ' <"$1"
}

# section FILE HEADING: the lines under "## HEADING", down to the next
# "## " heading.
section() {
  HEADING="## $2" awk '$0 == ENVIRON["HEADING"] { on = 1; next } on && /^## / { exit } on' "$1"
}

# expect_says WHAT TEXT PHRASE...: passes when TEXT holds every PHRASE; a
# failure lists the ones it lacks.
expect_says() {
  local what=$1 text=$2 phrase lacks=()
  shift 2
  for phrase in "$@"; do
    grep -qF -e "$phrase" <<<"$text" || lacks+=("$phrase")
  done
  if [ "${#lacks[@]}" -eq 0 ]; then
    ok "$what"
  else
    not_ok "$what; it lacks:"
    printf '%s\n' "${lacks[@]}" | indent
  fi
}

# The six working documents (spec A22): docs/WORKING.md and these five
# under docs/working/, which holds nothing else. Their source is
# recipes/base/; the pointer line is actions/working-docs/pointer.txt.
working_docs=(docs/WORKING.md docs/working/plan.md docs/working/tests.md
  docs/working/build.md docs/working/red-check.md docs/working/review-findings.md)
job_docs=(build.md plan.md red-check.md review-findings.md tests.md)

# has_six DIR: DIR holds the six documents as plain files (no symlink in
# place of one, of docs/working/ or of docs/), and docs/working/ holds
# nothing else. Says what's wrong when it doesn't.
has_six() {
  local dir=$1 rel got want
  for rel in docs docs/working; do
    if [ -L "$dir/$rel" ] || [ ! -d "$dir/$rel" ]; then
      echo "$rel isn't a plain folder"
      return 1
    fi
  done
  for rel in "${working_docs[@]}"; do
    if [ -L "$dir/$rel" ] || [ ! -f "$dir/$rel" ]; then
      echo "$rel isn't a plain file"
      return 1
    fi
  done
  got=$(cd "$dir/docs/working" && find . -mindepth 1 | sed 's|^\./||' | LC_ALL=C sort)
  want=$(printf '%s\n' "${job_docs[@]}")
  if [ "$got" != "$want" ]; then
    echo "docs/working/ holds: ${got//$nl/ }"
    return 1
  fi
}

# pointer_count FILE: how many lines of FILE are the pointer line, then how
# many times its text appears at all (twice on one line counts twice).
pointer_count() {
  local pointer
  pointer=$(<"$repo/actions/working-docs/pointer.txt")
  P=$pointer awk '$0 == ENVIRON["P"] { own++ }
    { s = $0; while ((i = index(s, ENVIRON["P"])) > 0) { any++; s = substr(s, i + 1) } }
    END { print own + 0, any + 0 }' "$1"
}

# test_working_docs DIR SRC: the new project in DIR has exactly the six
# documents, byte for byte SRC/base's (so the scaffold filled nothing in
# them), the pointer in its brief once, and the copy check passes on it.
test_working_docs() {
  local dir=$1 src=$2 rel why differ='' count
  if why=$(has_six "$dir"); then
    ok "exactly the six working documents, as plain files, and nothing else in docs/working/"
  else
    not_ok "the working documents aren't the six: $why"
  fi
  for rel in "${working_docs[@]}"; do
    cmp -s "$src/base/$rel" "$dir/$rel" || differ="$differ $rel"
  done
  expect "... each byte-identical to recipes/base/'s, nothing filled in${differ:+; these differ:$differ}" \
    test -z "$differ"
  count=$(pointer_count "$dir/CLAUDE.md")
  expect "its CLAUDE.md has the pointer once, on a line of its own (lines, times: $count)" \
    test "$count" = "1 1"
  if out=$("$repo/actions/working-docs/compare.sh" "$dir" 2>&1); then
    ok "the copy check passes on it: $out"
  else
    not_ok "the copy check fails on it:"
    printf '%s\n' "$out" | indent
  fi
}

# chunks FILE: each paragraph, list item and table row of FILE on one line,
# whitespace collapsed: the pieces a sentence can't cross.
chunks() {
  awk 'function flush() { if (cur != "") { gsub(/[ \t]+/, " ", cur); sub(/^ /, "", cur); print cur }; cur = "" }
    /^[ \t]*$/ { flush(); next }
    /^[ \t]*\|/ { flush(); cur = $0; flush(); next }
    /^[ \t]*([-*]|[0-9]+\.)[ \t]/ { flush() }
    { cur = cur " " $0 }
    END { flush() }' "$1"
}

# test_document_set: the set's checks of spec A22, once, on the source and
# the root copies: exactly the six; no scaffold blank, no {{ and nothing the
# scaffold fills; .claude/ named only as CI files (spec A31);
# no line that sends a thread to another session; and no retired name but
# in the two lines that say how to move off an old heading (spec A39, A41).
test_document_set() {
  local root why rel hits='' line
  # Without \b, which not every grep has: a word inside a longer one still
  # counts, so this errs on the side of a failure.
  local banned='jarvis-request|SendMessage|send_message|send_later|create_session|subscribe_pr_activity|ScheduleWakeup|CronCreate|ask(s|ing)?[[:space:]]+(the[[:space:]]+)?(Engineering[[:space:]]+)?Director|request[[:space:]]+to[[:space:]]+the[[:space:]]+(Engineering[[:space:]]+)?Director'
  echo
  echo "== the working documents as a set (spec A22)"
  for root in recipes/base .; do
    if why=$(has_six "$repo/$root"); then
      ok "$root/: exactly the six documents, and nothing else in docs/working/"
    else
      not_ok "$root/: the working documents aren't the six: $why"
    fi
  done
  hits=''
  for rel in "${working_docs[@]}"; do
    cmp -s "$repo/recipes/base/$rel" "$repo/$rel" || hits="$hits $rel"
  done
  expect "each root copy is byte-identical to recipes/base/'s${hits:+; these differ:$hits}" test -z "$hits"
  hits=$(cd "$repo/recipes/base" && { grep -nF -e "$marker" -e '{{' "${working_docs[@]}" || true
    grep -nwF new-project "${working_docs[@]}" || true; })
  expect "no scaffold blank, no {{ and no placeholder package name in them${hits:+:$nl$hits}" test -z "$hits"
  hits=''
  for rel in "${working_docs[@]}"; do
    while IFS= read -r line; do
      hits="$hits$nl$rel: $line"
    done < <(chunks "$repo/recipes/base/$rel" | grep -F .claude | grep -vE '(^|[^A-Za-z])CI([^A-Za-z]|$)' || true)
  done
  expect ".claude/ is named only as CI files a pull request says what and why about${hits}" test -z "$hits"
  hits=$(cd "$repo/recipes/base" && { grep -nEi -e "$banned" "${working_docs[@]}" || true; })
  expect "no line sends a thread to another session${hits:+:$nl$hits}" test -z "$hits"
  hits=$(cd "$repo/recipes/base" && retired_names "${working_docs[@]}")
  expect "no retired name in them, but for the two old headings${hits:+:$nl$hits}" test -z "$hits"
}

# retired_names FILE...: the lines that name someone retired (spec A41),
# but for the two that tell a thread how to move off an old heading.
# shellcheck disable=SC2016 # the backticks are Markdown code spans, meant literally
retired_names() {
  grep -nEi -e 'jarvis|(^|[^a-z])(cody|doe)([^a-z]|$)|doe-managed|(^|[^a-z])director([^iy]|$)|ci fixer' "$@" |
    grep -vF -e '`## Jarvis: after merge` gets the new heading' -e '`## Jarvis API` section, the old' || true
}

# test_agents DIR: AGENTS.md at the root, short (Claude reads it on every
# review), with the review guidelines issue #47 asks for.
# shellcheck disable=SC2016 # the backticks are Markdown code spans, meant literally
test_agents() {
  local dir=$1 file=$1/AGENTS.md text
  if [ ! -f "$file" ]; then
    not_ok "AGENTS.md isn't at the new project's root"
    return 0
  fi
  expect "AGENTS.md has a '## Review guidelines' section" has_lines "$file" "## Review guidelines"
  text=$(section "$file" "Review guidelines" | tr -s '[:space:]' ' ')
  expect_says "... which reads the spec and the issue first, and flags a narrower criterion, one with no failing test, a change to the locked acceptance tests, unasked changes and a secret, and skips style" \
    "$text" 'read `docs/SPEC.md` and the issue the pull request closes' \
    'narrower than `docs/SPEC.md` words it' 'no test that would fail without the change' \
    'change to the locked acceptance tests' "its own task's expected-failure marker" \
    "Changes the issue didn't ask for" 'A secret in the diff' 'Skip style, naming and formatting'
  expect "... and is short: $(wc -l <"$file" | tr -d ' ') lines, under 40" test "$(wc -l <"$file")" -lt 40
}

# test_after_merge DIR: the pull request template, the brief and the
# README's "Pull requests" say what the after-merge section is now, under
# the heading every repo's CI reads, `## After merge` (spec A37).
# shellcheck disable=SC2016 # the backticks are Markdown code spans, meant literally
test_after_merge() {
  local dir=$1 template=$1/.github/pull_request_template.md file where text
  local phrases=('`none`' 'lines that start `- [ ] Needs Justin:`' 'Nobody runs'
    '`deploy/setup/`' 'never an after-merge step')
  expect "the pull request template ends with '## After merge' and 'none'" \
    test "$(grep -v '^$' "$template" | tail -n 2)" = "## After merge${nl}none"
  for where in "$template" CLAUDE.md "README.md's Pull requests"; do
    case $where in
      CLAUDE.md) file=$dir/CLAUDE.md text=$(flat "$file") ;;
      README.md*) file=$dir/README.md text=$(section "$file" "Pull requests" | tr -s '[:space:]' ' ') ;;
      *) file=$where text=$(flat "$file") where=.github/pull_request_template.md ;;
    esac
    expect_says "$where says the after-merge section is 'none' or '- [ ] Needs Justin:' lines, and setup is a deploy/setup/ script" \
      "$text" "${phrases[@]}"
    if [ "$where" != .github/pull_request_template.md ]; then
      expect_says "... under the heading CI reads, \`## After merge\`" "$text" '`## After merge`'
    fi
  done
  expect_says "the brief says a Claude project thread starts each session, and a CI change says what and why" \
    "$(flat "$dir/CLAUDE.md")" 'a Claude project thread starts each one' \
    'says what and why in its body'
  expect "... and names no label that gates a pull request" \
    test -z "$(grep -nE 'ci-change|visual-change' "$dir/CLAUDE.md" "$dir/docs/GATE.md" || true)"
}

# lint_workflows LABEL DIR: actionlint, with shellcheck on the run:
# scripts, passes every workflow as the new project has them. The root
# scripts/check.sh passes ACTIONLINT, the path
# of the one it installed; without it, CI fails this and anywhere else it's
# skipped and says so.
lint_workflows() {
  local label=$1 dir=$2 files=()
  if [ -z "${ACTIONLINT:-}" ] || [ ! -x "$ACTIONLINT" ]; then
    if [ -n "${CI:-}" ]; then
      not_ok "ACTIONLINT isn't actionlint's path, so the $label tree's workflows weren't linted (the root scripts/check.sh sets it)"
    else
      echo "--    ACTIONLINT isn't set (the root scripts/check.sh sets it): the $label tree's workflows weren't linted"
    fi
    return 0
  fi
  mapfile -t files < <(cd "$dir" && find .github/workflows -type f -name '*.yml' | LC_ALL=C sort)
  if (cd "$dir" && "$ACTIONLINT" -no-color -shellcheck "$(command -v shellcheck || true)" "${files[@]}") \
    >"$tmp/actionlint.log" 2>&1; then
    ok "actionlint passes its ${#files[@]} workflows, run: scripts included"
  else
    not_ok "actionlint fails the $label tree's workflows:"
    indent <"$tmp/actionlint.log"
  fi
}

# fails_without_body LOG: the new tree's own check failed, with the
# placeholder step passing and lint, test and smoke each failing because
# the recipe body is empty, pointing at docs/GATE.md.
fails_without_body() {
  local log=$1 step fn
  expect "... the placeholder step passes (blanks wait in the planning files)" \
    grep -qE '^ok +placeholders ' "$log"
  for step in lint test smoke; do
    fn=recipe_$step
    expect "... the $step step fails, saying the body defines no $fn and pointing at docs/GATE.md" \
      grep -qF "the recipe body defines no $fn: the project's first build writes it (docs/GATE.md)" "$log"
    expect "... and the summary marks $step FAILED" grep -qE "^FAILED +$step " "$log"
  done
  expect "... and the check says it failed" grep -qF 'check: FAILED (3 of 4 steps)' "$log"
}

# test_base NAME: scaffold a copy of the repo as NAME and check the tree.
# shellcheck disable=SC2016 # the backticks are Markdown code spans, meant literally
test_base() {
  local name=$1 t0=$SECONDS dir=$tmp/base src=$tmp/base-recipes/base saved=$tmp/base-scaffold.sh
  local want got flows rel same=0 differ='' hits outside text before log status=0

  echo
  echo "== base, as $name"
  copy_repo "$dir"
  git -C "$dir" switch -q -c scaffold
  # base as it was, to compare with; and the scaffold, which deletes
  # itself, for the second runs.
  cp -R "$dir/recipes" "$tmp/base-recipes"
  cp "$dir/scripts/scaffold.sh" "$saved"

  run_in "$dir" scripts/scaffold.sh --name "$name"
  expect_result "scaffold.sh --name $name exits 0" 0 "staged for its commit on this branch"
  [ "$status" -eq 0 ] || return 0

  # Nothing of the template's own: exactly base's files and .scaffolded.
  want=$({ (cd "$src" && find . -type f); echo ./.scaffolded; } | sed 's|^\./||' | LC_ALL=C sort -u)
  got=$(cd "$dir" && find . -path ./.git -prune -o -type f -print | sed 's|^\./||' | LC_ALL=C sort)
  if [ "$want" = "$got" ]; then
    ok "exactly recipes/base/ and .scaffolded: $(wc -l <<<"$got" | tr -d ' ') files"
  else
    not_ok "the files aren't recipes/base/ plus .scaffolded (< wanted, > found):"
    diff <(printf '%s\n' "$want") <(printf '%s\n' "$got") | indent || true
  fi
  for rel in recipes scripts/scaffold.sh test actions; do
    expect "the template's $rel is gone" test ! -e "$dir/$rel"
  done

  # Its workflows: the org's shared callers alone, and no secret to set.
  flows=$(cd "$dir/.github/workflows" && find . -type f | sed 's|^\./||' | LC_ALL=C sort)
  expect "its .github/workflows/ is exactly the shared callers: ${flows//$nl/ }" \
    test "$flows" = "$(printf '%s\n' "${callers[@]}")"
  lint_workflows base "$dir"
  hits=$(cd "$dir" && { grep -rnIF --exclude-dir=.git AUTOMERGE_TOKEN . || true; })
  expect "no AUTOMERGE_TOKEN anywhere in it${hits:+:$nl$hits}" test -z "$hits"
  hits=$(cd "$dir" && retired_names -rI --exclude-dir=.git .)
  expect "no retired name anywhere in it (spec A41)${hits:+:$nl$hits}" test -z "$hits"
  text=$(cd "$dir" && { grep -rhoE 'secrets\.[A-Za-z_][A-Za-z0-9_]*' .github/workflows || true; } | LC_ALL=C sort -u)
  expect "the only secret its workflows read is the org's MERGE_BOT_PRIVATE_KEY (found: ${text//$nl/ })" \
    test "$text" = secrets.MERGE_BOT_PRIVATE_KEY

  # Every file is base's; the brief and README differ only in the name.
  while IFS= read -r rel; do
    case $rel in CLAUDE.md | README.md | .scaffolded) continue ;; esac
    if cmp -s "$src/$rel" "$dir/$rel"; then same=$((same + 1)); else differ="$differ $rel"; fi
  done <<<"$got"
  expect "$same files are base's, byte for byte${differ:+; these differ:$differ}" test -z "$differ"
  for rel in CLAUDE.md README.md; do
    expect "$rel is base's with the heading '# $name' in place of the name blank" \
      test "$(head -n 1 "$src/$rel")" = "# $marker: name" -a "$(head -n 1 "$dir/$rel")" = "# $name" -a \
      "$(tail -n +2 "$src/$rel")" = "$(tail -n +2 "$dir/$rel")"
  done
  expect "scripts/check.sh is executable" test -x "$dir/scripts/check.sh"
  hits=$(cd "$dir" && { grep -rnIE --exclude-dir=.git "$marker_re: name$" . || true; })
  expect "no name blank left${hits:+:$nl$hits}" test -z "$hits"
  hits=$(cd "$dir" && { grep -rnIF --exclude-dir=.git -e "$marker" . || true; } | sed 's|^\./||')
  outside=$(printf '%s\n' "$hits" | awk -v files="$planning_files" '
    BEGIN { n = split(files, f, " ") }
    NF { for (i = 1; i <= n; i++) if (index($0, f[i] ":") == 1) next; print }')
  expect "$(printf '%s\n' "$hits" | grep -c .) blank(s) left, all in $planning_files${outside:+; but these are elsewhere:$nl$outside}" \
    test -z "$outside"
  expect "CLAUDE.md is under 100 lines ($(wc -l <"$dir/CLAUDE.md" | tr -d ' '))" \
    test "$(wc -l <"$dir/CLAUDE.md")" -lt 100
  expect "it has docs/GATE.md, the standard its first build writes the check to" \
    test -f "$dir/docs/GATE.md"
  expect_says "... which says what the body defines, the standard, and the first pull request" \
    "$(flat "$dir/docs/GATE.md")" '`recipe_lint`' '`recipe_test`' '`recipe_smoke`' \
    'under two minutes' '`coverage-floor.txt`' 'what the gate now runs and why' "Don't ask him to choose"
  expect "... and the brief points at it" grep -qF '`docs/GATE.md`' "$dir/CLAUDE.md"
  test_agents "$dir"
  test_after_merge "$dir"
  test_working_docs "$dir" "$tmp/base-recipes"
  expect ".scaffolded records the name" has_lines "$dir/.scaffolded" "name: $name"

  # Ready for its commit on the branch.
  expect "everything is staged" \
    test -z "$(git -C "$dir" status --porcelain --untracked-files=all | grep -v '^[MADR] ')"
  expect "scripts/check.sh is staged as executable (100755)" \
    test "$(git -C "$dir" ls-files -s scripts/check.sh | cut -d ' ' -f 1)" = 100755

  # Running it again.
  before=$(snapshot "$dir")
  run_in "$dir" bash "$saved" --name "$name"
  expect_result "a second run says it's done and exits 0" 0 "already scaffolded"
  expect "... and changes nothing" test "$(snapshot "$dir")" = "$before"
  run_in "$dir" bash "$saved" --name "$name-2"
  expect_result "a run asking for another name is refused" 1 "already scaffolded as $name"
  expect "... and changes nothing" test "$(snapshot "$dir")" = "$before"

  expect "the commit goes in, on the branch" commit "$dir" "the new project, scaffolded"
  expect "scripts/check.sh is committed as executable (100755)" \
    test "$(git -C "$dir" ls-tree HEAD scripts/check.sh | cut -d ' ' -f 1)" = 100755
  run_in "$dir" bash "$saved" --name "$name"
  expect_result "after the commit, a second run still exits 0" 0 "already scaffolded"
  expect "... with the tree clean" test -z "$(git -C "$dir" status --porcelain)"

  # Its own check fails until the first build writes the body: on purpose.
  log=$tmp/base-check.log
  (cd "$dir" && scripts/check.sh --install && scripts/check.sh) >"$log" 2>&1 || status=$?
  expect "its own scripts/check.sh fails until the first build writes the body (exit $status)" \
    test "$status" -ne 0
  fails_without_body "$log"
  expect "... and leaves nothing for git to pick up" \
    test -z "$(git -C "$dir" status --porcelain --untracked-files=all)"

  # Progress is one file per pull request (spec A36). The folder's README
  # isn't an entry; the first dated file ends planning, so blanks fail.
  expect "it has docs/progress/ with its README and no entry yet" \
    test "$(cd "$dir" && ls docs/progress)" = README.md
  expect "docs/PROGRESS.md is one line pointing at the folder" \
    test "$(grep -c . "$dir/docs/PROGRESS.md")" -eq 2 -a -n "$(grep -F 'docs/progress/' "$dir/docs/PROGRESS.md")"
  expect "the brief, the README's pull request template and the folder agree: docs/progress/" \
    test -n "$(grep -F 'docs/progress/' "$dir/CLAUDE.md")" -a \
    -n "$(grep -F 'docs/progress/' "$dir/.github/pull_request_template.md")" -a \
    -z "$(grep -F 'docs/PROGRESS.md' "$dir/CLAUDE.md" "$dir/.github/pull_request_template.md")"
  printf '# 2026-01-02: #1 first entry\n\nNothing left.\n' >"$dir/docs/progress/2026-01-02-1-first-entry.md"
  status=0
  (cd "$dir" && scripts/check.sh) >"$log" 2>&1 || status=$?
  expect "after the first dated file in docs/progress/, a blank left anywhere fails the placeholder step" \
    grep -qE '^FAILED +placeholders ' "$log"
  expect "... saying docs/progress/ has an entry" grep -qF 'docs/progress/ has an entry' "$log"
  rm -rf "$dir"
  echo "--    base took $((SECONDS - t0))s"
}

# test_first_pr: a new project's first pull request, the steps in
# README.md's "Starting a new project", against a local stand-in for the
# new repo. Its main holds the template, copied in whole as org's New app
# button copies it, and it refuses every push to main, as the org's ruleset
# "main: pull request and check" does. Proven here: the git side. Only a
# real repo in the org can prove the rest (the shared gate, the change
# guard, the merge bot), and the README says so.
test_first_pr() {
  local base=$tmp/first-pr name=demo-first saved=$tmp/first-pr-scaffold.sh
  local origin=$tmp/first-pr/origin.git seed=$tmp/first-pr/seed work=$tmp/first-pr/work
  local first expected got tree

  echo
  echo "== the first pull request"
  mkdir -p "$base"
  git -c init.defaultBranch=main init -q --bare "$origin"
  copy_repo "$seed"
  # push.negotiate off: it only warns against a local repo.
  git -C "$seed" -c push.negotiate=false push -q "$origin" main
  first=$(git -C "$origin" rev-parse main)
  cat >"$origin/hooks/pre-receive" <<'HOOK'
#!/bin/sh
# The stand-in for the org's ruleset: main takes no push, only merges.
while read -r old new ref; do
  if [ "$ref" = refs/heads/main ]; then
    echo "main takes only merged pull requests (the ruleset's stand-in); not $old..$new" >&2
    exit 1
  fi
done
HOOK
  chmod +x "$origin/hooks/pre-receive"

  # The first build's steps: clone, branch, scaffold, commit, push. (The
  # build would add its stack and check in the same branch; test_base
  # checks the tree.)
  git clone -q "$origin" "$work"
  git -C "$work" switch -q -c scaffold
  cp "$work/scripts/scaffold.sh" "$saved"
  expected=$({ (cd "$work/recipes/base" && find . -type f); echo ./.scaffolded; } |
    sed 's|^\./||' | LC_ALL=C sort -u)
  run_in "$work" scripts/scaffold.sh --name "$name"
  expect_result "the scaffold runs on the branch, over the template's copy" 0 "staged for its commit on this branch"
  [ "$status" -eq 0 ] || return 0
  commit "$work" "Scaffold $name"
  run_in "$work" git -c push.negotiate=false push origin HEAD:main
  expect_result "a push of it to main is refused (the ruleset's stand-in)" 1 "main takes only merged pull requests"
  run_in "$work" git -c push.negotiate=false push origin scaffold
  expect_result "the branch pushes" 0 "scaffold -> scaffold"
  expect "main is still the template's copy alone" \
    test "$(git -C "$origin" rev-list main)" = "$first"
  expect "the branch starts from main, so a pull request into main can be opened" \
    test "$(git -C "$origin" merge-base main scaffold)" = "$first"
  got=$(git -C "$origin" ls-tree -r --name-only scaffold | LC_ALL=C sort)
  if [ "$got" = "$expected" ]; then
    ok "the pushed branch holds exactly recipes/base/ and .scaffolded: $(wc -l <<<"$got" | tr -d ' ') files"
  else
    not_ok "the pushed branch isn't recipes/base/ plus .scaffolded (< wanted, > found):"
    diff <(printf '%s\n' "$expected") <(printf '%s\n' "$got") | indent || true
  fi
  expect "its diff against main deletes the template's own files (recipes/, the scaffold, its tests)" \
    test -n "$(git -C "$origin" diff --name-status main scaffold | grep -E '^D	(recipes/base/CLAUDE\.md|scripts/scaffold\.sh|test/scaffold_test\.sh)$')"

  # Squash-merged (the only merge the org allows), main holds exactly the
  # new project, and a scaffold run there says it's done.
  git -C "$work" switch -q main
  git -C "$work" merge -q --squash scaffold >/dev/null
  commit "$work" "Scaffold $name (#1)"
  tree=$(git -C "$work" rev-parse 'HEAD^{tree}')
  expect "squash-merged, main holds exactly the branch's tree" \
    test "$tree" = "$(git -C "$origin" rev-parse 'scaffold^{tree}')"
  expect "... with exactly the shared callers in .github/workflows/" \
    test "$(git -C "$work" ls-tree --name-only HEAD .github/workflows/ | sed 's|.*/||')" = \
    "$(printf '%s\n' "${callers[@]}")"
  run_in "$work" bash "$saved" --name "$name"
  expect_result "... and a scaffold run on main after the merge says it's done" 0 "already scaffolded"
}

test_refusals() {
  local dir=$tmp/refusals before flag
  local args=(--name demo)

  echo
  echo "== refusals"
  copy_repo "$dir"
  before=$(snapshot "$dir")

  run_in "$dir" scripts/scaffold.sh "${args[@]}"
  expect_result "on main: refused (the new project goes in as a pull request)" 1 "this is main"
  expect "... and changed nothing" test "$(snapshot "$dir")" = "$before"
  git -C "$dir" switch -q -c scaffold

  echo "a change" >>"$dir/README.md"
  run_in "$dir" scripts/scaffold.sh "${args[@]}"
  expect_result "a changed file: refused" 1 "uncommitted changes"
  git -C "$dir" add README.md
  run_in "$dir" scripts/scaffold.sh "${args[@]}"
  expect_result "a staged change: refused" 1 "uncommitted changes"
  git -C "$dir" reset -q --hard
  echo "notes" >"$dir/notes.txt"
  run_in "$dir" scripts/scaffold.sh "${args[@]}"
  expect_result "an untracked file: refused" 1 "?? notes.txt"
  rm "$dir/notes.txt"
  echo "SECRET=1" >"$dir/.env"
  run_in "$dir" scripts/scaffold.sh "${args[@]}"
  expect_result "an ignored file (.env), which it would delete: refused" 1 "!! .env"
  rm "$dir/.env"
  expect "the refused runs changed nothing" test "$(snapshot "$dir")" = "$before"

  run_in "$dir" scripts/scaffold.sh
  expect_result "no arguments: a usage error" 2 "--name is required"
  for flag in --stack=node --service --deploy=x; do
    run_in "$dir" scripts/scaffold.sh --name demo "$flag"
    expect_result "${flag%%=*}: a usage error saying it's gone (base only)" 2 "${flag%%=*} is gone"
  done
  run_in "$dir" scripts/scaffold.sh --name 'my app'
  expect_result "--name with a space: a usage error" 2 "--name 'my app'"
  run_in "$dir" scripts/scaffold.sh --name ../up
  expect_result "--name with a slash: a usage error" 2 "--name '../up'"
  run_in "$dir" scripts/scaffold.sh --name demo --verbose
  expect_result "an unknown flag: a usage error" 2 "unknown argument: --verbose"
  run_in "$dir" scripts/scaffold.sh --name
  expect_result "a flag without its value: a usage error" 2 "--name needs a value"
  run_in "$dir" scripts/scaffold.sh --help
  expect_result "--help prints the usage and exits 0" 0 "usage: scripts/scaffold.sh"
  expect "none of that changed anything" test "$(snapshot "$dir")" = "$before"

  copy_repo "$tmp/nogit" nogit
  before=$(snapshot "$tmp/nogit")
  run_in "$tmp/nogit" env GIT_CEILING_DIRECTORIES="$tmp" scripts/scaffold.sh "${args[@]}"
  expect_result "a tree without git: refused" 1 "not inside a git checkout"
  expect "... and left as it was" test "$(snapshot "$tmp/nogit")" = "$before"
}

if [ "$#" -gt 0 ]; then
  echo "usage: test/scaffold_test.sh (no arguments: there are no recipes to pick, only the base)" >&2
  exit 2
fi
start=$SECONDS
# Capitals, a dot and an underscore: the name goes in as given.
test_base Demo_App.one
test_document_set
test_first_pr
test_refusals

echo
echo "scaffold test: $passed passed, $failed failed, in $((SECONDS - start))s"
[ "$failed" -eq 0 ]
