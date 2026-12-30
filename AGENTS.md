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
did not happen. **For every new release/push, always report the 7-char build number (`Build <sha>`)
to Nick** so he can verify the footer on `boxes.nickweseman.com` once Cloudflare Pages finishes
deploying.

## Status (as of 2026-12-30)

- **2026-12-30 World redesign delta polish — COMPLETE & LIVE (Nick, 2026-12-30; commit `0806786`, polish pass on `c201074`):**
  - Applied the 7 audit polish fixes without touching frozen print geometry (`src/engine/*`,
    `SheetSvg.tsx`, `CalibrationSvg.tsx`, `TraceGlyph.tsx`, `ModelLetters.tsx`, `printArea.ts`,
    `traceGlyphs.ts`, `speech.ts`, and `@media print` untouched):
    1. **Sticky bottom action bar** (`src/App.tsx`, `src/index.css`): always-visible bottom bar
       with all 5 fixed-color actions (`Tap to Speak!`/`Add Words` `#f97316`, `Read to Me`
       `#2563eb`, `Print My Boxes` `#16a34a`, `New Sentence` `#f1f5f9`, `Undo` `#f1f5f9`) plus
       tightened responsive height budgets so a 7-word sentence fits with **zero page scroll** at
       `1024×768`, `1366×768`, `1920×879`, and `768×1024` portrait.
    2. **One preview only** (`src/App.tsx`, `src/components/SettingsDrawer.tsx`): removed the plain
       `Paper Sheet Preview` from the kid screen; moved behind Parents → `"Show paper preview"`
       toggle (default off).
    3. **Auto-fit decorated boxes & scroll reset** (`src/components/WorldArt.tsx`, `src/index.css`):
       added `computePreviewCrop()` (screen-only `cropIn` on `SheetSvg`) so 1–2 line sentences
       auto-fit with zero inner scrollbar and zero clipped rows; longer paragraphs scroll with
       `.kid-scroll`; non-scrolling `"My Boxes"` header rail; `scrollTop = 0` reset on every
       sentence change, dice roll, world switch, and Undo.
    4. **Bigger world picture cards & dice** (`src/App.tsx`, `src/index.css`): world cards `66–68px`
       tall with `44–50px` mascot portraits, selected ring + star badge + mascot wave; `"Silly
       sentence"` dice button `58–81px` tall with `28px` icon.
    5. **Collectible sticker strip** (`src/App.tsx`, `src/components/WorldArt.tsx`): labeled
       `"Print to earn stickers!"` with printer icon; unearned stickers show soft silhouettes with
       a sparkle/`?` mystery badge while earned stickers render full color; tapping the strip sets
       mascot state to `point-print` with a callout and pulses `Print My Boxes`.
    6. **Single clear path** (`src/App.tsx`): removed the `Clear` button (`New Sentence` + `Undo`
       only; typing/paste untouched).
    7. **De-formed left card & world header** (`src/App.tsx`, `src/index.css`): removed textarea
       resize handle (`resize-none`), enlarged `1 Say it` / `2 Hear it` / `3 Print it` step badges
       (`32px`) and labels (`18px`), and replaced `"Handwriting Boxes"` in the header with the
       current world's name and mascot portrait.
  - **Files touched:** `src/App.tsx`, `src/components/WorldArt.tsx`,
    `src/components/SettingsDrawer.tsx`, `src/index.css`, `tests/previewCrop.test.ts` (new),
    `SPEC.md`, `AGENTS.md`.
  - **Print invariance verified (headless Chromium):** before (`c201074`) vs after headless
    print-to-PDF for `"Many people help me write."` with default settings matched identically at
    **21,234 bytes** (1 page, MediaBox `0 0 612 792`, `.print-only` SVG `8.5in × 11in`,
    `viewBox="0 0 816 1056"`, zero world art/stickers/action bar in `.print-only`).
  - **Verified:** `npm test` **92/92** (15 test files), `npm run typecheck`, `npm run build`, and
    headless Chromium screenshots + DOM assertions at `1024×768`, `1366×768`, `1920×879`, and
    `768×1024` portrait (`needsPageScroll: false`, `hasHorizontalOverflow: false`,
    `previewHasInnerScroll: false` on all 4), `New Sentence` → `Undo`, sticker strip tap, and
    Parents hold-to-open `"Show paper preview"` toggle. Live deploy verified on
    `https://boxes.nickweseman.com` serving **`Build 0806786`** (replaced `c201074`). Not yet
    verified in Nick's real Edge or real iPad Safari/AirPrint.

- **2026-12-30 World redesign for Letter Boxes — APPROVED & LIVE (Nick, 2026-12-30; commits `a7d9f21`, `c201074`; supersedes old 4-theme spec):**
  - Replaced the 4 palette-only themes (`Ocean`/`Space`/`Dino`/`Sunshine`) with **4 original
    interactive Worlds** (inline SVG/CSS only, zero external assets, zero new dependencies, no IP):
    - **Dino Dig (`dino`, default):** jungle/volcano scene strip, baby triceratops mascot, speckled
      eggs + footprint trail box frame, hop + leaves burst print celebration, 6 dino stickers.
    - **Space Mission (`space`):** starfield/ringed-planet scene, round robot mascot, planet window
      + rivets box frame, launching rocket celebration, 6 space stickers.
    - **Ocean Dive (`ocean`):** waves/coral/bubbles scene, octopus mascot (`transform-origin: center
      center` so spin stays centered in strip), glossy bubble box frame, bubble burst + spin
      celebration, 6 ocean stickers.
    - **Builder Blocks (`builder`):** blocky hills scene, block-bot mascot, studded building-block
      box frame, stacking block tower celebration, 6 builder stickers. Saved `sunshine` in
      `dhb:v1:theme` migrates automatically to `builder`.
  - **Fixed button colors in every world** (`src/index.css` `:root` only, never overridden per
    world): Speak `#f97316`, Read to Me `#2563eb`, Print `#16a34a`, New Sentence `#f1f5f9`.
  - **Mascot states & delight loop** (`src/components/WorldArt.tsx`, `src/lib/sillySentences.ts`,
    `src/lib/stickers.ts`, `src/lib/sounds.ts`):
    - Mascot poses for `idle` (pointing at mic), `listening` (perked up/leaning in), `landed`
      (cheering + staggered ~80ms chip pop-in + 1 star per word), `reading` (talking mouth +
      karaoke word-chip highlight with `onboundary` in `src/lib/tts.ts` + 360ms timed sequential
      fallback), `printing` (world celebration + sticker earned), and `reacting` (wave/spin on
      world switch).
    - **Silly-Sentence Dice:** 28 short decodable original sentences in a non-repeating shuffled
      deck (`createSentenceDeck`), no auto-mic or auto-read.
    - **Stickers:** 24 original inline SVG stickers (6/world), persisted in `dhb:v1:stickers`,
      awarded once per unique normalized `sentence + world` on print invocation, resettable in
      Parents.
    - **Sound effects** (`src/lib/sounds.ts`, Web Audio API synth, `dhb:v1:sound`, toggled in
      Parents) and full `prefers-reduced-motion: reduce` support.
  - **Picture-first 1-2-3 layout & Parents gate** (`src/App.tsx`, `src/components/HoldToOpenButton.tsx`,
    `src/components/SettingsDrawer.tsx`, `src/components/Icons.tsx`, `src/lib/storage.ts`):
    - Fresh load always starts empty (`Tap to Speak!`, no pre-filled sentence; settings, world,
      stickers, and sound persist across loads; `dhb:v1:sheet` JSON format preserved).
    - Landscape (`>= 1024px`) puts controls left and decorated letter boxes immediately right above
      the fold (`y = 201..533 px` at `1024×768`); portrait (`768×1024`) stacks cleanly with zero
      horizontal overflow and all 17 visible buttons `>= 44×44 px`.
    - `"New Sentence"` clears to empty with Undo available and never starts listening; bottom row
      slots stay fixed (`New Sentence`, `Undo`, `Clear`).
    - Parents button requires a `1.5s` hold (pointer or keyboard `Enter`/`Space`) with a visible
      progress ring; `Build <sha>` lives inside the Parents drawer only.
  - **Files created/modified in `a7d9f21`:**
    - Created: `src/components/WorldArt.tsx`, `src/components/HoldToOpenButton.tsx`,
      `src/lib/sillySentences.ts`, `src/lib/stickers.ts`, `src/lib/sounds.ts`,
      `tests/sillySentences.test.ts`, `tests/stickers.test.ts`, `tests/sounds.test.ts`.
    - Modified: `src/App.tsx`, `src/index.css`, `src/components/SettingsDrawer.tsx`,
      `src/components/Icons.tsx`, `src/lib/themes.ts`, `src/lib/storage.ts`, `src/lib/tts.ts`,
      `tests/themes.test.ts`, `tests/storage.test.ts`, `SPEC.md`, `AGENTS.md`.
    - Untouched (frozen): `src/engine/*`, `src/components/SheetSvg.tsx`,
      `src/components/CalibrationSvg.tsx`, `src/components/TraceGlyph.tsx`,
      `src/components/ModelLetters.tsx`, `src/lib/printArea.ts`, `src/lib/traceGlyphs.ts`,
      `src/lib/speech.ts`, `@media print` rules.
  - **Print invariance verified (headless Chromium):** before (`062cce1`) vs after (`a7d9f21`)
    headless print-to-PDF for `"Many people help me write."` with default settings matched at
    **21,234 bytes** both before and after, 1 page, MediaBox `0 0 612 792` (exact `8.5 × 11 in`),
    `.print-only` SVG `8.5in × 11in` (`viewBox="0 0 816 1056"`), zero world art/mascots/stickers
    in `.print-only`.
  - **Verified:** `npm test` **90/90** (14 test files), `npm run typecheck`, `npm run build`,
    headless Chromium visual + DOM verification across all 4 worlds, `1024×768`, `768×1024`,
    Parents hold-to-open, fixed button hex colors, and print PDF comparison. Live deploy verified
    on `https://boxes.nickweseman.com` serving `a7d9f21` (replaced `062cce1`). Not yet verified
    in Nick's real Edge or real iPad Safari/AirPrint.

- **2026-12-30 Kid Mode redesign + 4 kid-selectable themes (superseded by World redesign above; commits `4db8d2e`, `815c3d5`, `062cce1`).**

- **2026-12-24 UI polish pass (pushed to `master`):**
  - Polished the screen UI across the main app (`src/App.tsx`), Parent Settings drawer
    (`src/components/SettingsDrawer.tsx`), Line Comparison page (`src/components/CompareCalibration.tsx`),
    and Start-Dot Chart (`src/components/StartDotChart.tsx`) without changing any box-engine, SVG
    sheet, or print/AirPrint behavior:
    - Refined theme-ready CSS variable palette in `src/index.css` (warm paper-desk canvas `#f3f2ee`,
      frosted sticky header, refined cobalt accent `#2350c4`, layered card/paper shadows, smooth
      hover/active/focus-visible transitions, custom range sliders, iOS-style toggle switches,
      recording pulse ring, and slide-in drawer animation; `index.html` and
      `public/manifest.webmanifest` theme/background colors updated to match).
    - Added cohesive SVG icon set (`src/components/Icons.tsx`) including `AppMark` (3-box motif),
      `EmptyBoxesIllustration`, and action/utility icons.
    - Upgraded Mode and Box Size controls to segmented trays (`ui-tray`), visually quieted secondary
      parent-tool links in the composer footer, added pill page badges and an illustrated empty state,
      and grouped Parent Settings into clean section cards with Escape-to-close support.
  - Verified: `npm test` **75/75**, `tsc --noEmit`, `npm run build`, and visual inspection in the
    built-in browser across desktop (`1280×900`: main app, Settings drawer, `/?compare`) and iPad
    portrait (`768×1024`, zero horizontal overflow, zero console errors).

- **2026-12-21 iPad Home Screen PWA speech fix (commit `1e87d6b`, awaiting Nick's iPad test):**
  - Reported by Nick on iPad Home Screen PWA: tapping Speak prompted for microphone permission, then
    Append/Replace flashed the red Listening button for a split second and snapped back to blue with
    no message.
  - Root causes: (1) iPadOS WebKit blocks or immediately aborts `webkitSpeechRecognition` in Home
    Screen (`display: standalone`) web apps (WebKit Bug #225298) and often aborts on
    `rec.continuous = true`; (2) `src/lib/speech.ts` previously swallowed all `onerror: 'aborted'`
    events assuming they were user Cancel/Stop, so the UI optimistically flipped red then snapped
    back to blue with no banner.
  - Fixed in `src/lib/speech.ts` (Nick approved Option 1; Option 2 — replacing Speak with a
    keyboard-mic prompt in iPad standalone mode — is deferred pending real-device test):
    1. Only suppress `onerror: 'aborted'` when the user actually stopped/cancelled
       (`cancelled || !wantListening`); browser-initiated aborts now show an error banner with the
       error code (`aborted` / `service-not-allowed` / `not-allowed`) and, on iPad standalone PWA,
       a tip pointing to the iPad keyboard mic key or Safari.
    2. Added `SpeechOptions.continuous` defaulting to `detectDictationPlatform() !== 'ipad'`
       (`false` on iPad, unchanged `true` on PC/Edge; existing `onend` restart loop handles
       continuous listening).
  - Verified: `npm test` **75/75** (added 3 tests in `tests/speech.test.ts`), `tsc --noEmit`,
    `npm run build`. Pushed to `master` (`1e87d6b`). Not yet tested on the real iPad.
- **Phase 1: CLOSED / PASS (Nick, 2026-12-19).** Physical print verified on Canon MF3010 in Edge
  at Scale = Actual size: calibration square exact `1.00 × 1.00 in`, boxes/model words/start dots
  solid black after dark-mode inversion fix (`e6c216a`), Medium (`0.40 in`) default confirmed good
  on paper.
- **Phase 2: CLOSED / PASS (Nick, 2026-12-19).** Verified end-to-end on Nick's Windows 11 PC in
  Microsoft Edge at **`https://boxes.nickweseman.com`** (live on Cloudflare Pages, public, no
  Access): footer `Build <sha>` marker verified, Nick's son spoke a sentence, his exact words
  appeared, boxes generated immediately, read-back worked, and print was clean.
- **Phase 3 (iPad enablement): APPROVED FOR NOW (Nick, 2026-12-19: "ok lets approve things for
  now").** Final code commit before approval: `49334e0`. Verified by Nick on the real iPad: Safari
  tab speech/read-back/touch/Hold to Peek, Home Screen app + offline launch, AirPrint calibration
  exactly `1.00 × 1.00 in` with 6 in ruler `6 in` on one sheet (Epson ET-2800, build `1266cac`+).
  Not separately reported before approval: a normal 1-page/2-page sheet print on the iPad, a print
  from the Home Screen app, a Model-words-Below print, and the exit run by his son. Details in
  "Phase 3 — iPad test round 1" below.
- **2026-12-20 round 2 (50% midline, wider capitals & N, multi-line comparison page — live at
  `543a291`+, awaiting Nick's paper print/review):**
  - Commits: `9247897` (50% midline, wider `N`, `/?compare`, build-number rule in `AGENTS.md`) →
    `543a291` (all capitals `A–Z` widened ~12–15% + `WIDTH_MULT_UPPER = 0.94`).
  - **50% middle dotted line:** changed both Copy/Boxes rows (`ASCENDER_MULT` `1.6 → 2.0`, so x-height
    `1.0 H` is exact 50% of `2.0 H`; `PUNCT_HIGH_BOTTOM_MULT` `1.15 → 1.55`) and Trace rows
    (`TRACE_CAP_HEIGHT_MULT = 1.40`, `TRACE_X_HEIGHT_MULT = 0.70`, exact 50%; `TUBE_OUTER_WIDTH_UNITS = 20`,
    `MODEL_GLYPH_SCALE = 0.58`, `MODEL_STROKE_UNITS = 11`). All 62 vector glyphs in `src/lib/traceGlyphs.ts`
    re-proportioned to cap `-130` / x-height `-60` / baseline `-10` / descender `+38` so uppercase,
    ascenders (`b d f h k l t`), and lowercase align cleanly with the 0% / 50% / 100% lines without
    skinny stretched capitals.
  - **Wider capitals & capital `N`:** all capitals `A–Z` widened ~12–15% (standard capitals outer
    `~92–98`, `WIDTH_MULT_UPPER = 0.94` in `src/engine/widths.ts`, `I` at `0.82`); `N` widened to
    `centerBoundsX: [-46, 46]` (outer 112 vs `M`/`W`'s 128) with `WIDTH_MULT_N = 1.10`.
  - **Multi-line comparison calibration (`/?compare`):** added `src/lib/compareLayout.ts`,
    `src/components/CompareCalibrationSvg.tsx`, `src/components/CompareCalibration.tsx`, routed in
    `src/main.tsx`, and linked as **Compare Lines** from `src/App.tsx` and `SettingsDrawer.tsx`.
    Shared short sample text (generic default `"New Warm Day"`), portrait/landscape toggle, 3
    independent line cards (show/hide, size presets + slider, mode, guide lines, trace style/dots,
    model position/size, word gap, border weight), per-line printed labels, overflow warning (never
    auto-shrinks), and iPad AirPrint crop + in-tap `window.print()`.
  - **Verified:** `npm test` **72/72** (added `tests/compareLayout.test.ts` (4), 50% midline check in
    `tests/modelGuides.test.ts`, wider-N check in `tests/traceGlyphs.test.ts`, uppercase width checks
    in `tests/classify.test.ts`), `tsc --noEmit`, `npm run build`, and built-in browser visual
    inspection of `/?compare` and `/?startdots`. Pushed to `master` for Cloudflare Pages deploy;
    not yet printed on paper.
- **2026-12-20 round: t/f/h letterforms APPROVED; site outage FIXED (Nick: "site works now").**
  Barred I, longer b/d stems, top/middle guide-line options and per-box model letters are live
  but not explicitly approved; nothing from this round printed yet. Live build `1085421`+.
  Details in "Letterform, guide-line, and model-word round" and the 2026-12-20 Gotcha below.
- **Start-dot trace letters: APPROVED (Nick, 2026-12-19, commit `f91716a`).** Replaced the Andika
  Bold outline stopgap with custom rounded-tube SVG vector glyphs (`a–z`, `A–Z`, `0–9`) in
  `src/lib/traceGlyphs.ts` and `src/components/TraceGlyph.tsx`, modeled directly on Nick's 3
  reference drawings + side-by-side width/channel/letterform refinements. Live across the whole
  app (default Trace mode on `SheetSvg`, `CalibrationSvg`, and `/?startdots`; linked directly from
  the main page utility row next to Calibration Page and from Settings; `npm test` 61/61,
  typecheck + build pass). Left-of-line start marker dots removed from sheets (`showStartMarker`
  default/sanitized off, removed from `SheetSvg` and `SettingsDrawer`, Nick 2026-12-19).

### Letterform, guide-line, and model-word round (Nick, 2026-12-20) — final state

Commits, in order: `5e40dec` (I bars, t/f wider, b/d, guide lines, model letters) → `43c6612`
(tall letters to 1.6 H, **reverted** by `f270591`) → `d23001e` (t/f "little of each") →
`f2f4372` (h) → `fbc62dd` + `1085421` (live-site cache outage fix, see Gotcha below).

- **t, f, h — APPROVED (Nick, 2026-12-20: "f and t are approved", "h is approved").**
  - t: crossbar ±27 units (was ±18); stem top at centerline -110 (outer ~1.23 H, a bit taller
    than l / capitals at 1.1 H); crossbar at centerline -66 (a bit below the x-height line -73.5).
  - f: bar -29..22 at -66; hook `M 27 -104.5 C 20 -111.5 -4 -113.5 -4 -100.5`, apex -110.
    Stem above the bar is 44 units (was 24).
  - h: stem top -110 (matches t/f); arch `M -25 -46 C -20 -70 25 -72 25 -46` (apex ~-65, was
    ~-72) for a longer stem above the arch.
  - Boxes for `t f I` moved from narrow 0.48 to default 0.82 (`src/engine/widths.ts`; SPEC
    width table updated): at 0.62 the wider t/f bars ran into their neighbours on Trace rows.
- **Built and shown to Nick, no explicit approval or objection yet:**
  - **Capital I** has top and bottom bars (±27 units), 3 start dots: stem top, top-bar left end,
    bottom-bar left end. Stem dot and top-bar dot sit close together; offered to drop one, Nick
    has not answered. Serifless `1` unchanged.
  - **b and d** bowls lowered (`M ∓25.5 -52 C … -71 … -40 C … -27`; bowl top ~0.77 H instead of
    ~0.84 H) for a longer stem above the loop; d start dot `[21.5, -57]`.
  - **Top / middle dashed guide lines** (Nick asked for "options"): `showTopLine`, `showMidLine`
    in `SheetSettings` (default off, sanitized in `storage.ts`), checkboxes "Dashed middle line
    (x-height)" and "Dashed top line (tall letters)" under Settings → "Sheet guides & header"
    (baseline label now "Dashed baseline (bottom line)"). Drawn by `GuideLines` (exported from
    `SheetSvg.tsx`, also used by `CalibrationSvg`, which always shows its baseline) using
    `guideLineHeightsIn(mode, H)` in `traceGlyphs.ts`: Copy/Boxes rows at 1.6 H / 1.0 H (box
    tops), Trace rows at 1.1 H / 0.86 H (trace letter cap/x-height). t/f/h poke slightly above the
    Trace-row top line by design.
  - **Model words line up with boxes** (Nick: Andika model text "doesn't really line up"): new
    `src/components/ModelLetters.tsx` + `modelGlyphGeometry()` in `traceGlyphs.ts`. Each Copy
    model letter is the trace vector glyph drawn as a solid stroke (`MODEL_STROKE_UNITS` 13,
    `MODEL_GLYPH_SCALE` 0.7 × the Model word size setting), centred on its own box, squeezed only to
    fit 92% of the box, shifted so the ink sits on the model baseline; Andika Bold fallback for
    punctuation (still per box). Used by `SheetSvg` and `CalibrationSvg`;
    `MODEL_FONT_SIZE_MULT` removed. Boxes-only "Hold to Peek" text unchanged (Andika).
- **Rejected — do not re-propose:** stretching trace tall letters (capitals, digits, b d f h k l t)
  to the 1.6 H tall-box height (`43c6612`; capitals became tall narrow ovals, model letters had to
  shrink). Nick: "yuck … they look awful". Trace tall letters stay at 1.1 H except t/f/h at ~1.23 H.
- **Verified:** `npm test` **67/67** (`tests/modelGuides.test.ts` 3: model letters centred and
  inside their boxes at every preset × model size, guide-line defaults/sanitize/heights;
  `tests/traceGlyphs.test.ts`: I bars + 3 dots, t/f width/height/bar, h); typecheck; build;
  built-in browser preview screenshots at M and XL. **Nothing from this round has been printed on
  paper yet.**
- Tooling note: `git revert` here rewrote working files as CRLF (`core.autocrlf=true`); they were
  normalized back to LF (index was never affected). Edit with node/editor tools, not `sed -i` on
  CRLF files.

### Phase 3 — iPad test round 1 (Nick, real iPad, 2026-12-19, build `6269fe3`)

- **A. Safari tab — PASS (all steps, as reported by Nick):** build footer, iPad dictation tip,
  in-app Speak (Replace/Append, multi-sentence), mic permission behavior, OS keyboard-mic
  dictation, Read Aloud + tap-a-word, portrait/landscape layout and Settings drawer, Hold to Peek.
  Conclusion: in-app Safari speech works on Nick's iPad, so OS dictation stays a secondary,
  always-available path (the iPad tip + settings note), not the primary one. No UI change needed.
- **B. Home Screen app — PASS (Nick's summary "worked fine"):** installed via Add to Home Screen,
  persistence, and **offline launch with Wi-Fi off: app loaded and worked, no errors.**
- **C. AirPrint — FAIL (release-blocking print bug), diagnosis in progress:** printer **Epson
  ET-2800 (Wi-Fi, AirPrint)**; it appears in the iOS printer list after a short wait (initial
  "not listed" was just discovery delay). **Print Calibration on paper: square `7/8 × 7/8 in`
  (0.875), 6 in ruler `5 5/16 in` (≈0.885)** → iOS uniformly shrinks the whole 8.5 × 11 in page by
  ~12%. Research: iOS WebKit ignores `@page size`, takes the page box from the printer's printable
  area (plus Safari's own header/footer zone), and shrinks oversized content to fit; WebKit PR
  #79178 changes iOS `@page` margin handling (ship version unknown). Not yet known whether the
  shrink is driven by page height, page width, or a fixed factor, so **diagnostic added:** hidden
  `/?printprobe` page (`src/components/PrintProbe.tsx`, routed in `src/main.tsx`) prints four
  single-page jobs, A 8.5×11, B 8.5×9, C 7.5×11, D 7.5×9.5 in, each with a 1.00 in square and a
  5 in ruler. **PrintProbe removed 2026-12-19 after the calibration passed.** Do not use
  Epson Smart Panel for calibration: it is not the browser print path being verified.
- **Probe results (Nick, Epson ET-2800, 2026-12-19, build `3f9f786`):** A 8.5×11: square 14/16 in,
  ruler 4 7/16 in, spills to page 2 · B 8.5×9: square 14/16 in, ruler 4 6.5/16 in, 1 page ·
  C 7.5×11: square 1 in, ruler 5 in, spills to page 2 · D 7.5×9.5: square 1 in, ruler 5 in,
  1 page. **Conclusion: iOS shrinks by width only (8.5 in wide → ~0.88; 7.5 in wide → 1.00);
  height never shrinks, it paginates (9.5 in fits one sheet, ~9.7 in does not).** iOS printable
  area ≈ 7.5 × 9.5 in.
- **Fix (batch 2, iPad only; not yet re-measured on paper):** `src/lib/printArea.ts` holds the
  measured area and crop math. On iPad (`detectDictationPlatform() === 'ipad'`), layout uses
  margins of at least `0.80 in` (content box 6.9 × 9.4 in) and each printed page is the content
  box + `0.05 in` stroke pad = **7.0 × 9.5 in** SVG at true inch size (`SheetSvg`/`CalibrationSvg`
  `cropIn` prop sets width/height/viewBox to the crop). Calibration prints crop
  `x 0.7, y 0.6, 7.1 × 9.5 in`. Box sizes are unchanged; only how many words fit per page (preview
  pagination matches, since layout uses the same margins). PC/Edge print output is unchanged
  (8.5 × 11 in SVG; verified via headless Edge DOM dump with PC vs iPad user agents). Settings
  drawer tells iPad users when the margin floor applies. `tests/printArea.test.ts` (4) checks the
  crops fit the measured area and every laid-out word stays inside the crop. **Known gap:**
  landscape on iPad is unmeasured (iOS landscape printable area unknown; a 9.5 in wide crop would
  likely shrink) — use portrait on iPad until tested.
- **Batch 2 re-test (Nick, 2026-12-19, build `f9f543f`):** Print Calibration came out as page 1
  plus a **blank 2nd sheet carrying only Safari's footer** → a 9.5 in tall printed page sits at
  the iOS limit. **Fix (batch 3):** `IOS_SAFE_PRINT_AREA_IN` = 7.5 × **9.3** in; iPad margin floor
  raised to **0.90 in** (content 6.7 × 9.2 in, printed crop **6.8 × 9.3 in**); calibration crop
  `x 0.7, y 0.6, 7.1 × 9.3 in` (new test: sample row at 0.70 in x-height still fits). Headless
  iPad-UA DOM dump confirms print SVG `6.8in × 9.3in`; PC still `8.5in × 11in`. Tests 49/49.
  Not yet re-printed. Safari prints its own footer (URL/page number) on iOS; CSS cannot remove it
  — it is outside the sheet, so the boxes are unaffected. Nick decided (2026-12-19): leave Safari's footer as-is.
- **Batch 3 re-test (Nick, build `e978d9c`):** Print Calibration = **1 page** (fixed). Sheet Print =
  2 sheets, only 1 non-blank. Not reproducible in Chromium (headless Edge iPad-UA PDF = 1 page),
  so iOS WebKit-specific; calibration and sheet are the same 9.3 in height, so height is not the
  cause. **Fix (batch 4, iPad only):** `.print-page--ios` (added by `App.tsx` on iPad) disables
  `break-after` and breaks with `break-before` only between pages (`.print-page--ios +
  .print-page--ios`), and clips overflow on the page div and print SVG. PC print CSS untouched.
  Not yet re-printed; also needs a 2-page sheet test on iPad to confirm breaks still work.
- **Batch 4 re-test (Nick, build `5be1ee6`):** Print Calibration **2 sheets** and sheet Print
  **2 sheets** — worse (calibration was 1 sheet at `e978d9c`). Conclusion: ~9.3 in is right at the
  iOS height limit and flips either way; the page-break guard did not help. **Fix (batch 5):**
  page-break guard reverted (`src/index.css` identical to `e978d9c`; no `.print-page--ios`).
  Printed pages on iPad now target **9.0 in tall**: new engine option
  `layoutDocument(text, settings, { marginYIn })` (`LayoutOptions`, top/bottom margin separate from
  `settings.marginIn`; default unchanged, new test in `tests/layout.test.ts`); iPad uses side margin
  ≥ `0.80 in` and top/bottom ≥ `1.05 in` → printed sheet crop **7.0 × 9.0 in**; calibration crop
  `x 0.7, y 0.6, 7.1 × 9.0 in`. Settings drawer states both iPad margins. Headless iPad-UA DOM
  dump: print SVG `7in × 9in`; PC `8.5in × 11in`. Tests 50/50. Not yet re-printed.
- **Safari "blocked from automatically printing" prompt (Nick, 2026-12-19):** every Print showed
  it and needed Allow. Cause: `triggerPrint` called `window.print()` two `requestAnimationFrame`s
  after the tap, outside iOS Safari's user-gesture window. **Fix (batch 6, iPad only):**
  `flushSync(() => setPrintTarget(target))` then `window.print()` synchronously inside the tap.
  PC/Edge keeps the double-rAF path unchanged. Not yet verified on the iPad. (The hidden
  `/?printprobe` page still uses rAF and will prompt; it is temporary.)
- **Batch 6 re-test (Nick, build `ef0dbf0`):** first Print (sheet or calibration) after a page
  load opens the print sheet with **no prompt** and prints fine. A second print right after
  another (e.g. Print Calibration then Print) still shows Safari's "blocked from automatically
  printing" alert — WebKit limiting back-to-back prints, not the gesture bug. **Decision (Nick,
  2026-12-19): accepted as-is; back-to-back calibration + sheet printing is not a normal use case,
  do not work around it.**
- **Batch 6 calibration (Nick, build `ef0dbf0`):** calibration 1 sheet, sheet Print 1 sheet (and
  more only when content needs it) — page count fixed — but **calibration square `17/16 in`
  (1.0625)**. Crop was 7.1 in wide; 7.5 / 7.1 = 1.056. **Model (fits every measurement): iOS
  scales printed content to fill a 7.5 in printable width, up or down** (8.5 in → 0.88, 7.5 in →
  1.00, 7.1 in → 1.056). **Fix (batch 7):** every iPad printed page is an SVG **exactly 7.5 in
  wide**, centered (crop x 0.5 in), **9.0 in** tall; iPad side-margin floor lowered to `0.55 in`
  (content 7.4 in inside the 7.5 in window; top/bottom floor stays `1.05 in`); calibration crop
  `x 0.5, y 0.6, 7.5 × 9.0 in`. `sheetPrintCrop(page, marginYIn)`; `printsTrueSizeOnIos()`; tests
  check every preset size × margin keeps all words/start markers inside the crop. iPad-UA DOM
  dump: print SVG `7.5in × 9in`; PC `8.5in × 11in`. The 7.5 in width is this iPad + Epson; a
  different AirPrint printer needs one calibration print (SPEC: calibration is per printer).
  Not yet re-printed.
- **Batch 7 re-test (Nick, 2026-12-19, build ≥ `f6c6daf`):** calibration square **still 17/16 in**
  at a 7.5 × 9.0 in page. So batch 7's model (scale = 7.5 / page width) is wrong: 7.1 × 9.0 and
  7.5 × 9.0 both print 17/16. **Fix (batch 8, empirical):** every iPad print SVG keeps the outer
  size that measured 17/16 (**7.06 × 9.0 in**, ≈ the `ef0dbf0` page) and draws its content at
  **16/17** (`IOS_PRINT_OUTPUT_SCALE`; `CropRectIn.outputScale`): the printed region is 7.5 ×
  9.5625 page inches (sheet: centered, `sheetPrintCrop(page)`; calibration `x 0.5, y 0.6`), so
  iOS's 17/16 should give true size. Layout margins unchanged (0.55 side / 1.05 top-bottom).
  iPad-UA DOM dump: print SVG `7.0588in × 9in`, viewBox `48 69 720 918`; PC `8.5in × 11in`.
  Tests 57/57. **Re-test PASS (Nick, 2026-12-19): calibration square 1 × 1 in, 6 in ruler 6 in —
  locked in.** (Historical note, no longer actionable:) the `/?printprobe` 7.5 in pages printed at
  1.00 (different print trigger: rAF vs in-tap); the probe page has since been removed.
- **Gotcha (Cloudflare, found 2026-12-19):** on `boxes.nickweseman.com`, `/sw.js` comes back with
  `Cache-Control: max-age=14400` (the zone's Browser Cache TTL overrides `public/_headers`), while
  `dynamic-handwriting-boxes.pages.dev/sw.js` correctly sends `no-cache`. Low impact: navigations
  are network-first and browsers check `sw.js` bypassing the HTTP cache by default. Optional fix
  for Nick: Cloudflare zone → Caching → Configuration → Browser Cache TTL = "Respect Existing
  Headers". Not changed by the agent.
- **Outage + fix (2026-12-20): blank page on `boxes.nickweseman.com` after deploy `f2f4372`.
  Fixed in `fbc62dd`; Nick confirmed "site works now".**
  The custom domain's Cloudflare edge cache (DFW) held `index.html` under
  `/assets/index-CyTxPXUF.js` (`cf-cache-status: HIT`, `Content-Type: text/html`, and our
  `_headers` immutable 1-year Cache-Control), so the module script failed its MIME check;
  `pages.dev` and a `?x=1` request both served the real JS. Likely a deploy-propagation race:
  Pages answers unknown paths with `index.html` (SPA fallback) and the edge cached it as an
  immutable asset. **Fix:** (1) inline script in `index.html` head: a failed `/assets/` script
  (error event) or an `/assets/` stylesheet with no rules after `load` is re-added once with
  `?dhbretry=<time>`, which bypasses the edge cache key; (2) `sw-template.js` never caches an
  HTML response under `/assets/` (`isGoodResponse`/`fetchChecked`, install and runtime, retry
  with `dhbretry`); (3) every deploy renames the bundle (build sha is in it), so this push alone
  stops the stale entry being used. Verified with a local server that serves `index.html` for
  `/assets/*.js|css` without a query: first loads fail exactly as live, retries load, app renders
  styled. Manual cleanup if it ever recurs: Cloudflare dashboard → zone → Caching →
  Configuration → Purge Everything (Nick's account; not done by the agent). **Live check
  (2026-12-20, build `fbc62dd`):** site renders on both hostnames, new JS served as
  `application/javascript`. SW registration fails on both live hostnames in the agent's built-in
  browser only ("unknown error when fetching the script", while `sw.js` serves fine by curl); the
  same build's SW installs and precaches on `localhost`, so not yet verified live on a real browser.
- **Found 2026-12-20, not changed (needs Nick):** the live pages load Cloudflare Web Analytics
  (`static.cloudflareinsights.com/beacon.min.js`), injected by Cloudflare, not by the app. That
  conflicts with the "no analytics or tracking in v1" rule; turning it off is a Cloudflare
  dashboard setting (Web Analytics for the Pages project/zone).
- **Model words Above/Below setting (Nick request, 2026-12-19; recorded in SPEC Approved
  decisions):** `ModelPosition` type + `modelPosition` in `SheetSettings` (default `'above'`),
  `buildRowBlock` in `src/engine/layout.ts` (same row height; `MODEL_BELOW_EXTRA_DROP_MULT` 0.14),
  `sanitizeSettings`, Settings drawer buttons under "Model word size". 2 new tests in
  `tests/layout.test.ts` (52 total). Checked in the built-in browser preview: model words under
  the boxes with a clear gap, setting persisted. Needs one real print check.
- **Outline trace letters + start dots (Nick request + choice, 2026-12-19; recorded in SPEC
  Approved decisions):** Nick chose "outline + start dots" (like the createprintables "Starting
  Dot Outline" cards) and chose to build our own over loading his personal-use KG/Starting Dots
  font (that font must never be bundled: personal-use license, public repo/site).
  - `src/lib/traceGlyphs.ts`: measured Andika Bold ink boxes (canvas `measureText`, 1/1000 em)
    for a–z, A–Z, 0–9; `START_DOTS` table (one dot per stroke start, US manuscript order, each
    snapped to the centre of the real Andika Bold stroke by scanning the rendered glyph);
    `outlineGlyphGeometry()` centres the ink in the box and squeezes horizontally only (≤ 1,
    never stretches, never shrinks vertically; font size 1.6 × H so Andika x-height = 0.8 H).
  - `src/components/TraceGlyph.tsx`: shared by `SheetSvg` and `CalibrationSvg`. Outline = Andika
    Bold, white fill, black stroke drawn at 2× under the fill (`paint-order: stroke`) so overlapping
    contours (k K M N R X Y f t) show no internal lines; dots are solid black circles r = 0.075 H.
    Dotted = the unchanged Phase 1 Dot Trail rendering (1.85 × H).
  - Settings: `traceStyle` (`'outline'` default | `'dotted'`) and `showStartDots` (default **off**
    until Nick approves the chart), both sanitized; drawer "Trace letters (Trace mode)" buttons +
    "Start dots" checkbox (enabled only for outline) + link to the chart.
  - **Hidden chart `/?startdots`** (`src/components/StartDotChart.tsx`, routed in `src/main.tsx`):
    every letter/digit at L (0.50 in) through the real layout engine and `SheetSvg`, dots on,
    with a Print button (iPad print crop + in-tap `window.print()`). Permanent parent tool.
  - Tests: `tests/traceGlyphs.test.ts` (5): table covers all 62 chars, every dot inside its glyph
    ink, at every preset size letters and dots stay inside their real layout boxes, defaults,
    sanitize. **57 tests.** Visual check: headless Edge screenshots of the chart and a Medium
    sheet (outline letters fit boxes, no overlap lines). **Not yet printed; start points not yet
    checked by Nick against his son's school** — start dots stay off on sheets until he does.
  - **Revision (Nick feedback on `2b48af7`, 2026-12-19):** outline "needs to be much bolder" and
    no start dots were visible (they were default off). Now: visible outline `OUTLINE_STROKE_MULT`
    0.06 × H (≥ 1.2 pt; ~1.7 pt at Medium, was ~0.8 pt), drawn outside the glyph so the letter
    is squeezed by that much more to stay in its box (side pad 0.03 H); dot radius 0.1 × H.
    **Start dots default ON** (Nick wants to see them); setting renamed `showStartDots` →
    `startDotsOn` so browsers that saved the old "off" default pick up the new one.
    **Start-dot chart APPROVED by Nick (2026-12-19): "i agree with your start dot chart".** Still
    needs one paper print of the bold outline + dots.
  - **Specimen review fixes (Nick, 2026-12-19, vs the official Starting Dots specimen):** added
    later-stroke dots A (crossbar), F (middle bar), T (top-bar left end first, then stem), E
    (middle + bottom bars), G (bar), H (crossbar), I (top + bottom bars), Q (tail), R (leg),
    Y (right arm), f (crossbar), i/j (tittle); o/O/Q/0 dot moved to ~2 o'clock; d keeps the
    magic-c bowl dot (decision documented in `traceGlyphs.ts`; also documents which letters stay
    single-dot: v w z y and the curve letters). 4 new tests (61 total).
  - **Straight t and y (Nick, 2026-12-19: "you don't teach kids to curve the bottom"):** Andika's
    own alternates `cv56` (straight-stem t) and `cv67` (straight-tail y), verified present in the
    bundled v7 Andika-Bold by rasterizing each cv01–cv99 variant; enabled for all sheet SVG text
    (`svg text { font-feature-settings }` in `src/index.css`), so trace outlines, model words and
    calibration all use them. t/y ink boxes and dots re-measured on those forms (SVG raster with
    the embedded font, since canvas ignores font features). j keeps its hook.
  - **No boxes on Trace rows (Nick, 2026-12-19: "ditch the boxes for the trace"):** `SheetSvg` and
    `CalibrationSvg` skip the box rectangles when `row.mode === 'trace'`; letters keep their box
    positions, so each trace letter sits over its Copy-row box. Copy rows and "Boxes only" unchanged.
  - **Custom rounded-tube vector glyphs (Nick reference drawings, 2026-12-19):** Replaced the
    Andika Bold outline text for `a–z`, `A–Z`, `0–9` with hand-authored SVG centerline paths in
    `src/lib/traceGlyphs.ts` (`VECTOR_GLYPHS`, normalized 100 units = `1.0 × H`, y down, x=0
    center) rendered in `src/components/TraceGlyph.tsx` via two-pass round-cap/round-join strokes
    (black outer tube `0.25 × H`, crisp outline `0.024 × H` with `0.9 pt` floor leaving ~75% of the
    tube as open white pencil channel, solid black start dots at `0.43 × innerW`, and hollow tittle
    fallback for `i`/`j` when `startDotsOn` is off). Iterated with Nick's side-by-side feedback to
    widen both overall letter proportions (cap height `1.10 × H`, x-height `0.86 × H`, wide bowls
    and sturdy capitals) and the inner white channel so a pencil fits comfortably inside. Exact
    letterforms and dot counts match Nick's 3 drawings + follow-up tweaks: serifless `I`/`1`,
    no-top-bar `J`, open-top 2-dot `4`, straight-stem `q` (no bottom kick), widened `f`/`j`/`r`/`t`/`A`/`G`/`J`
    (with small `0.12 × H` optical overhang on Trace rows since no boxes are drawn), 2-dot straight
    `y`, 2-dot `Y` (top-left + fork), single-dot `G`/`R`, 2 o'clock dots on `o`/`O`/`Q`/`0`/`8`/`9`/`a`/`d`/`g`/`q`,
    and solid tittle + stem dots on `i`/`j`. Punctuation/unlisted symbols keep the hollow Andika
    Bold fallback. `tests/traceGlyphs.test.ts` updated (61/61 tests pass). Visually verified in
    headless Edge screenshots of `/?startdots` and `/`; **APPROVED by Nick (2026-12-19, `f91716a`).**

### Phase 3 — batch 1 (2026-12-19): built and locally checked (real-iPad results above)

- **Home Screen icons (`public/apple-touch-icon.png` 180², `public/icon-192.png`,
  `public/icon-512.png`):** iOS ignores SVG `apple-touch-icon`, so the Phase 1 SVG-only icon would
  have shown a page screenshot on the Home Screen. PNGs rendered from `public/icon.svg` with
  headless Edge (`--screenshot`, `--window-size=N,N`); re-render the same way if the SVG changes.
  `index.html` now points `apple-touch-icon` at the PNG; `manifest.webmanifest` lists the PNGs
  (+ SVG), adds `id`/`scope`, and drops `maskable` (the art is full-bleed, not maskable-safe).
- **Offline shell service worker (`src/pwa/sw-template.js`, `src/pwa/registerSw.ts`,
  `vite.config.ts` plugin `dhb-offline-shell-sw`):** the build emits `dist/sw.js` with the exact
  list of built `/assets/*` files + public shell files and a per-build cache name
  (`dhb-shell-<sha>-<epoch>`), so each Pages deploy installs a fresh SW and deletes old caches.
  Navigations are network-first (4 s timeout → cached `/`), hashed assets cache-first, other files
  cached + background refresh. Registered in production only (`import.meta.env.PROD`), never in
  `npm run dev`. `public/_headers` sets `no-cache` on `/sw.js` and `/manifest.webmanifest`.
  **Gotcha found and fixed:** `cache.match()` must use `ignoreVary: true` — module scripts carry
  `crossorigin`, and with `Vary: Origin` the precached entries missed, giving a blank page offline.
  The build fails if template placeholders are not replaced.
- **Platform-aware dictation wording (`src/lib/platform.ts`):** iPadOS reports a Mac UA, so iPad =
  `MacIntel` + `maxTouchPoints > 1` (wording only, never feature gating). Speech error/notice text
  (`src/lib/speech.ts`), the no-speech-API label in `src/App.tsx`, and the parent privacy note now
  name the right OS dictation path ("microphone key on the iPad keyboard" vs "Win+H voice
  typing"). On iPad only, a muted tip under the text box explains keyboard-mic dictation. Settings
  note also states that Safari tab and Home Screen app keep separate saved text/settings.
- **Touch fixes:** tap-a-word pills and banner Dismiss bumped to `min-h-12 min-w-12` (48 px);
  global `touch-action: manipulation` + no tap highlight on controls (no double-tap-zoom delay);
  Hold to Peek blocks the iOS long-press callout/selection; settings title input is `text-base`
  (iOS zooms on focus below 16 px); settings drawer uses `overscroll-contain`.
- **Settings JSON shape:** no new UI (export/import UI is SPEC Phase 4). Added tests proving the
  versioned `dhb:v1:sheet` payload round-trips text verbatim and every setting through plain JSON
  and that `sanitizeSettings` safely clamps/rejects bad imported values.
- **Verified locally (2026-12-19):** `npm test` **44/44** (added `tests/storage.test.ts` 4,
  `tests/platform.test.ts` 4); `npm run typecheck` 0 errors; `npm run build` passes and emits
  `sw.js`. On `vite preview` in the built-in Chromium browser: SW activated and precached 11 files;
  after a rebuild the old cache was deleted; **with the preview server stopped, reload still
  rendered the app, sheet SVG, all 3 fonts, and the build footer** (offline shell works in
  Chromium). Emulated widths 744×1133, 768×1024, 1024×768: no horizontal scroll, all 21 header/main
  buttons ≥ 48×48 px. Headless Edge print-to-PDF still one `612 × 792 pt` (8.5 × 11 in) page.
  **None of this is iPad/Safari verification.**
- **Open risk to check with Nick:** AirPrint needs an AirPrint-capable printer. The Canon MF3010
  used in Phase 1 is (to my knowledge) USB-only with no AirPrint — confirm which printer the iPad
  will use before the AirPrint test.
- Repo https://github.com/nickweseman/dynamic_handwriting_boxes is **public** (no personal data in
  repo, keeps OFL font bundling clean). Branch **`master`** is the only and default branch.

### Phase 2 — What was built (files & modules)

- **Speech recognition wrapper (`src/lib/speech.ts`):**
  - Small internal interface (`createSpeechController` returning `{ supported, start, stop, cancel, destroy }`
    with `onStateChange`, `onInterim`, `onFinal`, `onNotice`, `onError`), decoupling UI/engine from
    browser `SpeechRecognition` / `webkitSpeechRecognition` so Phase 3 iPad adaptations stay localized.
  - Implements all Phase 0 Edge findings:
    - Watchdog arms strictly from **`speechend`** (`4000 ms`, never from mic tap); generous
      no-speech timeout (`15000 ms`) arms from **`audiostart`** (reset on `speechstart` / `result`).
    - Interim results forwarded as a bonus when present, never assumed.
    - Emulates continuous listening in Edge via guarded auto-restart (`120 ms` delay) on `end`
      while listening mode is active, appending each final chunk verbatim.
    - Strict restart guards: never restarts after any browser error, after user `stop()`/`cancel()`,
      or after `3` consecutive empty `end` events (tight no-speech loop guard).
  - Never autocorrects or rewrites recognized text.
- **Read-back / TTS wrapper (`src/lib/tts.ts`):**
  - `speakText`, `stopSpeaking`, `isTtsSupported`, `pickPreferredEnglishVoice` (prefers default or
    local `en-US` voice), and `tokenizeForReadBack` (splits transcript into speakable word tokens
    while preserving verbatim spacing/newlines). Cancels in-progress speech before speaking so rapid
    word taps feel immediate.
- **UI wiring (`src/App.tsx`, `src/index.css`, `src/components/SettingsDrawer.tsx`):**
  - Big kid-facing mic controls (`min-h-14` / `56 px` tall): explicit **Speak (Append)** and
    **Speak (Replace)** when text exists (single **Speak** when empty), pulsing **Listening… Tap to
    Stop** state (`--recording` / `--recording-text` CSS variables), **Cancel** restoring exact
    pre-dictation text, and **Undo Dictation** (alongside **Undo Clear**).
  - Live listening status banner (shows interim text when available, or calm Edge-friendly guidance
    when no interim results arrive) + dismissible speech error/notice banner that never blocks typing
    or printing.
  - **Read Aloud** / **Stop Reading** button (`48 px` tall) + **Tap a word to hear it:** word strip
    below the textarea.
  - Preserved all Phase 1 protections intact: `<meta name="color-scheme" content="light only" />`,
    `<meta name="darkreader-lock" />`, `forced-color-adjust: none`, theme-ready `:root` CSS variables,
    and non-printing `Build <sha> · <time> CT` footer.
- **Cloudflare Pages readiness (`vite.config.ts`, `public/_headers`):**
  - `vite.config.ts` reads `process.env.CF_PAGES_COMMIT_SHA` first (falling back to local
    `git rev-parse --short HEAD`) so the footer `Build <sha>` reflects the exact commit deployed by
    Cloudflare Pages.
  - `public/_headers` sets `Cache-Control: no-cache` on `/` and `/index.html` and immutable caching
    on `/assets/*` so browsers never hold a stale HTML shell across Pages deploys.
- **Unit tests (`tests/speech.test.ts`, `tests/tts.test.ts`):**
  - 7 unit tests for `createSpeechController` (fake timers covering: 3.5 s pre-speech hesitation
    does NOT false-fire watchdog; 4 s post-`speechend` watchdog fires and does not restart; 15 s
    `audiostart` no-speech notice; Edge auto-restart appending multiple final chunks; 3-empty-end
    loop guard; no restart on error; interim bonus handling) + 3 unit tests for `tts.ts`.

### Phase 2 — Hosting decision & live Cloudflare Pages deployment

- **Decision (Nick, 2026-12-19 — final):** Hosted on **Cloudflare Pages** (no PC server, no
  Cloudflare Tunnel) and **intentionally PUBLIC — no Cloudflare Access, now or later** (no personal
  data, avoids Access friction).
- **Live deployment state (2026-12-19):**
  - **Cloudflare Pages project:** `dynamic-handwriting-boxes` (created via **Workers & Pages →
    Create application → "Continue to Pages" link**, since the default Create flow goes to Workers).
  - **Git connection:** `nickweseman/dynamic_handwriting_boxes`, production branch `master`,
    auto-deploy on push.
  - **Build command:** `npm run build` · **Build output directory:** `dist`.
  - **Live URLs:** **`https://boxes.nickweseman.com`** is **live and Active** (automatic HTTPS,
    public, no Access); `https://dynamic-handwriting-boxes.pages.dev/` is also live.
  - **Trigger & verify deploys:** Every `git push origin master` triggers an automatic Cloudflare
    Pages build; verify the live deploy by checking the non-printing footer at the bottom of the
    page shows `Build <7-char-sha>` matching `HEAD`.

### Phase 2 — Verification & known gaps

- **Verified (2026-12-19):**
  - `npm test`: **36/36 passed** (`tests/classify.test.ts` 13, `tests/layout.test.ts` 13,
    `tests/speech.test.ts` 7, `tests/tts.test.ts` 3).
  - `npm run typecheck`: `tsc --noEmit` passed with 0 errors.
  - `npm run build`: Vite production build passed (`dist/` bundles all 3 WOFF2 fonts + `_headers`).
  - Browser check on `vite preview` (`http://127.0.0.1:4174/`): 0 console/page errors; confirmed
    `Speak (Append)` (`160.67 × 56 px`), `Speak (Replace)` (`153.45 × 56 px`), `Read Aloud`
    (`107.95 × 48 px`), `Tap a word to hear it:` pills, and `Build <sha>` footer; zero horizontal
    scroll at **iPad Portrait (`768×1024`)** and **iPad Landscape (`1024×768`)**.
  - Headless Chrome `--print-to-pdf` against `http://127.0.0.1:4174/`: confirmed byte-for-byte
    clean print output (`16096` bytes) with zero Phase 2 speech/read-back chrome leaking into print.
  - **Real-device end-to-end PASS (Nick, 2026-12-19, Windows 11 PC, Microsoft Edge at
    `https://boxes.nickweseman.com`):** custom domain live & Active over HTTPS (public, no Access),
    footer `Build <sha>` marker accurate, Nick's son spoke a sentence, his exact words appeared,
    boxes generated immediately, read-back worked cleanly, and physical print was clean.
- **Known gaps (intentional for Phase 3):**
  - Real iPad Safari / installed-PWA mic behavior, iOS permission prompt persistence, AirPrint
    physical ruler calibration, and offline service worker caching have **not** been verified on a
    real iPad yet (all belong to Phase 3).
  - Tap-a-word pills (`min-h-10`, `40 px` tall) are slightly under `48 px` — check real touch
    ergonomics on iPad in Phase 3 and bump to `min-h-12` if needed.

### Where work picks up next (for a fresh session with zero carried context)

Phases 0–3 are approved (Phase 3 "for now", 2026-12-19) and the 4-World Kid Mode redesign shipped
on 2026-12-30 (`a7d9f21`, live on `boxes.nickweseman.com`). Phase 4/5 items stay unbuilt unless
Nick asks. Do not redo or refactor finished work. Read SPEC.md and this whole file first.

**0a. 2026-12-30 World redesign real-device check (commit `a7d9f21`, waiting on Nick's Edge & iPad):**
- Verify on `https://boxes.nickweseman.com` in **Microsoft Edge (Windows 11)** and **iPad Safari /
  Home Screen PWA**:
  - Hold **Parents** for `1.5s` to confirm `Build <sha>` matches latest push and check Sound
    effects toggle + Reset stickers.
  - Test all 4 worlds (`Dino Dig`, `Space Mission`, `Ocean Dive`, `Builder Blocks`), Silly-Sentence
    Dice, live mic dictation + mascot listening/landed states, `Read to Me` karaoke highlight +
    tap-a-word, Web Audio chime volume, and Print celebration + sticker persistence across reload.
  - Confirm printed sheet and calibration page still measure exact `1.00 × 1.00 in` on paper with
    zero world art leaking into print.

**0. 2026-12-21 iPad Home Screen PWA speech test (commit `1e87d6b`, waiting on Nick's real iPad):**
- Nick needs to reopen the Home Screen PWA on iPad (confirm footer shows `Build 1e87d6b` or later)
  and tap **Speak** (Append or Replace).
- If `continuous = false` makes it work, verify multi-sentence dictation and close out.
- If iPadOS WebKit still aborts/blocks in standalone mode, the new error banner will report the
  exact WebKit error code (`aborted` / `service-not-allowed` / `not-allowed`). At that point,
  revisit Option 2 with Nick: using `isStandaloneDisplay()` (`src/lib/platform.ts`) on iPad to
  replace/adjust the Speak button in Home Screen mode so it focuses the textarea and guides to the
  iPad keyboard mic key (or Safari).

**1. Start-dot letters & sheet polish — APPROVED (Nick, 2026-12-19, `f91716a`–`72bcc99`).**
- Live as the default Trace style across `SheetSvg`, `CalibrationSvg`, and `/?startdots`: custom
  rounded-tube SVG vector glyphs (`a–z`, `A–Z`, `0–9`) in `src/lib/traceGlyphs.ts` + two-pass
  rounded renderer in `src/components/TraceGlyph.tsx` (`0.25 × H` outer tube, `0.9 pt` floor
  outline, `0.43 × innerW` solid start dots, `0.12 × H` Trace-row optical overhang, hollow tittle
  fallback for `i`/`j` when dots are off, hollow Andika Bold fallback for punctuation/unlisted
  symbols). Trace rows draw no boxes.
- **Start-Dot Chart** link (`/?startdots`) added to the main page utility row next to Calibration
  Page (`42e5592`), alongside the link in Settings.
- **Left-of-line start marker dots removed** (`72bcc99`): `showStartMarker` defaults to and is
  sanitized to `false` (so older saved settings drop it too), dot rendering removed from
  `SheetSvg.tsx`, and checkbox removed from `SettingsDrawer.tsx`.
- Hard constraint remains: never bundle personal-use KG/Starting Dots teacher fonts in this public
  repo.

**1b. 2026-12-20 round (see its section above).** t/f/h approved. Waiting on Nick: a look at the
barred I (and whether to drop its stem-top or top-bar dot), b/d, the top/middle line options, and
the per-box model letters; one paper print (PC Edge) of a Trace → Copy sheet with both new lines
on. Cloudflare items for Nick (agent cannot change them): turn off Cloudflare Web Analytics (the
injected `cloudflareinsights` beacon conflicts with the no-analytics rule); if the blank-page
cache problem ever recurs, Caching → Purge Everything. Offline SW on the live domain is not yet
re-verified in a real browser after `fbc62dd` (Edge DevTools → Application → Service workers
should show `/sw.js` activated and a `dhb-shell-<sha>-…` cache).

**2. iPad checks Nick has not reported yet** (print geometry itself is locked in and verified):
normal sheet print 1-page and 2-page (right sheet count, nothing cut off), one print from the Home
Screen app, one print with Model words Below, one print of the bold outline + start dots, and the
Phase 3 exit run by his son (speak/dictate → exact words → boxes → AirPrint, ≤1 adult assist).

**3. Known gaps / notes:** iPad landscape printing is unmeasured (use portrait). Back-to-back prints
on iPad trigger Safari's "blocked from automatically printing" alert (accepted by Nick). Safari's
own print footer (URL/page number) cannot be removed by the app (Nick: leave it). Cloudflare custom
domain serves `/sw.js` with `max-age=14400` (optional zone setting fix, see gotcha above).
Settings export/import UI is Phase 4 (only the JSON shape is tested). `.claude/` (local preview
`launch.json`) is untracked on purpose; do not commit it.

**4. Keep intact:** `color-scheme: light only`, `darkreader-lock`, `forced-color-adjust: none`,
fixed 4 kid button colors on `:root` only (`#f97316`, `#2563eb`, `#16a34a`, `#f1f5f9`),
`Build <sha>` inside the Parents drawer (1.5s hold via `HoldToOpenButton`), `public/_headers`,
offline SW, verbatim transcript, PC print at 8.5 × 11 in, iPad print geometry in
`src/lib/printArea.ts` (changing it needs a new paper measurement by Nick), the `index.html` head
recovery script and the SW `isGoodResponse`/`fetchChecked` guard (blank-site fix, 2026-12-20).

### Phase 1 & Phase 0 reference summary (CLOSED)

- **Phase 1 (CLOSED / PASS 2026-12-19):** Pure TS engine (`src/engine/*`), inch-unit SVG renderer
  with 96-unit/in `viewBox` (`SheetSvg.tsx`, `CalibrationSvg.tsx`), `Andika-Regular`, `Andika-Bold`
  (Copy model words), `DotTrail-Regular` (`1.85×` trace sizing), theme-ready `:root` CSS variables,
  `localStorage` (`dhb:v1:sheet`), dark-mode print inversion lock (`color-scheme: light only`,
  `darkreader-lock`, `forced-color-adjust: none`), Medium (`0.40 in`) default, `Trace → Copy`
  default, `Build <sha>` footer. Verified physically on Canon MF3010 in Edge.
- **Phase 0 (CLOSED 2026-12-19):** Edge 159 speech spike (final-only, 0 interim, aggressive
  endpointing; `Win+H` flawless on same mic; watchdog armed from `speechend`), 50 English TTS
  voices, Andika v7.000 + Dot Trail v1.000 SIL OFL 1.1 verified & full glyph audit accepted (`J` =
  Tall).

## Layout

- `SPEC.md`: the spec. `AGENTS.md`: this file — status, rules, environment, change history.
  `CLAUDE.md`: one line, `@AGENTS.md`.
- Single Vite app at repo root (no monorepo, no backend):
  - `public/`: `manifest.webmanifest`, `icon.svg` + PNG icons (`apple-touch-icon.png` 180, `icon-192.png`,
    `icon-512.png`), `_headers` (Cloudflare Pages cache headers).
  - `src/engine/`: pure TypeScript box/layout engine (`types.ts`, `classify.ts`, `widths.ts`,
    `caseTransform.ts`, `layout.ts`, `index.ts`). No DOM, no React. Tested core; keep it that way.
  - `src/components/`: React UI (`SheetSvg.tsx`, `CalibrationSvg.tsx`, `SettingsDrawer.tsx`,
    `TraceGlyph.tsx` outline/dotted trace letter, `ModelLetters.tsx` per-box model letters,
    `StartDotChart.tsx` hidden `/?startdots` chart, `CompareCalibration.tsx` / `CompareCalibrationSvg.tsx`
    `/?compare` tool, `WorldArt.tsx` 4-world inline SVG scenes/mascots/box frames/24 stickers,
    `HoldToOpenButton.tsx` 1.5s Parents hold gate, `Icons.tsx`). `src/lib/traceGlyphs.ts`: custom
    rounded-tube vector glyphs (`a–z`, `A–Z`, `0–9`) + start-dot positions.
  - `src/lib/`: `storage.ts` (versioned `localStorage`), `themes.ts` (4 worlds + `sunshine → builder`
    migration + fixed button color constants), `sillySentences.ts` (28 decodable silly sentences +
    non-repeating deck), `stickers.ts` (24 stickers + once-per-sentence+world award + reset),
    `sounds.ts` (Web Audio synth + `dhb:v1:sound` toggle), `speech.ts` (Web Speech API wrapper with
    Edge auto-restart & `speechend` watchdog), `tts.ts` (`speechSynthesis` read-back, `onboundary`
    karaoke hook & tap-a-word), `platform.ts` (iPad/Windows detection: dictation wording + iPad
    print geometry), `printArea.ts` (measured iOS AirPrint area, iPad layout margin floor, print
    crop).
  - `src/pwa/`: `sw-template.js` (offline shell SW; `vite.config.ts` emits `dist/sw.js` from it) and
    `registerSw.ts` (production-only registration).
  - `src/fonts/`: bundled `Andika-Regular.woff2`, `Andika-Bold.woff2` + `Andika-OFL.txt`, and
    `DotTrail-Regular.woff2` + `DotTrail-OFL.txt`.
  - `src/App.tsx`, `src/main.tsx`, `src/index.css` (fixed `:root` button tokens + 4 world themes +
    `@font-face` + `@media print` + dark-mode inversion locks + `prefers-reduced-motion`).
  - `tests/`: unit tests (`classify`, `layout`, `speech`, `tts`, `storage`, `platform`, `printArea`,
    `traceGlyphs`, `modelGuides`, `compareLayout`, `themes`, `sillySentences`, `stickers`, `sounds`,
    `previewCrop` — 92 tests across 15 files).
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
- Hosting (Phase 2, final 2026-12-19): **Cloudflare Pages** project `dynamic-handwriting-boxes`
  (`https://dynamic-handwriting-boxes.pages.dev/`, custom domain `https://boxes.nickweseman.com`),
  auto-deploying from GitHub `master` (`npm run build` → `dist/`). **Public site — no Cloudflare
  Access.** No PC server process, no Cloudflare Tunnel. HTTPS is automatic and mandatory (mic
  access requires a secure context); `localhost` is fine for development.
- Timezone America/Chicago for any date shown to the user (e.g. the optional name/date header).

## Decided: do not raise again

- **Cloudflare Access in front of `boxes.nickweseman.com`** — declined 2026-12-19 (Phase 2, final);
  site is intentionally public (no personal data, avoids Access trial-and-error friction).
- **PC-hosted Cloudflare Tunnel / always-on server process** — declined 2026-12-19 (Phase 2); app
  is fully static with no backend/personal data, so hosting is **Cloudflare Pages** at
  `https://boxes.nickweseman.com` auto-deploying from GitHub `master`.
- **Printer-specific app configuration** — declined 2026-12-19; printer selection is always the OS
  print dialog.
