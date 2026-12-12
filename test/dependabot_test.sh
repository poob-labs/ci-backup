#!/usr/bin/env bash
# The Dependabot bundling test (issue #170), plain bash, offline. The root
# scripts/check.sh runs it in its fast part, after Dependabot's own schema.
# It checks:
#
# - a new project's .github/dependabot.yml (recipes/base's: a new project
#   gets the base only, spec A27), alone and with one more entry as a
#   first build adds its stack's, against test/dependabot.schema.json:
#   every kind of package weekly, Monday 6am New York time, one group that
#   takes every package and every kind of update, at most one open pull
#   request, no multi-ecosystem group; and each kind of package listed
#   once, so it's one pull request a week
# - the template's own .github/dependabot.yml, against
#   test/dependabot-root.schema.json: the same day and time, one PR per
#   action across both folders, at most two open pull requests
# - and that each of those rules, broken by hand, is refused
#
# The schemas need CHECK_JSONSCHEMA, check-jsonschema's path, which the root
# scripts/check.sh passes.
#
#   test/dependabot_test.sh
set -euo pipefail

repo=$(cd "$(dirname "$0")/.." && pwd)
base=$repo/recipes/base/.github/dependabot.yml
root=$repo/.github/dependabot.yml
schema=$repo/test/dependabot.schema.json
root_schema=$repo/test/dependabot-root.schema.json

tmp=$(mktemp -d "${TMPDIR:-/tmp}/dependabot-test.XXXXXX")
trap 'rm -rf "$tmp"' EXIT

passed=0
failed=0

ok() {
  passed=$((passed + 1))
  echo "ok    $*"
}

not_ok() {
  failed=$((failed + 1))
  echo "FAIL  $*"
}

indent() { sed 's/^/      /'; }

# with_entry NAME KIND: base's file with one more entry of KIND, in the
# bundle's shape, as a project's first build adds it. Prints its path.
with_entry() {
  local out=$tmp/$1.dependabot.yml
  cat "$base" >"$out"
  cat >>"$out" <<EOF
  - package-ecosystem: $2
    directory: /
    schedule:
      interval: weekly
      day: monday
      time: "06:00"
      timezone: America/New_York
    open-pull-requests-limit: 1
    groups:
      $2:
        patterns: ["*"]
        update-types: [major, minor, patch]
EOF
  printf '%s\n' "$out"
}

# The kinds of package FILE lists more than once.
repeated() { sed -nE 's/^  - package-ecosystem: *//p' "$1" | sort | uniq -d; }

# --- what a new project gets

echo "== a new project's dependabot.yml"
names=(base base+npm)
files=("$base" "$(with_entry base+npm npm)")

for i in "${!files[@]}"; do
  dup=$(repeated "${files[$i]}")
  if [ -z "$dup" ]; then ok "${names[$i]} lists each kind of package once"; else
    not_ok "${names[$i]} lists ${dup//$'\n'/, } more than once: that's two pull requests a week for it"
  fi
done
twice=$(with_entry broken-twice npm)
sed -n '/^  - package-ecosystem: npm$/,$p' "$twice" >"$tmp/npm-again.yml"
cat "$tmp/npm-again.yml" >>"$twice"
dup=$(repeated "$twice")
if [ -n "$dup" ]; then ok "... and a file that lists npm twice is caught"; else
  not_ok "the once-each rule let npm listed twice through"
fi

# check FILES... against SCHEMA, then each broken copy (made from SOURCE by
# one sed script of the array named by BROKEN) refused, each copy named in
# the errors. All copies in one call: check-jsonschema takes a while to start.
check_shape() {
  local label=$1 schema=$2 source=$3 broken_name=$4 out i
  shift 4
  local -n broken=$broken_name
  if out=$("$CHECK_JSONSCHEMA" --schemafile "$schema" "$@" 2>&1); then
    ok "$label match ${schema#"$repo"/}"
  else
    not_ok "$label don't match ${schema#"$repo"/}:"
    printf '%s\n' "$out" | indent
  fi
  local copies=()
  for i in "${!broken[@]}"; do
    sed "${broken[$i]}" "$source" >"$tmp/$broken_name-$i.yml"
    copies+=("$tmp/$broken_name-$i.yml")
  done
  out=$("$CHECK_JSONSCHEMA" --schemafile "$schema" "${copies[@]}" 2>&1 || true)
  for i in "${!broken[@]}"; do
    if cmp -s "$source" "$tmp/$broken_name-$i.yml"; then
      not_ok "the case ${broken[$i]} didn't change ${source#"$tmp"/}: fix the test"
    elif grep -qF "$tmp/$broken_name-$i.yml::" <<<"$out"; then
      ok "... and refuses it with: ${broken[$i]}"
    else
      not_ok "the schema let a broken file through (${broken[$i]})"
    fi
  done
}

if [ -n "${CHECK_JSONSCHEMA:-}" ] && [ -x "$CHECK_JSONSCHEMA" ]; then
  # Each breaks one rule of base's file and must fail.
  # shellcheck disable=SC2034,SC2016  # read by check_shape through a nameref; the $ are sed's
  base_broken=(
    's/interval: weekly/interval: daily/'
    's/day: monday/day: tuesday/'
    '/day: monday/d'
    's/time: "06:00"/time: "07:00"/'
    '/timezone: /d'
    's/open-pull-requests-limit: 1/open-pull-requests-limit: 5/'
    '/open-pull-requests-limit: /d'
    's/patterns: \["\*"\]/patterns: ["actions\/*"]/'
    's/update-types: \[major, minor, patch\]/update-types: [minor, patch]/'
    '/update-types: \[major, minor, patch\]/d'
    's/^        update-types: .*/&\n      more:\n        patterns: ["x"]/'
    '/^    groups:$/,$d'
    's/^        patterns: .*/        group-by: dependency-name/'
    's|directory: /$|directory: /src|'
    's/^    directory: \/$/    directories: [\/]/'
    's/^updates:$/multi-ecosystem-groups:\n  all:\n    schedule:\n      interval: weekly\nupdates:/'
    's/^    open-pull-requests-limit: 1$/&\n    multi-ecosystem-group: all/'
  )
  check_shape "${names[*]}" "$schema" "$base" base_broken "${files[@]}"

  echo
  echo "== the template's own dependabot.yml"
  # shellcheck disable=SC2034  # read by check_shape through a nameref
  root_broken=(
    '0,/day: monday/s//day: sunday/'
    '0,/time: "06:00"/s//time: "09:00"/'
    '0,/timezone: .*/{/timezone: /d}'
    's/interval: weekly/interval: monthly/'
    '0,/open-pull-requests-limit: 2/s//open-pull-requests-limit: 10/'
    '0,/open-pull-requests-limit: 2/{/open-pull-requests-limit: /d}'
    '0,/^        group-by: dependency-name$/s//        patterns: ["*"]/'
    's/^updates:$/multi-ecosystem-groups:\n  all:\n    schedule:\n      interval: weekly\nupdates:/'
  )
  check_shape "root" "$root_schema" "$root" root_broken "$root"
elif [ -n "${CI:-}" ]; then
  not_ok "CHECK_JSONSCHEMA isn't check-jsonschema's path (the root scripts/check.sh sets it)"
else
  echo "--    CHECK_JSONSCHEMA isn't set (the root scripts/check.sh sets it): the schemas weren't checked"
fi

echo
echo "dependabot test: $passed passed, $failed failed"
[ "$failed" -eq 0 ]
