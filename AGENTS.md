# AGENTS.md

Dynamic Handwriting Boxes: a small static web app (PWA) that turns a spoken or typed sentence into a
printable handwriting sheet of shaped letter boxes — tall boxes for capitals/ascenders, short boxes
for x-height letters, below-baseline boxes for descenders — as dysgraphia support for Nick's 7-year-old son (2nd grade; keep his name out of this public repo).
He speaks, sees his exact words, the boxes generate immediately, and he prints. Modeled on the
letter-box copy/trace cards at createprintables.com, extended to his own sentences.

The spec is `SPEC.md`: read all of it before starting work, and record approved deviations there
(SPEC.md → "Approved decisions"). The work goes in phases (SPEC.md → Phases); do one phase at a time
and stop for Nick's sign-off at each exit criterion. **`CLAUDE.md` is a single line (`@AGENTS.md`)
and nothing else, ever.** All project state, status, decisions, and change history go in this file,
updated in the same commit as the work they describe. If it changed and it is not recorded here, it
did not happen.

## Status (as of 2026-12-19)

- **Spec drafted and approved for push 2026-12-19. Nothing is built; no app code exists.**
  Implementation starts only on Nick's explicit go-ahead.
- Repo https://github.com/nickweseman/dynamic_handwriting_boxes is **public**. `SPEC.md`,
  `AGENTS.md`, and `CLAUDE.md` were pushed to branch **`master`** as `a92f628` on 2026-12-19
  (Nick confirmed `master` over `main` that day; the push provider also created a generated
  `README.md` in an initial commit `b3f4a25`). GitHub's default-branch setting may still say
  `main` — switch it to `master` in repo settings; there is no `main` branch with content.
- Phase 0 (verify speech in Edge on Nick's PC, verify font licenses/letterforms, answer blocking
  open questions in SPEC.md) has not started.
- **Devices (Nick, Dec 19, 2026): PC first, iPad later.** v1 is built/verified on the Windows PC
  in Edge; an iPad version is explicitly wanted, so iPad-ready constraints in SPEC.md (responsive
  layout, touch-first, no Edge-only core APIs, AirPrint-compatible print, PWA-ready) bind all v1
  code. Real-iPad verification is Phase 3.
- A throwaway in-chat prototype of the box shapes was shown to Nick on 2026-12-19 to validate the
  concept (Trace/Copy/Boxes-only modes, size slider). It is not code to reuse; the real layout
  engine is built fresh in Phase 1 to the spec's geometry.

## Layout (planned; update as it becomes real)

- `SPEC.md`: the spec. `AGENTS.md`: this file — status, rules, environment, change history.
  `CLAUDE.md`: one line, `@AGENTS.md`.
- Single Vite app at repo root (no monorepo, no backend):
  - `src/engine/`: pure TypeScript box/layout engine — character classification, geometry, line
    breaking, pagination. No DOM, no React. This is the tested core; keep it that way.
  - `src/components/`: React UI (mic/transcript, controls, settings drawer, SVG page preview).
  - `src/lib/`: speech recognition wrapper + watchdog, speech synthesis, localStorage persistence.
  - `src/fonts/`: bundled Andika + Dot Trail with their license files (verify in Phase 0).
  - `tests/`: engine unit tests (classification table exhaustive, wrapping, pagination, golden
    layouts for the SPEC.md acceptance examples).
- Build output is static files only. No server process, no database, no `.env` secrets expected;
  if that ever changes, stop and ask Nick first.

## Rules from the spec (do not regress)

- **His words verbatim.** Never autocorrect, rewrite, or silently alter the transcript or typed
  text. Case transforms apply to the sheet only and never overwrite the stored text.
- **Box size is physical.** All geometry derives from x-height in inches; preview and print are the
  same inch-unit SVG. Box size never auto-shrinks to fit a word or page. The calibration page
  (1-inch square) must stay accurate; if print scaling breaks, that is a release-blocking bug.
- **Words never split across lines** except a single word wider than the page, which splits at a
  box boundary with a continuation mark and a UI warning.
- **One tall height.** Classification table in SPEC.md is exhaustive and tested; no per-letter
  height exceptions beyond it. `i`/`j` dots do not grow the box.
- **Typing/paste is first-class.** Speech is an input method, not a dependency. The app must be
  fully usable with the mic broken, denied, or absent, on every target browser.
- **Speech watchdog:** constructor existing ≠ speech working (Edge has silently no-opped before).
  No result/error within 4 s of starting → stop, explain plainly, highlight typing. Verify on
  Nick's real devices in Phase 0 and after any speech-code change.
- **No backend, accounts, analytics, or tracking in v1.** Settings/text in `localStorage` only.
  The parent settings state plainly that browser speech recognition audio is processed by the
  browser vendor (Google/Microsoft/Apple), not by this app.
- **Grayscale-safe print.** Every cue works in black-and-white; color is decoration only. No app
  branding, URL footer, or page numbers on the printed sheet by default.
- **Fonts ship with licenses.** Only OFL/equivalent fonts are bundled (Andika, Dot Trail are the
  candidates). No KG Fonts or other personal/classroom-use-only fonts in this public repo.
- **Public repo safety.** Never commit the child's name, school, grade, sentences, photos, or
  recordings, in code, fixtures, screenshots, or commit messages. Test sentences are invented and
  generic. No secrets exist in this project; if one appears, it does not go in git.

## Working rules

- Ask before deviating from what Nick asked for in the current phase. Discussion is not
  authorization; inferred features are proposed as options first, never built or specced as
  requirements on your own initiative.
- One phase at a time; stop at each phase's exit criteria for Nick's sign-off. Do not pull
  Phase 4/5 items (library, lists, fading extras, stylus) forward without his explicit ask.
- **Every change updates this file's Status section in the same commit.** Record what was built,
  what was verified and how (device, browser, physical ruler measurement for print), known gaps,
  and decisions with dates. Approved spec deviations also go in SPEC.md → "Approved decisions".
- **Before calling work done:** tests, typecheck, and build all pass. Engine changes need tests.
  Print changes need a physical print check or an explicit note that Nick still needs to measure.
  Speech changes need a real-device check or an explicit note of what was not verified — never
  claim a browser/device works from feature detection alone.
- Write files with the editor tools, not Python (Python on Windows writes CRLF; repo is LF).
- Git: branch `master` (Nick, Dec 19, 2026), remote `origin`. Commit and push
  finished, tested work in batches; do not push half a phase without saying so here.

## Environment

- Nick's browser is **Microsoft Edge on his Windows 11 PC** — the v1 target. Warn him before any
  browser-task download (save prompt + local Downloads copy). iPad Safari is the planned second
  device (Phase 3 verification); in-app mic there is unproven until then, and the OS dictation
  keyboard is the reliable path. iPhone is not a target.
- Node.js on the PC (see calorie_tracker's AGENTS.md for the install path quirks if `node` is
  missing in a shell). No Docker, no database, no Python needed for this project.
- Hosting (Phase 2, pending Nick's Phase 0 choice): static build via Cloudflare Tunnel from the
  always-on PC on a `nickweseman.com` subdomain behind Cloudflare Access, mirroring Body Tracker —
  or a public static host if Nick prefers. HTTPS is mandatory (mic access requires a secure
  context); `localhost` is fine for development.
- Timezone America/Chicago for any date shown to the user (e.g. the optional name/date header).

## Decided: do not raise again

- Nothing yet. Items Nick declines get recorded here with the date so they are not re-pitched.
