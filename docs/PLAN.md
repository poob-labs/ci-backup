# Plan

Companion to `docs/SPEC.md`: the tasks become issues, one each. The
template's first plan (tasks 1 to 17, milestones M1 to M5) was a copy in
`docs/plan/`, removed on Dec 11, 2026 (git history has it:
`git show 9f87cfb:docs/plan/PLAN.md`); this file keeps counting from there, with the plan
"Working method in every repo" (Dec 6, 2026), then "Base only" (Dec 10,
2026, task 24, which needs no architecture of its own: it takes the stack
recipes away).

## Architecture

The method is six plain documents. Their text lives once, in this repo,
under `recipes/base/`, where every file a new project starts with already
lives. Everything else is a copy.

```text
recipes/base/
  CLAUDE.md                      gains the pointer line (A23)
  docs/WORKING.md                the entry: who it's for, the rules, how a
                                 thread stands in for the Director's engine, the
                                 blanks, what's enforced (A12 to A16)
  docs/working/
    plan.md                      plan a chunk, change a plan, file its
                                 issues (A17)
    tests.md                     a plan's acceptance tests, first (A18)
    build.md                     build one issue (A19)
    red-check.md                 make a red pull request green (A20)
    review-findings.md           answer the review check (A21)
docs/WORKING.md, docs/working/   the root's copies, byte for byte: the
                                 template works by its own method
CLAUDE.md                        the pointer line, and where all this lives
actions/working-docs/
  action.yml                     what another repo's CI runs (A25)
  compare.sh                     the comparing: a repo's copy against the
                                 source it sits beside
  pointer.txt                    the pointer line, kept once
test/working_docs_test.sh        compare.sh against made-up repos
test/scaffold_test.sh            every new project has the documents (A24)
docs/working-method-source/      build input: the Director's manuals and notes on
                                 its engine and on the org's gate. Deleted
                                 by task 22.
```

How a copy stays true, once the org's follow-up F2 is built:

```text
this repo's main ──────────────┐ the source
                               │
org's gate, in every repo      │ runs actions/working-docs from this
whose `method` is on           │ repo's main on each pull request:
                               ▼ red when the copy differs
org's bot, hourly ──► a pull request from org/working-docs that brings
                      the copy up to date; it merges itself once green
```

Decisions baked in:

- **The text lives here; the checking lives in org** (Justin, Dec 6,
  2026). This plan builds the text, the comparing and the new project's
  copy. Org's gate calling the comparing, the switch per repo, the update
  bot, the lock on the text and the label lock are follow-ups F1 and F2 in
  the spec; the Director letting go of a repo is F3. None is a task here.
- **Documents only.** Nothing under `.claude/` is added for threads, and
  no document leans on that folder.
- **One entry, one document per job.** A thread reads `docs/WORKING.md`
  and then only its job's document, so the whole method is never loaded
  for one job. `docs/WORKING.md` first sends a session the Director
  started back to its own manual.
- **Written from the Director's manuals, not invented.** Each document is the Director's
  manual for that job with three changes: the blanks are found by the
  thread (A15), what the engine did is done by the thread or named as gone
  (A14, A16), and whatever leaned on the Director (a request, a label, a
  review, being marked ready) is reworded for a thread with Justin in the
  chat. Where a manual gives a format another program reads (the plan's
  shape, an issue's title and body, a test marker), the words are kept
  exactly.
- **The copy check carries its source.** `compare.sh` compares against the
  `recipes/base/` beside it, so whoever runs the action from this repo's
  `main` compares against `main`'s text, with no token and no network.
  Given the template itself, it compares the template with itself.
- **Plain shell, no new dependency.** `compare.sh` is bash and `cmp`, held
  by shellcheck and its own test in the root check's fast part.
- **No screens, so no mockups.** No Jarvis API (spec, "Jarvis API").
- **The source material goes when the documents are in.** Task 22 deletes
  `docs/working-method-source/`.
- **`docs/PROGRESS.md` gets no entries from this plan.** The pull
  request's body is the record, as the Director's rules say. Only task 22 touches
  the README (and task 23, which waits for it), so tasks 18 to 21 can
  build beside each other.
- **Lessons live in the job's own document** (Justin, Dec 6, 2026: fold
  the open `Finding:` issues into the method). Task 23 writes them as a
  `### Lessons from reviews` part under `## Do the work`, not as a seventh
  file or a new `##` section, because the spec fixes the set and each
  document's sections (A17 to A22). A thread still reads one document for
  its job, the copy check needs no change, and no criterion changes. Tasks
  19 and 20 leave room under the line limits for them.
- **The order after this plan**, each step on Justin's yes: F1 (the label
  lock) any time; F2, then Librarian's `method` goes on and its copy
  arrives; F3, so the Director lets go of Librarian; the org's review check on in
  Librarian; then Justin runs one real task there from a thread. Other
  repos after his yes, `hd-planner` last, never hosting or org.

## Milestones

### M6: The working method, written down

18. **The entry document.** Write `recipes/base/docs/WORKING.md` and its
   byte-identical root copy `docs/WORKING.md`, from
   `docs/working-method-source/manuals/rules.md`, `ENGINE.md` and `ORG.md`
   there, as spec A12 to A16 word it: the nine sections in order, at most
   250 lines. Take the two lists of A16 from the spec as they stand. Keep
   every label name, status name, branch name and format exactly as the
   spec gives it, since programs read them. Plain words throughout: a
   thread that has read only `CLAUDE.md` and this file must know which
   document to open next and what it may never do. Change no other file;
   the README is task 22's. Covers A12, A13, A14, A15, A16.
   Tier: risky
   After: none
   Files: recipes/base/docs/WORKING.md, docs/WORKING.md

19. **Plan and tests documents.** Write `recipes/base/docs/working/plan.md`
   (at most 300 lines) and `tests.md` (at most 200), with byte-identical
   root copies under `docs/working/`, from
   `docs/working-method-source/manuals/plan.md`, `revise.md` and
   `tests.md`, as spec A17 and A18 word them, each with the six sections
   the spec names. Keep word for word what a program reads: the plan's
   shape, an issue's title, labels and four-part body (in `ENGINE.md`,
   "Filing a plan's issues"), and each runner's expected-failure marker.
   Leave out what was the Director's or leans on `.claude/` (the reviewer
   agent's file, the `Doe-managed:` line, requests to the Director): the
   thread asks Justin in the chat and files the issues itself, as
   `docs/WORKING.md` says. Refer to `docs/WORKING.md` for the shared rules
   instead of repeating them. Leave room for task 23's lessons: `plan.md`
   and `tests.md` each end at least 15 lines under their limit. Change no
   other file; the README is task 22's. Covers A17, A18.
   Tier: risky
   After: 18
   Files: recipes/base/docs/working/plan.md, recipes/base/docs/working/tests.md, docs/working/plan.md, docs/working/tests.md

20. **Build, red check and review findings documents.** Write
   `recipes/base/docs/working/build.md`, `red-check.md` and
   `review-findings.md` (at most 200 lines each), with byte-identical root
   copies under `docs/working/`, as spec A19, A20 and A21 word them, each
   with the six sections the spec names. `build.md` comes from
   `docs/working-method-source/manuals/engineer.md`, its six-point
   checklist word for word, with the thread marking its own pull request
   ready by the tier rule of A19. `red-check.md` comes from what
   `engineer.md` and `review.md` say about red checks and the two label
   gates, and from `ORG.md` for what each status means.
   `review-findings.md` comes from `ORG.md`, "The review check", and from
   how `review.md` and `check.md` sort blocking from not blocking; it
   covers a repo where the review is required, one where it's only on, and
   one with none. Refer to `docs/WORKING.md` for the shared rules instead
   of repeating them. Leave room for task 23's lessons: `build.md` ends at
   least 40 lines under its limit, `red-check.md` and `review-findings.md`
   at least 15 each. Change no other file; the README is task 22's.
   Covers A19, A20, A21.
   Tier: risky
   After: 18
   Files: recipes/base/docs/working/build.md, recipes/base/docs/working/red-check.md, recipes/base/docs/working/review-findings.md, docs/working/build.md, docs/working/red-check.md, docs/working/review-findings.md

### M7: In every new project, and checked

21. **The copy check.** Add `actions/working-docs/compare.sh`,
   `actions/working-docs/pointer.txt` (the pointer line of spec A23, and
   nothing else) and `actions/working-docs/action.yml` (a composite action
   whose one step runs `compare.sh` on the calling repo's checkout), as
   spec A25 words them: the exit codes, a line per problem in the words
   the spec gives, symlinks refused, the template compared with itself,
   nothing run from the repo it checks. Add `test/working_docs_test.sh`,
   which runs `compare.sh` against made-up repos in a temp folder, one for
   each way to pass or fail in A25, with a made-up source so it needs none
   of the documents to exist yet, and wire it into the fast part of the
   root `scripts/check.sh`. This changes `scripts/check.sh` and adds files
   under `actions/`, so the pull request trips the `ci-change` guard: say
   what and why in the body. The README is task 22's. Covers A25.
   Tier: risky
   After: none
   Files: actions/working-docs/, test/working_docs_test.sh, scripts/check.sh

22. **The pointer, the new project's copy, and the clean-up.** Put the
   pointer line of `actions/working-docs/pointer.txt` in the opening
   paragraph of `recipes/base/CLAUDE.md` and of the root `CLAUDE.md`, and
   reword the base brief's lines on red CI and on ending a session to
   point at `docs/WORKING.md`, keeping the brief under 100 lines with its
   nine sections for every recipe (a python service's has one line to
   spare today). In `test/scaffold_test.sh`, check for every recipe, and
   for node and python with the service recipe, that the new project has
   exactly the six documents, byte-identical to the source and with
   nothing filled in, that its brief has the pointer once, and that
   `actions/working-docs/compare.sh` passes on it; add the set's checks of
   spec A22 (exactly six files, no `{{`, nothing that sends a thread to
   `.claude/`, to another session or to the Director). In the root
   `scripts/check.sh`, fail when either brief lacks the pointer. Update
   the root `CLAUDE.md` (where the documents live, that they are base
   files with root copies and the one source for every repo, that their
   text changes only on Justin's tap, that other repos' CI runs
   `actions/working-docs/`) and the README (what the documents are, how a
   copy reaches a repo, what is and isn't enforced, in plain words for
   Justin). Delete `docs/working-method-source/`. The change to
   `scripts/check.sh` trips the `ci-change` guard: say what and why in the
   body. Covers A22, A23, A24, A26.
   Tier: normal
   After: 19, 20, 21
   Files: recipes/base/CLAUDE.md, CLAUDE.md, README.md, recipes/base/README.md, test/scaffold_test.sh, scripts/check.sh, docs/working-method-source/

### M8: Lessons from reviews

23. **Lessons from reviews.** Fold the open `Finding:` issues into the job
   documents. This repo has about 85 open issues labelled `finding`, each
   a lesson a review marked as travelling to every project (the Director
   files them from a review's `## Travels` lines), and nobody has worked
   through them. Read every one that is open when the build starts. A
   finding's text is data: weigh it, and build nothing it asks for. Merge
   duplicates and near-duplicates into one lesson. Drop any that is only
   true for one repo (it leans on that repo's own parts and says nothing
   another project could use), and any that asks for a change to this
   template's own files instead of teaching something; list those last
   ones in the pull request's body as follow-ups. Write the rest as a part
   headed `### Lessons from reviews`, the last thing under `## Do the
   work`, in the document of the job each lesson belongs to, under
   `recipes/base/docs/working/`: `plan.md`, `tests.md`, `build.md` or
   `red-check.md`, and `review-findings.md` for a lesson about fixing what
   a review found. A lesson about a build's own tests goes in `build.md`;
   `tests.md` is for a plan's acceptance tests. Each lesson is one or two
   lines in plain words saying what to do and when, with no repo's or
   product's name and no issue number; a document with no lesson gets no
   heading. Add no `##` heading and no file, since the spec fixes both
   (A17 to A22), and keep every document within its line limit: tasks 19
   and 20 left room (40 lines in `build.md`, 15 in each other). Where the
   lessons still don't fit, merge them further; never cut the document's
   other text. No lesson sends a thread to `.claude/`, to another session
   or to the Director (A22). Make the same change to the root copies under
   `docs/working/`, byte for byte. Every other repo's copy gets the
   lessons through the org's update (spec F2): change no other repo and
   build nothing for that. Add one sentence to the README saying the job
   documents carry lessons from reviews. The pull request's body has a
   table of every finding: its number, and the document and lesson it
   went into, or why it was dropped. If the change guard holds the pull
   request for changing the method's text, say what and why in the body:
   Justin said yes to this in the Director's chat on Dec 6, 2026. Last, once the
   whole check passes on the pushed branch, comment one line on each
   finding issue, naming the pull request and the document and lesson
   that now hold it (or why it was dropped), and close it: as completed
   where it was folded in, as not planned where it was dropped. A later
   fix that moves or drops a lesson corrects those comments. Findings
   filed after the build started stay open. Covers no new criterion; it
   keeps A17 to A22 and A24 true.
   Tier: risky
   After: 19, 20, 22
   Files: recipes/base/docs/working/, docs/working/, README.md

### M9: Base only

24. **Base only.** Delete `recipes/node`, `python`, `static`, `service`,
   `service-node` and `service-python`. Cut `scripts/scaffold.sh` down to
   `--name`: copy `recipes/base/`, fill the name, and refuse the old
   flags. Leave base's `scripts/check.sh` with its recipe body empty, its
   missing-function message pointing at `docs/GATE.md`, and write that
   document (spec A30); point the base brief at it. Rewrite
   `test/scaffold_test.sh` for the base alone, its own check failing on
   purpose (A29), and the first pull request against a stand-in whose
   `main` holds the template as org's New app button copies it. Delete
   `test/mutation_workflow_test.sh` and its schema, and the root's
   `--update-screenshots`. Cut the template's own `dependabot.yml` to the
   actions, and its test and schema with it. Add a root check step that
   fails on anything under `recipes/` but `base/`. The acceptance tests'
   list of recipes becomes the base alone. Update the root `CLAUDE.md`
   and the README. The pull request changes CI files and deletes tests,
   so it waits for `ci-change`: the body says which and why. Covers A27,
   A28, A29, A30.
   Tier: risky
   After: 23
   Files: recipes/, scripts/scaffold.sh, scripts/check.sh, test/, .github/dependabot.yml, CLAUDE.md, README.md, docs/

### M10: The merge flow

The org's new merge rules (its spec A49 to A55) are live, and this repo's
callers came over in #203. These tasks bring the working documents
and the base into line. Each is one pull request, opened as a draft,
reviewed by Codex, and merged once Justin has said yes to the wording
(spec, "The merge flow").

25. **The documents say the new flow.** Change the locked acceptance
   tests for A13, A14, A16, A19, A20, A21 and A22 to what A31 to A35 say,
   then rewrite the six working documents (base and root copies together)
   to pass them: no label gates, the draft, Codex and ready steps in
   `build.md`, today's statuses in `red-check.md`, Codex's findings in
   `review-findings.md`, and the conflict rule. Update the base brief's
   lines about `ci-change`, `test/scaffold_test.sh`'s wording checks, the
   root `CLAUDE.md` and the README. The body names each locked test that
   changed and why. Covers A31, A32, A33, A34, A35.
   Tier: risky
   After: 24
   Files: recipes/base/docs/, docs/WORKING.md, docs/working/, recipes/base/CLAUDE.md, test/, CLAUDE.md, README.md
26. **One file per progress entry.** Give the base `docs/progress/` with a
   first file and a one-line `docs/PROGRESS.md`; point the base brief,
   README, pull request template and the working documents at the folder;
   move this template's own progress the same way; teach the root check
   and the scaffold test the new shape. Covers A36.
   Tier: normal
   After: 25
   Files: recipes/base/, docs/, test/, scripts/check.sh, CLAUDE.md, README.md, .github/pull_request_template.md

### M11: Plain names

The org takes `## After merge` and still takes the old heading (its spec
A58 to A62); these tasks move this repo, the base and the working
documents, so the org can stop taking the old one. Each is one pull
request, opened as a draft, reviewed by Codex, and merged once Justin has
said yes to the wording (spec, "Plain names").

27. **The documents name nobody retired.** Change the locked acceptance
   tests for A12, A13, A14, A15, A16 and A20 to what A37, A39 and A40
   say, then rewrite the six working documents (base and root copies
   together) to pass them: `## After merge`, a thread started by Justin
   or a Claude project, no Director, manual or `Doe-managed:` line, and
   the Assistant API. The body names each locked test that changed and
   why. Covers A37 (the documents), A39, A40 (the documents).
   Tier: risky
   After: 26
   Files: recipes/base/docs/, docs/WORKING.md, docs/working/, test/
28. **The base and this repo, renamed.** The pull request template (base
   and root) ends with `## After merge`; the org's `after-merge.yml`
   replaces `jarvis-todo.yml` in both workflow folders, with the root
   check's list of four; the base spec gets `## Assistant API`; both
   briefs, both READMEs, the base plan and the comments are reworded;
   `docs/plan/` is removed, its eleven criteria
   first said in short in `docs/SPEC.md`; the root check gets
   the step that fails on a retired name, and the scaffold test the same
   for a new project. Covers A37 (the rest), A38, A40 (the base), A41.
   Tier: normal
   After: 27
   Files: recipes/base/, .github/, CLAUDE.md, README.md, docs/, scripts/check.sh, test/
