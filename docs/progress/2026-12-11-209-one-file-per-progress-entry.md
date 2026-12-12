# 2026-12-11: #209 Task 26: one file per progress entry

- Progress is now one file per pull request under `docs/progress/`, named
  `<date>-<issue number>-<a few words>.md`, so two open pull requests
  never change the same lines (spec A36).
- The base ships `docs/progress/README.md`, which says the shape, and a
  `docs/PROGRESS.md` that is one line pointing at the folder. A new
  project's planning counts as done once the folder has its first dated
  file: `recipes/base/scripts/check.sh` reads that in place of a dated
  entry in the old file.
- The base brief, the pull request template (base and root) and the
  working documents say `docs/progress/`; the documents add "or
  `docs/PROGRESS.md`, where the repo still keeps one" for older repos.
- This template's own log moved the same way: every entry up to #206 is
  kept as it was in `2026-11-08-to-2026-12-11-entries-before-one-file-each.md`.
- The root check has a `progress` step, the scaffold test checks a new
  project's folder and the planning switch, and five locked tests hold A36.
- Existing repos move when their own project next plans.
