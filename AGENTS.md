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

- **Phase 0 verification complete (2026-12-19); awaiting Nick's sign-off to start Phase 1.**
  Nothing is built; no app code or scaffolding exists yet.
- Repo https://github.com/nickweseman/dynamic_handwriting_boxes is **public** (confirmed 2026-12-19:
  no personal data in repo, keeps OFL font bundling clean). Branch **`master`** is the only and
  default branch (`main` deleted).
- **Phase 0 Speech & Read-Back spike (2026-12-19, Nick's Windows 11 PC, Edge `159.0.0.0`, throwaway
  local page at `localhost`, not committed):**
  - `SpeechRecognition` works and returns final results (`conf=1.00`, no errors — silent no-op did
    not occur), **but** returns **0 interim results**, endpoints aggressively (~0.5–1 s after
    `speechstart`, committing only the first word of a sentence), and `continuous=true` did not
    help.
  - **Mic isolation test:** Windows voice typing (`Win+H`) transcribed a full test sentence
    flawlessly on the same microphone, isolating the truncation to Edge's endpointing rather than
    the mic.
  - **Watchdog timing fix:** timing 4 s from mic click false-fired when speech began at `+3.46 s`
    (watchdog fired at `+4.02 s`, final result arrived at `+4.11 s`). Spec updated: arm watchdog
    from `speechend` (~4 s) plus a ~15 s no-speech timeout from `audiostart`.
  - **Phase 2 implications:** interim results are a bonus, not an assumption; Phase 2 emulates
    continuous listening in Edge by auto-restarting on `end` while listening mode is on (with
    restart guards), appending each final chunk. Windows voice typing (`Win+H`) is a verified
    dictation path to note in parent settings.
  - **Read-back (`speechSynthesis`):** healthy — 325 total voices, 50 English (3 local, 47 cloud;
    Microsoft David tested).
  - **Not verified in Phase 0:** iPad Safari speech/TTS (deferred to Phase 3 per plan).
- **Phase 0 Font verification & glyph audit (2026-12-19):**
  - **Andika v7.000** (`silnrsi/font-andika`) and **Dot Trail v1.000**
    (`casper.tw/free-fonts/dot-trail/`) both verified **SIL OFL 1.1** directly from their upstream
    `OFL.txt` files — safe to bundle unmodified with license files in this public repo.
  - Full visual glyph-by-glyph audit (`a–z`, `A–Z`, `0–9`, punctuation) passed for both fonts and
    was accepted by Nick: single-story `a`/`g`, unambiguous `I`/`l`/`1`, zero malformed glyphs in
    Dot Trail (no light-gray Andika fallback needed).
  - **Phase 1 geometry notes:** Dot Trail renders ~75–80% as tall as Andika at equal CSS
    `font-size` (size trace font independently to match physical inch boxes); capital `J` sits on
    the baseline in both fonts and is classified **Tall** (not Full/descender).
- **Phase 0 approved defaults & decisions (Nick, 2026-12-19):**
  - **Devices:** PC first (Edge on Windows 11), iPad later; iPad-ready constraints in `SPEC.md`
    bind all v1 code; real-iPad verification is Phase 3.
  - **Printer:** OS print dialog only; no printer-specific code or config.
  - **Box size default:** Large (`0.50 in` x-height); adjust after first real print at Phase 1 exit.
  - **School letter style:** print (not cursive), single-story `a`/`g` target.
  - **Default mode:** **Trace → Copy** repeat (changed from single Copy).
  - **Name/date header:** off by default (clean sheet).
  - **Hosting:** static build from Nick's always-on PC behind Cloudflare Tunnel + Cloudflare Access
    at **`boxes.nickweseman.com`** (same pattern as Body Tracker; no public static host). Teacher/OT
    access later via Cloudflare Access if needed.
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
  - `src/fonts/`: bundled Andika v7.000 + Dot Trail v1.000 with their `OFL.txt` license files
    (verified in Phase 0).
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
  Arm from `speechend` (~4 s with no result/error → stop, explain plainly, highlight typing) plus
  a ~15 s no-speech timeout from `audiostart` — never time from the mic tap. Verify on Nick's real
  devices after any speech-code change.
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
- Hosting (Phase 2, approved 2026-12-19): static build served from the always-on PC behind
  Cloudflare Tunnel + Cloudflare Access at **`boxes.nickweseman.com`**, mirroring Body Tracker.
  HTTPS is mandatory (mic access requires a secure context); `localhost` is fine for development.
- Timezone America/Chicago for any date shown to the user (e.g. the optional name/date header).

## Decided: do not raise again

- **Public static host (Cloudflare Pages / GitHub Pages)** — declined 2026-12-19; hosting is
  `boxes.nickweseman.com` from the home PC behind Cloudflare Tunnel + Cloudflare Access.
- **Printer-specific app configuration** — declined 2026-12-19; printer selection is always the OS
  print dialog.
