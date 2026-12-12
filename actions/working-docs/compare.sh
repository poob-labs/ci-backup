#!/usr/bin/env bash
# The copy check (spec A25): does the repo in DIR carry a true copy of the
# working documents, and the pointer line in its CLAUDE.md?
#
#   actions/working-docs/compare.sh DIR
#
# The source is recipes/base/ of the checkout this script sits in, so
# whoever runs it from the template's main compares against main's text,
# with no token and no network. When DIR is itself the template (it has its
# own recipes/base/docs/WORKING.md), the source is DIR's own recipes/base/,
# so a pull request that changes the text is checked against itself. The
# pointer line is read from pointer.txt beside this script, never from DIR.
#
# Exit 0: each of the six documents in DIR is a plain file with the
# source's bytes, DIR/docs/working/ holds nothing else, and DIR/CLAUDE.md
# has the pointer on a line of its own exactly once. One line says so.
# Exit 1: a line per problem (missing:, differs:, extra:, not a plain
# file:, no pointer in CLAUDE.md, pointer more than once in CLAUDE.md),
# then where the text comes from. A symlink in place of a document, of
# docs/working/ or of docs/ is a problem, and is never followed.
# Exit 2: wrong arguments, a DIR that isn't there, or a source or pointer
# it can't read, or a file it can't compare. Never a pass.
#
# It runs nothing from DIR (only bash, cmp and awk, found on a PATH with
# every relative entry, and every entry inside DIR, taken out), needs no
# network and changes no file.
set -euo pipefail

docs=(docs/WORKING.md docs/working/plan.md docs/working/tests.md
  docs/working/build.md docs/working/red-check.md docs/working/review-findings.md)
job_docs=(plan.md tests.md build.md red-check.md review-findings.md)

fail_run() {
  echo "copy check: $*" >&2
  exit 2
}

[ "$#" -eq 1 ] || fail_run "usage: compare.sh DIR (wanted one argument, got $#)"
[ -n "$1" ] || fail_run "usage: compare.sh DIR (DIR is empty)"
[ -d "$1" ] || fail_run "$1 isn't a folder that's there"
dir=$(cd -P -- "$1" && pwd) || fail_run "can't open $1"

# The script's folder by parameter expansion, not dirname: no tool runs
# before PATH is cleaned below.
self=${BASH_SOURCE[0]}
case $self in
  */*) self_dir=${self%/*} ;;
  *) self_dir=. ;;
esac
here=$(cd -P -- "${self_dir:-/}" && pwd) ||
  fail_run "can't find the folder this script is in"

# Only absolute PATH entries outside DIR, so no tool can come from DIR.
# Each is resolved (a symlink or a .. can't lead into DIR), compared in
# that form and kept in it; one that can't be resolved is dropped.
safe_path=
dir_prefix=${dir%/}
IFS=: read -r -a entries <<<"${PATH:-}"
for entry in "${entries[@]}"; do
  case $entry in
    /*) ;;
    *) continue ;;
  esac
  real=$(cd -P -- "$entry" 2>/dev/null && pwd) || continue
  case "${real%/}/" in
    "$dir_prefix"/*) continue ;;
  esac
  safe_path=${safe_path:+$safe_path:}$real
done
PATH=$safe_path
export PATH
command -v cmp >/dev/null 2>&1 || fail_run "cmp isn't installed"
command -v awk >/dev/null 2>&1 || fail_run "awk isn't installed"

# The pointer line: pointer.txt beside this script, one line, not empty.
pointer_file=$here/pointer.txt
if [ -L "$pointer_file" ] || [ ! -f "$pointer_file" ] || [ ! -r "$pointer_file" ]; then
  fail_run "can't read the pointer line from $pointer_file"
fi
pointer=$(<"$pointer_file") || fail_run "can't read $pointer_file"
case $pointer in
  "") fail_run "$pointer_file is empty" ;;
  *$'\n'* | *$'\r'*) fail_run "$pointer_file holds more than one line" ;;
esac

# The source: DIR's own recipes/base/ when DIR is the template, else the
# recipes/base/ of the checkout this script is in.
if [ -e "$dir/recipes/base/docs/WORKING.md" ] || [ -L "$dir/recipes/base/docs/WORKING.md" ]; then
  root=$dir
else
  root=$(cd -P -- "$here/../.." && pwd) || fail_run "can't find the template this script is in"
fi
src=$root/recipes/base
for part in "$root/recipes" "$src" "$src/docs" "$src/docs/working"; do
  if [ -L "$part" ] || [ ! -d "$part" ]; then
    fail_run "can't read the source: $part isn't a folder"
  fi
done
for rel in "${docs[@]}"; do
  if [ -L "$src/$rel" ] || [ ! -f "$src/$rel" ] || [ ! -r "$src/$rel" ]; then
    fail_run "can't read the source: $src/$rel isn't a plain file it can read"
  fi
done

problems=()
problem() { problems+=("$*"); }

# What DIR/<rel> is, for a folder on the way to a document, set in
# $state: ok, missing, or bad (a symlink, or not a folder: said as a
# problem, and never followed).
folder_state() {
  local rel=$1
  if [ -L "$dir/$rel" ]; then
    problem "not a plain file: $rel/ (a symlink in place of the folder)"
    state=bad
  elif [ ! -e "$dir/$rel" ]; then
    state=missing
  elif [ ! -d "$dir/$rel" ]; then
    problem "not a plain file: $rel (wanted a folder)"
    state=bad
  else
    state=ok
  fi
}

state=
folder_state docs
docs_state=$state
working_state=missing
if [ "$docs_state" = ok ]; then
  folder_state docs/working
  working_state=$state
fi

for rel in "${docs[@]}"; do
  # Under a folder that's already a problem: that line covers it.
  if [ "$docs_state" = bad ]; then
    continue
  fi
  if [ "$working_state" = bad ] && [ "${rel#docs/working/}" != "$rel" ]; then
    continue
  fi
  f=$dir/$rel
  if [ -L "$f" ]; then
    problem "not a plain file: $rel (a symlink)"
  elif [ ! -e "$f" ]; then
    problem "missing: $rel"
  elif [ ! -f "$f" ]; then
    problem "not a plain file: $rel"
  else
    status=0
    cmp -s -- "$src/$rel" "$f" || status=$?
    case $status in
      0) ;;
      1) problem "differs: $rel" ;;
      *) fail_run "can't compare $rel with the source" ;;
    esac
  fi
done

# Anything else in docs/working/, hidden files included.
if [ "$working_state" = ok ]; then
  shopt -s nullglob dotglob
  for entry in "$dir"/docs/working/*; do
    name=${entry##*/}
    known=0
    for job in "${job_docs[@]}"; do
      if [ "$name" = "$job" ]; then
        known=1
      fi
    done
    if [ "$known" -eq 0 ]; then
      problem "extra: docs/working/$name"
    fi
  done
  shopt -u nullglob dotglob
fi

# The pointer, on a line of its own, exactly once.
claude=$dir/CLAUDE.md
if [ -L "$claude" ]; then
  problem "not a plain file: CLAUDE.md (a symlink)"
  problem "no pointer in CLAUDE.md"
elif [ ! -e "$claude" ]; then
  problem "no pointer in CLAUDE.md (there is no CLAUDE.md)"
elif [ ! -f "$claude" ]; then
  problem "not a plain file: CLAUDE.md"
  problem "no pointer in CLAUDE.md"
else
  count=$(POINTER=$pointer awk 'BEGIN { p = ENVIRON["POINTER"] } $0 == p { n++ } END { print n + 0 }' "$claude") ||
    fail_run "can't read CLAUDE.md"
  case $count in
    0) problem "no pointer in CLAUDE.md" ;;
    1) ;;
    *) problem "pointer more than once in CLAUDE.md ($count times)" ;;
  esac
fi

if [ "${#problems[@]}" -eq 0 ]; then
  echo "copy check: passed, the six working documents match the source and CLAUDE.md has the pointer once"
  exit 0
fi

printf '%s\n' "${problems[@]}"
echo
echo "copy check: failed (${#problems[@]} problem(s) above)."
echo "These copies are never edited by hand. Their text lives once, in"
echo "poob-labs/project-template (recipes/base/), and the update comes from"
echo "there as a pull request from the branch org/working-docs, which merges"
echo "itself once green. The pointer line is the one in that repo's"
echo "actions/working-docs/pointer.txt, on a line of its own in CLAUDE.md."
exit 1
