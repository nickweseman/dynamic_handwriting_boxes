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

- **Phase 1 implementation complete (2026-12-19); awaiting Nick's physical print verification &
  sign-off before Phase 2.**
- Repo https://github.com/nickweseman/dynamic_handwriting_boxes is **public** (confirmed 2026-12-19:
  no personal data in repo, keeps OFL font bundling clean). Branch **`master`** is the only and
  default branch (`main` deleted).

### Phase 1 — What was built (files & modules)

- **Root config & tooling:** `package.json` (React 19, Vite 6, Tailwind CSS 4 via `@tailwindcss/vite`,
  TypeScript 5.8, Vitest 3), `tsconfig.json`, `vite.config.ts`, `index.html`, `.gitignore`.
  Scripts: `npm run dev`, `npm run build` (`tsc --noEmit && vite build`), `npm run preview`,
  `npm run typecheck`, `npm test`.
- **PWA shell & safe areas:** `public/manifest.webmanifest`, `public/icon.svg`, Apple standalone /
  theme-color meta tags in `index.html`, and `env(safe-area-inset-*)` helpers in `src/index.css`.
- **Bundled OFL fonts (`src/fonts/`):** `Andika-Regular.woff2` + `Andika-Bold.woff2` +
  `Andika-OFL.txt` (Andika v7.000, SIL OFL 1.1) and `DotTrail-Regular.woff2` + `DotTrail-OFL.txt`
  (Dot Trail v1.000, SIL OFL 1.1). Loaded via local `@font-face` in `src/index.css`; zero runtime
  CDN dependency.
- **Pure TypeScript box/layout engine (`src/engine/` — zero DOM, zero React):**
  - `src/engine/types.ts`: `CharClass`, `RowMode`, `CaseTransform`, `PageOrientation`, versioned
    `SheetSettings` (`version: 1`), `Sheet` (Phase 4-ready), `DocumentLayout`, `SIZE_PRESETS`,
    `REPEAT_PRESETS`, `DEFAULT_SETTINGS` (`rowModes: ['trace', 'copy']`, `xHeightIn: 0.40` Medium,
    `showHeader: false`, `showBaseline: true`, `showStartMarker: true`).
  - `src/engine/classify.ts`: exhaustive `SPEC.md` character table (capital `J` = `tall`), NFD
    accent base-letter lookup, `Intl.Segmenter` grapheme segmentation, emoji → `symbol` with
    `omitTraceGlyph: true`; never drops characters silently.
  - `src/engine/widths.ts`: single-module width multipliers (`m w M W` = `1.25`, default = `0.82`,
    `r` = `0.62`, narrow `i j l t f I . , ; : ! ? '` = `0.48`).
  - `src/engine/caseTransform.ts`: sheet-only case transforms (`as-typed`, `lowercase`,
    `sentence-case`) that never mutate stored text.
  - `src/engine/layout.ts`: inch-unit geometry derived strictly from `xHeightIn` (`H`), shared
    adjacent box edges, sentence gap (`+0.4 × H` after `. ! ?`), paragraph breaks (`+0.45 × H`),
    orphan control (keeps paragraph lines 1 & 2 together when both fit a fresh page), oversized-word
    splitting at box boundaries with continuation mark + `LayoutWarning` (never shrinks `H`), exact
    US Letter portrait (`8.5 × 11 in`) / landscape (`11 × 8.5 in`) pagination, and left start-marker
    gutter (`Math.max(0.18, 0.36 * H)`).
  - `src/engine/index.ts`: barrel export.
- **SVG sheet & calibration (`src/components/`):**
  - `src/components/SheetSvg.tsx`: inch-unit `<svg width="...in" height="...in" viewBox="0 0 816 1056">`
    (`SVG_UNITS_PER_INCH = 96`) shared identically between screen preview and `@media print`. Sizes
    Dot Trail independently (`TRACE_FONT_SIZE_MULT = 1.85`, `#333333`) and Andika Bold model words
    (`MODEL_FONT_SIZE_MULT = 1.05`, `fontWeight={700}`, pure `#000000`). Grayscale-safe cues (pure
    `#000000` boxes, dashed baseline, filled black start dot); non-printing `.no-print`
    press-and-hold Peek overlay in Boxes-only mode.
  - `src/components/CalibrationSvg.tsx`: US Letter calibration page (`viewBox="0 0 816 1056"`,
    `width="8.5in" height="11in"`) with exact `1.000 × 1.000 in` square, `6.000 in` ruler
    (1/4-inch ticks), Edge print-dialog Scale wording (`Actual size`, not `Fit to printable area`),
    and live Trace → Copy sample row at current `xHeightIn`.
  - `src/components/SettingsDrawer.tsx`: slide-over parent settings drawer (box size presets +
    0.25–0.70 in slider, 1–3 repeat rows + presets, orientation, margins, border weight, word/line
    gaps, model word size, baseline/start-marker/header toggles + title, case transform, plain
    speech/privacy + `Win+H` note, reset to defaults).
- **UI & persistence:**
  - `src/App.tsx`, `src/main.tsx`, `src/index.css`: one-screen responsive UI, theme-ready CSS
    variables in `:root` (no hardcoded palette in components, no themes built yet), plain textarea
    with `autoCorrect/autoComplete/autoCapitalize/spellCheck` disabled, Clear with confirm (≥40 chars)
    + Undo Clear, quick mode & physical size buttons, sticky Print + Calibration buttons, dedicated
    `.print-only` container with dynamic `@page { size: ...; margin: 0; }` restored on `afterprint`.
  - `src/lib/storage.ts`: versioned `localStorage` persistence (`dhb:v1:sheet`, `{ version: 1, sheet }`)
    with input clamping/sanitization; export-ready JSON shape for Phase 4.
- **Unit tests (`tests/`):** `tests/classify.test.ts` (13 tests) and `tests/layout.test.ts` (13 tests)
  covering exhaustive classification, width table, geometry, pagination, case transforms, and all 6
  `SPEC.md` acceptance examples.

### Phase 1 — Decisions made & why

- **Theme-ready CSS variables (Nick, 2026-12-19):** All UI colors and fonts route through `:root`
  CSS variables in `src/index.css` with no themes built yet, so a future theme layer is a clean
  token swap rather than a retrofit.
- **Independent trace font multiplier (`TRACE_FONT_SIZE_MULT = 1.85`):** Initial `2.15` caused Dot
  Trail glyphs to touch box borders in visual inspection; `1.85` gives crisp interior breathing room
  while keeping `i`/`j` dots above the x-height box per spec.
- **Start-marker gutter inside printable area (`Math.max(0.18, 0.36 * H)`):** Keeps the filled left
  start dot cleanly separated from the first box border and safe from printer hardware unprintable
  margins even at `0.40 in` margin.
- **Print target switching (`printTarget` + `afterprint`):** Same inch-unit SVG renders for screen
  and print; clicking Print or Print Calibration updates `@page` size and `.print-only` before
  invoking `window.print()` (OS print dialog only, no printer-specific config).
- **Print dialog Scale wording (Nick, 2026-12-19):** Edge's print dialog Scale options are
  "Fit to printable area", "Actual size", and custom % (no "Fit to page" / "Shrink to fit").
  Updated `src/components/CalibrationSvg.tsx`, `SPEC.md`, and `AGENTS.md` to instruct setting
  Scale to **Actual size** (not Fit to printable area).
- **Copy-mode pale/invisible print fix (2026-12-19):**
  - *First attempt (`db8e6be`):* scaled SVG `viewBox` to `SVG_UNITS_PER_INCH = 96` (`816 × 1056`
    while keeping `width="8.5in" height="11in"`), bundled `Andika-Bold.woff2` (`font-weight: 700`),
    switched boxes/model words/start dots from `#111111` to `#000000`, and added
    `print-color-adjust: exact`.
  - *Failure in Nick's Edge print preview:* ONLY the `#000000` elements (boxes, Copy-mode model
    words, start dots) became completely invisible, while `#333333` trace dots rendered faint and
    `#888888` dashed baselines stayed visible. Stale serving on `4174` was ruled out, and headless
    Chrome `--print-to-pdf` of `db8e6be` rendered all `#000000` elements solid jet-black — proving
    no print-media bug in the 96-unit SVG refactor.
  - *True root cause:* color inversion in Edge (`#000000 → #ffffff` invisible on white paper;
    earlier `#111111 → #eeeeee` pale/illegible; `#333333 → #cccccc` faint; `#888888 → #777777`
    visible) from Edge Auto Dark Mode, a dark-mode extension (e.g. Dark Reader), or Windows Forced
    Colors.
  - *Fix:* added `<meta name="color-scheme" content="light only" />` and
    `<meta name="darkreader-lock" />` in `index.html`, plus `color-scheme: light only !important;
    forced-color-adjust: none !important; filter: none !important;` on `.preview-svg` and `@media
    print` in `src/index.css`. Also added a non-printing screen footer build marker
    (`Build <sha> · <time> CT` via `vite.config.ts` `__BUILD_INFO__` + `src/vite-env.d.ts`) to
    prevent stale-build ambiguity permanently.
- **Default box size changed from Large (`0.50 in`) to Medium (`0.40 in`) (Nick, 2026-12-19):**
  Physical print showed calibration square exact at `1.00 × 1.00 in`, but Large (`0.50 in`) felt
  too big on paper and spilled a short paragraph onto 2 sheets. Updated `DEFAULT_SETTINGS.xHeightIn`
  to `0.40`; all 4 presets (`XL 0.60`, `L 0.50`, `M 0.40`, `S 0.32`) remain available. Existing
  `localStorage` keeps its last selected size; fresh installs and "Reset all settings to defaults"
  use Medium (`0.40 in`).

### Phase 1 — Verification & known gaps

- **Verified (2026-12-19):**
  - `npm test`: **26/26 passed** (`tests/classify.test.ts`, `tests/layout.test.ts`).
  - `npm run typecheck`: `tsc --noEmit` passed with 0 errors.
  - `npm run build`: Vite production build passed (`dist/assets/Andika-Regular-*.woff2` 295.74 kB,
    `dist/assets/Andika-Bold-*.woff2` 299.54 kB, `dist/assets/DotTrail-Regular-*.woff2` 15.36 kB).
  - **Physical print (Nick, Windows 11 PC, Microsoft Edge):** calibration square measured **exact
    `1.00 × 1.00 in`** with Scale = `Actual size` — physical print scaling pipeline verified.
  - Browser verification against `vite preview` (`http://127.0.0.1:4174/`): 0 console/page errors;
    all three WOFF2 fonts (`Andika-Regular`, `Andika-Bold`, `DotTrail-Regular`) loaded HTTP 200;
    SVG confirmed `width="8.5in" height="11in" viewBox="0 0 816 1056"` with Copy-mode model words
    at `font-size="40.32"`, `font-weight="700"`, `fill="#000000"` and Trace glyphs at `71.04` in
    `#333333` at Medium (`0.40 in`); **iPad Portrait (`768×1024`)** and **iPad Landscape
    (`1024×768`)** confirmed zero horizontal scroll (`scrollWidth <= innerWidth`), clean Settings
    drawer, and all primary interactive buttons `>= 48 × 48 CSS px`.
  - **Print-to-PDF verification (headless Chrome `--print-to-pdf` against `http://127.0.0.1:4174/`):**
    rasterized Page 1 PDF inspected directly — confirmed solid jet-black boxes (`#000000`), solid
    jet-black `Andika Bold` Copy-mode model words, solid jet-black start dots, crisp `#333333`
    `Dot Trail` trace dots, crisp `#888888` dashed baselines, and zero app chrome/footer in PDF.
- **NOT yet verified (remaining Phase 1 exit step — Nick to confirm):**
  - Re-check Edge print preview on Windows 11 PC (confirming the new `Build <sha>` footer first)
    to verify boxes, Copy-mode model words, and start dots are solid black (and if any dark-mode
    extension ignores `<meta name="darkreader-lock">`, disable it for this site), then reprint at
    Medium (`0.40 in`) and confirm his son writing in the boxes → Phase 1 sign-off.
- **Known gaps (intentional for later phases):**
  - No speech recognition or `speechSynthesis` read-back yet (Phase 2).
  - No service worker / offline precaching yet (manifest/icons/safe-area are in place; offline
    caching & PWA install check come in Phase 2/3).
  - Real iPad / AirPrint verification is Phase 3.

### Where Phase 2 picks up (for a fresh session)

After Nick signs off on Phase 1 (and notes any box-size default tweak from the real print):
1. Build `src/lib/speech.ts` behind a small internal interface (`start/stop/interim/final/error`)
   implementing the Phase 0 Edge findings: arm watchdog from `speechend` (~4 s) + ~15 s no-speech
   timeout from `audiostart` (never from tap); treat interim results as a bonus; emulate continuous
   listening in Edge via guarded auto-restart on `end` appending final chunks (no restart on error,
   user stop, or tight no-speech loop).
2. Build `src/lib/tts.ts` (`speechSynthesis` read-back for full transcript + tap-a-word speaking).
3. Wire mic button (pulsing "Listening…" state, Cancel without losing text, explicit Append vs
   Replace buttons, Undo last dictation chunk) and read-back UI into `src/App.tsx` using existing
   CSS variables and `>= 48 px` touch targets.
4. Serve the static `dist/` build from Nick's always-on PC behind Cloudflare Tunnel + Cloudflare
   Access at **`https://boxes.nickweseman.com`** (HTTPS required for mic access), mirroring Body
   Tracker.
5. Verify end-to-end on Nick's Windows 11 PC in Edge: his son speaks a sentence, sees his words,
   and prints the sheet with at most one adult assist.

### Phase 0 reference summary (completed & signed off 2026-12-19)

- **Speech & Read-Back spike (Windows 11 PC, Edge `159.0.0.0`, throwaway `localhost` page):**
  `SpeechRecognition` returns final results (`conf=1.00`, no silent no-op, no errors), but 0
  interim results and aggressive endpointing (~0.5–1 s after `speechstart`; `continuous=true` did
  not help). Windows voice typing (`Win+H`) transcribed flawlessly on the same mic, isolating
  truncation to Edge endpointing. Watchdog false-fired at `+4.02 s` when speech started at `+3.46 s`
  (result arrived `+4.11 s`) → spec updated to arm from `speechend`. `speechSynthesis` healthy: 325
  total voices, 50 English (3 local, 47 cloud). iPad Safari speech/TTS deferred to Phase 3.
- **Fonts & glyph audit:** Andika v7.000 + Dot Trail v1.000 verified SIL OFL 1.1 from upstream
  `OFL.txt`; full glyph audit (`a–z`, `A–Z`, `0–9`, punctuation) passed and accepted by Nick (no
  light-gray Andika fallback needed; `J` = Tall; Dot Trail sized independently).
- **Approved defaults & hosting:** PC first / iPad-ready; OS print dialog only; Large (`0.50 in`)
  default until real print; print single-story `a`/`g`; default mode **Trace → Copy**; name/date
  header off; hosting at `boxes.nickweseman.com` via Cloudflare Tunnel + Access (teacher/OT via
  Access if needed later); public repo on `master`.

## Layout

- `SPEC.md`: the spec. `AGENTS.md`: this file — status, rules, environment, change history.
  `CLAUDE.md`: one line, `@AGENTS.md`.
- Single Vite app at repo root (no monorepo, no backend):
  - `public/`: `manifest.webmanifest`, `icon.svg`.
  - `src/engine/`: pure TypeScript box/layout engine (`types.ts`, `classify.ts`, `widths.ts`,
    `caseTransform.ts`, `layout.ts`, `index.ts`). No DOM, no React. Tested core; keep it that way.
  - `src/components/`: React UI (`SheetSvg.tsx`, `CalibrationSvg.tsx`, `SettingsDrawer.tsx`).
  - `src/lib/`: `storage.ts` (versioned `localStorage` persistence); Phase 2 adds `speech.ts` and
    `tts.ts` here.
  - `src/fonts/`: bundled `Andika-Regular.woff2`, `Andika-Bold.woff2` + `Andika-OFL.txt`, and
    `DotTrail-Regular.woff2` + `DotTrail-OFL.txt`.
  - `src/App.tsx`, `src/main.tsx`, `src/index.css` (theme-ready CSS variables + `@font-face` +
    `@media print`).
  - `tests/`: engine unit tests (`classify.test.ts`, `layout.test.ts` — 26 tests).
- Build output (`dist/`) is static files only. No server process, no database, no `.env` secrets.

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
