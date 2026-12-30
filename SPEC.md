# Dynamic handwriting boxes app spec

Dec 19, 2026 · @Nick Weseman

**Status: DRAFT spec, written for Nick's review. Nothing is built. Implementation starts only on
Nick's explicit go-ahead, one phase at a time.**

Repo: https://github.com/nickweseman/dynamic_handwriting_boxes (public; branch `master`)

## Overview

Build a small web app that turns a spoken or typed sentence into a printable handwriting practice
sheet made of letter boxes. Each character gets its own box, and the box's shape encodes where the
letter lives: tall box for capitals and ascenders, short box for x-height letters, a box dropping
below the baseline for descenders, narrow boxes for `i`/`l`/`t`, wide boxes for `m`/`w`. The model
is the letter-box copy/trace cards at
[createprintables.com](https://www.createprintables.com/letter-box-word-copy-trace/) — a model word
on top, shaped empty boxes below — extended from single pre-made words to the child's own sentences,
generated on the spot.

The point is dysgraphia support. Composing a sentence and transcribing it by hand are two separate
loads; stacking them means the transcription half eats the composing half. This app separates them:
he says the sentence, the app shows his exact words and generates the boxes immediately, and all
that is left for the pencil is execution inside a spatial plan that is already drawn. He stays the
author; the boxes carry the sizing, spacing, and placement decisions that dysgraphia makes
expensive. Pre-made boxes already help him a ton (Nick, Dec 19, 2026); the gap this fills is that
pre-made sheets only exist for words someone else chose.

**User:** Nick's son, 7 years old, 2nd grade (Nick, Dec 19, 2026). Do not hardcode his name
anywhere in the app, the repo, or test fixtures; this repo is public. Typical use is one to three
sentences at a time; the app must also handle a full paragraph without breaking, since writing a
paragraph without stopping is the direction of travel. He is a strong reader for his age — the UI
should be simple because writing is the hard part, not because he needs babying: clean, friendly,
large type, no cartoon mascots, no gamification. Secondary users: Nick and Erica (setup, printing,
typing a homework prompt or spelling list), possibly a teacher or OT later if Nick chooses to
share it. Single household, no accounts.

**Non-negotiables**

- **Speak → see text → boxes → print, in that order, with no step in between.** The boxes regenerate
  live as the text changes. Printing is one obvious button.
- **His words verbatim.** The app never silently rewrites, autocorrects, or "improves" the sentence.
  Speech recognition output is shown exactly and is editable before printing; every edit is his or a
  parent's, never the app's.
- **Box size is physical and predictable.** Sizes are specified in inches, the printed sheet matches
  the preview at 100% scale, and the same setting produces the same size every time. Unlike the
  reference site, word size never varies to avoid monotony — predictability is the feature.
- **Print is the product.** The screen is a preview of the paper. Anything that cannot print
  faithfully does not ship.
- **No backend, no account, no analytics in v1.** Settings and text live in the browser
  (`localStorage`). The only network speech path is the browser's own speech recognition, and the
  parent settings must say plainly where that audio goes (see Speech).
- **Typing and paste are first-class inputs, not fallbacks.** Parent-dictated text, a pasted
  homework prompt, and a spelling list are core uses, and they are also the safety net when speech
  recognition misbehaves on a given browser.
- **PC first, iPad-ready (Nick, Dec 19, 2026).** v1 is built and verified on Nick's Windows PC in
  Edge. An iPad version is explicitly wanted later, so no design or architecture decision may kill
  it: responsive layout, touch-first controls, no Edge/Windows-only APIs without a fallback, and
  print output that works through AirPrint. See "iPad-ready constraints" below. iPad support is a
  later phase to verify, not a v1 exit criterion — but breaking it by design is a v1 bug.

**Key features**

- Big mic button with live interim transcript; tap to start, tap to stop; append or replace.
- Editable transcript with read-back (text-to-speech) so he can hear what the app heard.
- Three support modes forming a fading ladder: **Trace** (dotted letter inside each box),
  **Copy** (solid model word above, empty boxes below, like the reference cards), **Boxes only**
  (shapes only, letters recalled). Optional repeat: e.g. one Trace row then one Copy row of the
  same sentence.
- Sentence layout: words wrap as units and never split across lines unless a single word is wider
  than the page; real word-spacing gaps; punctuation gets its own small box attached to its word.
- Exact-size print output (US Letter, portrait or landscape) with a calibration page (a printed
  1-inch ruler square) so printer scaling can be verified with a physical ruler.
- Settings persist across visits; the last sheet is still there after a refresh or accidental close.

**How the implementing agent should use this spec**

1. Read the whole spec and `AGENTS.md` before writing code. `CLAUDE.md` is a one-line pointer to
   `AGENTS.md`; all project state and change history go in `AGENTS.md`, never in `CLAUDE.md`.
2. Phase 0 is verification, not building: confirm speech recognition actually works on Nick's real
   devices/browsers (Edge on his Windows PC first — it is his browser), verify the chosen fonts'
   licenses, and get Nick's answers to the blocking open questions. Present findings and wait for
   approval before Phase 1.
3. Build in the phases at the end, one at a time, stopping for Nick's sign-off at each exit
   criterion. Do not pull later-phase features forward without asking.
4. Ask when an open question blocks a decision; otherwise choose the default stated here and record
   it in `AGENTS.md`. Approved deviations from this spec are recorded in "Approved decisions" below.
5. Anything in "Evaluated and not adopting" or "Out of scope" stays out unless Nick reopens it.
   Inferred features are proposed as options first, never written in as requirements.

## The box model

This is the heart of the app and is pure, deterministic logic with no DOM dependency: text +
settings in, laid-out pages out. It must be unit-testable in isolation.

**Character classes.** Every character maps to exactly one class, which fixes its box's top and
bottom relative to the baseline:

| Class | Characters | Box vertical extent |
| --- | --- | --- |
| Tall | `A–Z`, `b d f h k l t`, digits `0–9`, `! ? ( ) [ ] { } " “ ” / \ \|` | baseline up to ascender height |
| X-height | `a c e i m n o r s u v w x z` | baseline up to x-height |
| Descender | `g j p q y` | x-height top down to descender depth |
| Full | (none by default; parentheses/brackets may move here if the chosen font requires it — decide in Phase 1 and record it) | ascender height down to descender depth |
| Punctuation-low | `. , ; :` | baseline up to 0.45 × x-height |
| Punctuation-high | `' ’ \` ´` | small box at ascender zone (apostrophes sit high, not on the baseline) |
| Mid | `- – — = + < > ~ ^` | small box centered on x-height midline |
| Symbol | `@ # $ % & *` and anything unlisted | Tall box, default width; never drop a character silently |

Notes that must hold:

- `i` and `j` boxes do **not** include the dot; the dot space above the box is implied, exactly as
  on the reference cards. In Trace mode the dotted glyph shows the dot; the box does not grow.
- `t` and `f` are Tall even though they are shorter than `l` in most fonts. One tall height for
  everything; no per-letter height exceptions beyond the table. Predictability over typographic
  accuracy.
- Capital `Q` tail and similar font quirks are ignored; the box is Tall. Capital `J` is Tall:
  in both Andika and Dot Trail it sits on the baseline with no descender (Phase 0 glyph audit,
  Dec 19, 2026).
- Accented letters (`é`, `ñ`, …) classify by their base letter. Emoji and other non-text symbols:
  render as a Symbol box in Copy/Boxes modes and omit the trace glyph rather than crashing layout.

**Geometry.** All dimensions derive from one parameter, the x-height `H` in inches:

- Ascender height = 2.0 × H (updated from 1.6 × H on Dec 20, 2026 so the middle line sits at exact
  50% between baseline and top). Descender depth = 0.6 × H. Total line body = 2.6 × H.
- Box widths are multiples of H by character: `m w M W` = 1.25; `N` = 1.10 (widened Dec 20, 2026);
  other capitals `A–Z` (except `I`) = 0.94 (widened Dec 20, 2026);
  default = 0.82 (includes `t f I` since Dec 20, 2026);
  `r` = 0.62; narrow (`i j l . , ; : ! ? '`) = 0.48. The full width table lives in one module with tests;
  tuning it is a settings-level change, not scattered constants.
- Adjacent boxes in a word share an edge (no gap), as on the reference cards. Border weight is
  specified in points (default 2.25 pt) so it is identical at every box size.
- Word gap default = 0.9 × H (roughly one finger space, scaled with the boxes). Sentence gap after
  `. ! ?` adds 0.4 × H. Paragraph break (Enter in the text) starts a new line with extra leading.
- Line pitch = model row (Copy mode only) + 2.2 × H + line gap (default 0.55 × H). The baseline is
  visually anchored: a faint dashed baseline rule may be drawn under each row (setting, default
  on) and a start marker (filled dot, not color-dependent, so it survives black-and-white
  printing) at the left of each line (setting, default on).

**Size presets** (x-height H; ascender height in parentheses): **Extra large** 0.60 in (0.96 in),
**Large** 0.50 in (0.80 in), **Medium** 0.40 in (0.64 in), **Small** 0.32 in (0.51 in), plus a
custom slider from 0.25 to 0.70 in in 0.01 in steps. Default **Medium (0.40 in)** (updated from
Large 0.50 in after Nick's Phase 1 physical print check on Dec 19, 2026: calibration square
measured exact 1.00 × 1.00 in, Large felt too big on paper and spilled a short paragraph onto 2
sheets). The UI always shows the physical size ("x-height 0.40 in"), never just S/M/L.

**Layout and pagination.**

- Page: US Letter (8.5 × 11 in), portrait default, landscape optional; margins 0.5 in default
  (0.4–0.75 in setting). Printable width is computed in inches; line breaking is done by the
  layout engine in inches, never by CSS flow, so preview and print cannot diverge.
- Words are unbreakable units. A word wider than the printable width is split at a box boundary
  only as a last resort, with a visible continuation mark, and the UI warns instead of silently
  shrinking anything. Box size never auto-shrinks to fit.
- Pagination is exact: the preview shows page breaks, page count, and "N sentences / M words";
  what paginates in preview is what prints. No orphan control beyond keeping a paragraph's first
  line with its second when both fit the page — and if that rule ever surprises, it is a bug, not
  a feature.
- Optional header line on the printed sheet: name/date blanks (setting, default off) and an
  optional title. No page numbers by default, no app branding, no URL footer. The sheet should
  look like it came from school, not from an app.

**Rendering.** Each page renders as one SVG with inch units (`width="8.5in"` etc.), used identically
for screen preview (scaled by CSS) and print (`@page` size set to match, one SVG per printed
page, all app chrome hidden). This is the mechanism that guarantees preview = print; do not
replace it with HTML/CSS box layout. Trace glyphs are positioned per box;
Copy model letters are positioned per box too (one letter centred over each box, Dec 20, 2026).

## Modes

- **Trace:** dotted trace letter centered in each box. The box is still drawn in full — tracing
  inside the spatial plan, not instead of it.
- **Copy:** solid model word directly above its boxes (near-point copy; no looking up at a board
  or a separate card), boxes empty.
- **Boxes only:** empty shaped boxes, no model. On screen only, a press-and-hold "peek" reveals
  the model word for that line; peek never prints.
- **Repeat rows:** setting 1–3 rows per sentence block, each row independently assignable a mode,
  with presets "Trace → Copy", "Copy → Boxes", "Trace → Copy → Boxes". Default is **Trace → Copy**
  (Nick, Dec 19, 2026): trace it, then immediately write it. Copy-only and Boxes-only are the
  progression after that.
- **Case handling:** text is used as spoken/typed by default. Optional parent setting to force
  lowercase or sentence-case the sheet (for letter-formation practice) — applied to the sheet
  only, shown in preview, and the original text is never overwritten.

## Speech input

- Browser Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`), `en-US`. Tap mic to
  start, tap again to stop; auto-stop on a long silence is acceptable if the transcript is kept.
  A clear recording state (pulsing mic + "Listening…") and an obvious way to cancel without
  losing existing text. Dictation appends at the cursor or replaces all, chosen by two labeled
  buttons, never guessed. **Interim results are a bonus, not an assumption:** where the browser
  sends them, show them live; where it does not (Edge, verified below), the transcript appears
  when recognition ends, and the listening state must make that feel intentional, not broken.
- **Edge findings (Phase 0 spike, Nick's PC, Edge 159, Dec 19, 2026):** recognition works (final
  results, confidence 1.00, no errors — the silent no-op failure mode did not occur), but it sent
  **zero interim results** in both tests, endpointed aggressively (speech ended ~0.5–1 s after
  `speechstart`, committing only the first word of a sentence), and `continuous=true` did not
  change that behavior. **Isolation test (Dec 19, 2026): Windows voice typing (Win+H) transcribed
  "Many people help me write" flawlessly on the same mic, so the truncation is Edge's speech
  endpointing, not the microphone.** Phase 2 therefore emulates continuous listening in Edge:
  while listening mode is on, recognition auto-restarts on `end` and each final chunk appends to
  the transcript, until he taps stop — with restart guards (no restart after an error, after
  stop, or in a tight loop with no speech). Append-mode dictation is the easy path, one sentence
  (or fragment) per burst, never losing a committed chunk. Windows voice typing into the text
  area is also a verified-working dictation path on the PC and should be mentioned in the parent
  settings. Read-back is healthy: 50 English `speechSynthesis` voices on Nick's PC (3 local,
  47 cloud).
- **Watchdog:** some browsers expose the interface and then silently never return results. The
  watchdog must **not** be timed from the mic tap — a child hesitating before speaking would
  false-fire it (this exact false-fire happened in the Phase 0 spike: speech started at +3.46 s,
  a 4 s from-click watchdog fired at +4.02 s, the final result arrived at +4.11 s). Arm it from
  `speechend` (no result/error within ~4 s after speech ends = failure) and from a generous
  no-speech-at-all timeout (~15 s of silence after `audiostart` = gentle "I didn't hear
  anything" prompt, not an error). On a real failure, stop and show a plain message with the
  typing/paste path highlighted. Feature-detecting the constructor is not proof speech works.
- **Read-back:** `speechSynthesis` reads the transcript aloud on demand, and tapping a word in the
  transcript speaks that word. This is how he checks the app heard him correctly without having to
  decode the text himself.
- **Editing:** the transcript is a large, plain text area. No autocorrect, autocomplete, or
  spell-check squiggles imposed by the app (disable them via attributes where the browser allows).
  Undo for the last dictation chunk and for Clear. Clear requires a confirm if the text is long.
- **Privacy, stated in the parent settings in plain words:** with browser speech recognition the
  audio is processed by the browser vendor's service (Google in Chrome, Microsoft in Edge, Apple
  in Safari), not by this app; the app stores no audio and sends nothing anywhere else. If that is
  ever not acceptable, the fallback is typing/OS dictation, and a self-hosted transcription path
  is a separate decision for Nick (see Out of scope).
- iOS reality: speech recognition exists in Safari (iOS 14.5+) but is unreliable inside installed
  PWAs and webviews, and mic permission prompts recur. The app must remain fully usable on iPad
  with the OS dictation keyboard into the text area; do not promise in-app mic on iPad until the
  iPad phase proves it on the actual device. Speech sits behind a small internal interface
  (start/stop/interim/final/error) so the iPad path — browser API, OS dictation, or something
  else — can change without touching the UI or the box engine.

## Fonts

- **Model font:** a literacy print face with single-story `a` and `g` and unambiguous `I/l/1` —
  Andika (SIL OFL) is the default candidate. Verify license and bundle the font with the app; no
  Google Fonts CDN dependency at runtime.
- **Trace font:** Dot Trail (SIL OFL 1.1, single-story `a`/`g`), verified glyph-by-glyph in
  Phase 0 (Dec 19, 2026): every a–z, A–Z, 0–9, and punctuation glyph clean, no malformed
  skeletons, no fallback needed. Note its metrics render ~75–80% as tall as Andika at the same
  CSS font-size, so Phase 1 sizes the trace font independently to match the physical inch
  boxes — never assume the two fonts share metrics. KG Primary Dots and similar teacher fonts are
  personal/classroom-use only; do not bundle them in a public repo. Whatever ships, its license
  file ships in the repo.
- Phase 0 confirms the letterforms match what he is taught at school (print style, `a`/`g` form,
  whether cursive is expected). If the school style differs, font choice changes before Phase 1,
  not after. Start-dots / stroke-order arrows are **not** in v1; they are a later option only if
  Nick or an OT asks, because wrong start points teach wrong habits.

## App shape

- **One screen.** Header (app name, settings button), mic button + transcript area, mode and size
  controls, sticky Print button, live paginated preview. Parent settings in a drawer/sheet:
  size, orientation, margins, border weight, word gap, line gap, baseline rule, start marker,
  name/date header, case handling, repeat rows, font size of model row, and the speech privacy
  note. Kid-facing controls stay limited to mic, mode, and print.
- **Persistence:** settings, last text, and mode/size survive reload via versioned `localStorage`.
  No accounts, no sync, no server state in v1. Export/import of settings as JSON is a Phase 4
  nicety, not a v1 requirement (the storage shape is export-ready from Phase 1).
- **Stack:** TypeScript + React + Vite + Tailwind, matching Nick's other projects, as a static
  PWA (installable, works offline after first load except speech recognition). No backend process,
  no database. The box/layout engine is a pure TypeScript module with its own tests, independent
  of React.
- **Hosting (Nick, Dec 19, 2026 — updated in Phase 2):** HTTPS is required for mic access.
  Hosted on **Cloudflare Pages** (project `dynamic-handwriting-boxes`, live at
  `https://dynamic-handwriting-boxes.pages.dev/`, custom domain `https://boxes.nickweseman.com`),
  auto-deploying from GitHub `master` (`npm run build` → `dist/`). No PC server process and no
  Cloudflare Tunnel (app is 100% static with no backend and no personal data). **The site is
  public — no Cloudflare Access, now or later** (if a teacher/OT needs it, they just open the URL).
- **Devices:** v1 target is Edge on Nick's Windows PC (it is his browser; warn before any
  browser-task download, per his standing rules). iPad Safari is the planned second device
  (Phase 3); iPhone is not a target. See the iPad-ready constraints below — they bind v1 code even
  though iPad verification comes later.

**iPad-ready constraints (bind every phase, verified in Phase 3)**

- Responsive layout from day one: the one-screen UI must work at iPad portrait (~768–820 CSS px)
  and landscape (~1024–1180 CSS px) widths with no horizontal scrolling, checked in device
  emulation during Phase 1 even though real-iPad sign-off is Phase 3. Preview SVG scales to fit;
  printed size never depends on screen size.
- Touch-first controls: every kid-facing target at least 48 × 48 CSS px, no hover-only, right-click,
  or keyboard-shortcut-only actions, no drag interactions required for core flow. Mouse and keyboard
  still work fully on PC.
- No Edge/Windows-only web APIs in the core path. Anything Chromium-specific (including speech
  recognition quirks) sits behind feature detection with a working Safari fallback.
- Print path must be AirPrint-compatible: standard `@page` + inch-unit SVG only, no print tricks
  that depend on the Windows print dialog. Calibration is re-verified through AirPrint in Phase 3.
- PWA manifest, icons, theme color, and safe-area insets are in place from Phase 1, so "Add to Home
  Screen" on iPad is a verification step later, not a retrofit. Mic-permission behavior in an
  installed iPad PWA is a Phase 3 spike item; if in-app mic fails there, the Safari-tab and
  OS-dictation paths must still be first-class.
- Settings/text storage uses a versioned, exportable JSON shape from the start, so moving between
  PC and iPad later is an export/import, not a migration project. No sync is built until asked.

## Print requirements

- `@page` size/orientation matches the sheet setting; margins in CSS are zero and page padding is
  drawn inside the SVG, so browser print margins cannot rescale the boxes. The print dialog's Scale
  must be set to "Actual size" (not "Fit to printable area") — the calibration page exists to catch
  exactly this.
- **Calibration page:** one click prints a test sheet with a 1.000-inch square, a 6-inch ruler, and
  one sample row at the current size. Exit criteria for Phase 1 include Nick measuring it with a
  physical ruler.
- Grayscale-safe: every cue (start marker, baseline, mode) works in black-and-white. Color, if
  used on screen, is decoration only.
- PDF is the browser's print-to-PDF. No server-side PDF generation in v1.
- Printer selection, copies, paper tray, and duplex are the OS print dialog's job (Nick,
  Dec 19, 2026); the app does not duplicate them, hardcode a printer, or need to know which
  printer will be used. Calibration is per-printer: if a different printer is ever used, re-run
  the calibration page once on it.

## Data model and rules

- `SheetSettings` (versioned): mode/repeat rows, x-height inches, orientation, margins, border
  weight, word gap, line gap, baseline on/off, start marker on/off, header on/off, case handling.
- `Sheet`: id, created/updated timestamps, title (optional), text, settings snapshot. In v1 only
  the current sheet exists; the saved-sheets library is Phase 4. The type is defined now so Phase 4
  is additive.
- Text is stored exactly as entered. Layout is always derived, never stored.
- No child name, school, sentences, or photos in the repo, fixtures, screenshots, or commit
  messages. Test sentences are invented and generic.

## Out of scope

- On-screen stylus/finger writing inside the boxes, handwriting recognition, or scoring his
  writing. Paper first; revisit only if Nick asks after real use.
- Gamification, streaks, rewards, accounts, classrooms, sharing links, or analytics.
- AI rewriting, grammar correction, sentence starters, or generated practice content. His words.
- Self-hosted or paid transcription (Whisper API, Gemini audio, local whisper.cpp) in v1. Browser
  speech + typing first; revisit only if Phase 0/2 shows browser speech is not good enough on his
  devices, and only with Nick's explicit approval (cost and child-voice privacy both apply).
- Cursive mode in v1 (a dotted cursive OFL font exists if it is ever wanted).
- Native iOS/Android apps.

## Phases

Each phase ends with its exit criteria met and Nick's sign-off before the next starts. Record
status, decisions, and gotchas in `AGENTS.md` in the same commit as the work.

0. **Verify and decide.** No app code. (a) Speech spike: a throwaway page proving
   `SpeechRecognition` interim + final results, or documenting its failure, in Edge on Nick's PC
   (the v1 target); a quick iPad Safari check is welcome but not blocking. Same for read-back
   voices. (b) Font check: Andika + Dot Trail licenses verified, letterforms compared against
   what he is taught. (c) Nick answers the blocking open questions (measured box size of the
   sheets that already work, school letter style, hosting/subdomain, repo visibility). Exit: Nick approves the plan, defaults, and hosting in writing; findings recorded
   in `AGENTS.md`.
1. **Box engine + typed sheet + print.** Pure layout module (classification, geometry, wrapping,
   pagination) with exhaustive unit tests; one-screen UI with typing/paste, modes, repeat rows,
   size presets + slider, settings drawer, localStorage persistence; SVG preview and print;
   calibration page; layout checked at iPad portrait/landscape widths in emulation. Exit: Nick
   types a multi-sentence paragraph on the PC, prints it, measures the calibration square at
   1 inch with a ruler, and his son writes in the boxes at a size Nick accepts.
2. **Speech + read-back + hosting (PC).** Mic flow with interim transcript, append/replace,
   watchdog fallback, undo, read-back and tap-a-word; deployed to the chosen host with HTTPS;
   verified end-to-end on the PC from speak to printed page. Exit: his son speaks a sentence
   himself at the PC, sees his words, and prints the sheet with at most one adult assist.
3. **iPad enablement.** Verify on the real iPad: Safari-tab mic, installed-PWA mic behavior and
   permission prompts, OS-dictation path, touch layout in both orientations, AirPrint output with
   calibration re-measured. Fix what verification finds; no new features. Exit: his son speaks or
   dictates a sentence on the iPad and prints a correctly sized sheet via AirPrint with at most
   one adult assist — or the specific iPad blocker is documented in `AGENTS.md` with the best
   working path (e.g. Safari tab + OS dictation) verified instead.
4. **Library and lists (only if Nick asks after real use).** Saved sheets (local), reprint,
   spelling-list mode (paste one word per line → card layout like the reference site), settings
   export/import JSON. Exit: defined when/if the phase is approved.
5. **Fading extras (only if Nick asks).** First-letter hints, per-word mode overrides, start-dots,
   on-screen stylus practice. Each item is its own approval; none is assumed by this spec.

## Acceptance examples (must all lay out correctly)

- `Many people help me write.` — capitals tall, `p`/`y` below baseline, period in its low box.
- `I don't like it.` — apostrophe high box, `I` narrow tall, `t` tall narrow.
- `My dog, Spot, has 3 balls!` — comma low boxes attached to words, digit tall, `!` tall narrow.
- A two-paragraph text with a blank line between paragraphs.
- One very long word (e.g. `extraordinarily`) at Large size in portrait — split with continuation
  mark and warning, never shrunk.
- Empty text, whitespace-only text, and text with emoji — no crash, sensible empty state.

## Approved decisions

- **User and devices (Nick, Dec 19, 2026):** the app is for his 7-year-old son in 2nd grade.
  Start PC-only; an iPad version is wanted later and no design decision may kill it (see
  iPad-ready constraints).
- **Branch (Nick, Dec 19, 2026):** `master`, not `main`. Spec files pushed to `master` as
  `a92f628` on Dec 19, 2026; `main` deleted, `master` is the only and default branch.
- **Phase 0 answers (Nick, Dec 19, 2026):** printer chosen in the OS print dialog, no
  printer-specific code; box size default Large (0.50 in x-height) until measured/adjusted after
  the first real print at Phase 1 exit; print letter style (not cursive), single-story `a`/`g`
  target, Andika + Dot Trail proceed as candidates with every Dot Trail glyph inspected (its
  skeletons were AI-drafted) and light-gray Andika as the trace fallback; hosting
  `boxes.nickweseman.com` via Cloudflare Tunnel + Access from the PC, no public static host; repo
  stays public; default mode Trace → Copy; name/date header off by default; teacher/OT sharing
  possible later via Cloudflare Access. **Phase 0 verification complete Dec 19, 2026:** Edge
  speech spike run (findings in Speech input above; truncation isolated to Edge endpointing, mic
  verified flawless via Windows voice typing), and Nick accepted the full glyph-by-glyph font audit
  for Andika v7.000 + Dot Trail v1.000 (no light-gray Andika fallback needed; Dot Trail sized
  independently in Phase 1; capital `J` classified Tall). Phase 0 summary recorded in `AGENTS.md`,
  and Nick approved Phase 0 sign-off on Dec 19, 2026 to start Phase 1.
- **Theme-ready UI (Nick, Dec 19, 2026):** Build the UI with all colors and fonts flowing through
  CSS variables (no hardcoded palette in components), without building any themes yet, so a future
  theme layer does not require a retrofit.
- **Default box size changed to Medium 0.40 in (Nick, Dec 19, 2026):** After physical print
  verification in Edge (calibration square measured exact `1.00 × 1.00 in` at Scale = Actual size),
  Large (`0.50 in`) felt too big on paper and spilled a short paragraph onto 2 sheets. Medium
  (`0.40 in`) is now the default for fresh installs/reset; Large remains available as a preset.
- **Copy-mode model words use Andika Bold + 96-unit/in SVG viewBox (Dec 19, 2026):** Physical print
  revealed pale Copy-mode model words in Edge print preview and on paper due to sub-1px SVG
  `font-size` in `viewBox="0 0 8.5 11"` triggering Chromium/Skia print thinning (plus `#111111`
  halftoning and Regular weight). Fixed by scaling SVG `viewBox` to 96 units/inch (`816 × 1056`)
  while keeping exact `width="8.5in" height="11in"`, bundling `Andika-Bold.woff2` (same SIL OFL
  1.1 family) for Copy-mode model words, pure `#000000` fill, and `print-color-adjust: exact`.
- **Phase 1 sign-off: PASS (Nick, Dec 19, 2026):** Physical print verified on Canon MF3010 in
  Edge at Scale = Actual size: calibration square exact `1.00 × 1.00 in`, boxes/model words/start
  dots solid black after dark-mode inversion fix (`e6c216a`), Medium (`0.40 in`) default confirmed
  good on paper. Phase 1 is closed.
- **Hosting changed to public Cloudflare Pages, no Access (Nick, Dec 19, 2026 — final):** Replaced
  PC + Cloudflare Tunnel plan with **Cloudflare Pages** project `dynamic-handwriting-boxes`
  (`https://dynamic-handwriting-boxes.pages.dev/`, custom domain `https://boxes.nickweseman.com`),
  auto-deploying from GitHub `master` (build command `npm run build`, output directory `dist`).
  No always-on PC server or tunnel. **Site is public — no Cloudflare Access, now or later** (no
  personal data, avoids Access trial-and-error friction).
- **Phase 2 sign-off: PASS (Nick, Dec 19, 2026):** Verified end-to-end in Edge on Windows 11 at
  `https://boxes.nickweseman.com` (live on Cloudflare Pages, public, no Access): footer build
  marker accurate, son spoke a sentence, exact words appeared, boxes generated, read-back worked,
  and print was clean. Phase 2 is closed; Phase 3 (iPad enablement) is next. Everything else in
  this spec is still a draft for Nick's review; further decisions he approves get recorded here
  with dates, and until then the defaults above are proposals, not requirements he has signed.
- **Phase 3 approved for now (Nick, Dec 19, 2026):** iPad enablement is accepted as it stands.
  The real iPad verified the Safari tab, the Home Screen app and offline launch, and the AirPrint
  calibration. A normal iPad sheet print and the formal exit run were not separately reported.
- **iPad AirPrint print geometry (Nick, Dec 19, 2026, Phase 3; verified on paper):** iOS Safari
  ignores `@page` size and rescales the printed page, so on iPad only each printed page is an SVG
  about 7.06 × 9.0 in showing a 7.5 × 9.5625 in region of the page drawn at 16/17. iOS enlarges it
  by 17/16, giving true size. iPad layout margins are at least 0.55 in at the sides and 1.05 in at
  the top and bottom, so fewer words fit per page on iPad, and the iPad preview paginates the
  same way. Box sizes never change. Print is triggered inside the tap so Safari does not block
  it. Verified on Nick's iPad and Epson ET-2800 (build `1266cac`): calibration square exactly
  1.00 in, 6 in ruler 6 in, one sheet. PC/Edge printing is unchanged (8.5 × 11 in). The factor is
  specific to this printer and iOS, and calibration stays per printer. Landscape on iPad is
  unmeasured; use portrait.
- **Model words above or below the boxes (Nick, Dec 19, 2026, requested during Phase 3):** parent
  setting "Model words (Copy mode): Above the boxes / Below the boxes", default **Above**. Stored
  as `SheetSettings.modelPosition` (`'above' | 'below'`, sanitized; older saved settings load as
  Above). Copy-row height is identical either way, so pagination does not change; below, the
  model baseline drops an extra 0.14 × H so ascenders clear the descender boxes. Applies to
  preview, print, and the calibration sample row.
- **Outline trace letters and start dots (Nick, Dec 19, 2026 — redesigned & approved `f91716a`):**
  Trace letters default to custom rounded-tube SVG vector outlines (`a–z`, `A–Z`, `0–9`) modeled
  directly on Nick's reference drawings (`0.25 × H` wide pencil-friendly tube, crisp `0.9 pt`
  floor border, solid black start dots per stroke, hollow Andika Bold fallback for punctuation;
  Dot Trail dotted letters stay available as a setting). No third-party start-dot font is bundled
  (known ones are personal-use only). Start dots default **on**. Trace rows draw no boxes, only the
  letters (Nick, Dec 19, 2026), each still placed over its Copy-row box. Nick reviewed and approved
  the final `/?startdots` chart on Dec 19, 2026 (`f91716a`), added a **Start-Dot Chart** link to
  the main page utility row (`42e5592`), and removed the left-of-line start marker dots from sheets
  (`showStartMarker` forced off, removed from `SheetSvg` and `SettingsDrawer`, `72bcc99`).
- **Letterform, guide-line and model-word changes (Nick, Dec 20, 2026):** capital `I` has top and
  bottom bars (3 start dots: stem, top bar, bottom bar); `t` and `f` are wider and taller (t stem
  and f hook rise a bit above the other tall letters and the crossbars sit a bit below the
  x-height line, for a longer stroke above the bar; approved; `h` matches with the same height
  and a slightly lower arch, also approved Dec 20, 2026), and their boxes, with
  `I`'s, moved from narrow (0.48) to default width (0.82); `b`/`d` bowls sit lower so the stem
  above the loop is longer. Optional dashed **middle** (x-height) and **top** guide lines join the
  baseline (settings `showMidLine`/`showTopLine`, default off); on Copy/Boxes rows they sit at the
  x-height and tall box tops, on Trace rows at the trace letters' x-height and cap height. Copy
  model words are no longer Andika text centred on the word: each letter is the same vector
  letterform as the trace letters, drawn solid and centred over its own box (Andika Bold only for
  punctuation), so the model lines up with the boxes letter by letter.

- **50% midline proportions, wider capital `N`, and multi-line comparison calibration (Nick,
  Dec 20, 2026):**
  - **50% middle dotted line:** both Copy/Boxes rows and Trace rows now place the middle dashed line
    at exact 50% between baseline and top. Box ascender height changed from `1.6 × H` to `2.0 × H`
    (`ASCENDER_MULT = 2.0`, x-height `1.0 × H` = 50%; `PUNCT_HIGH_BOTTOM_MULT = 1.55`). Vector trace
    glyphs (`src/lib/traceGlyphs.ts`) re-proportioned to cap/ascender `1.40 × H` (`-130` centerline,
    outer `-140`) and x-height `0.70 × H` (`-60` centerline, outer `-70`, exact 50% of cap), with
    tube width `20` units (`R = 10`) and `MODEL_GLYPH_SCALE = 0.58` / `MODEL_STROKE_UNITS = 11`.
  - **Wider capitals & capital `N`:** all capitals `A–Z` widened slightly (`~92–98` outer units,
    `WIDTH_MULT_UPPER = 0.94` for standard capitals except `I` at `0.82`); `N` widened to
    `centerBoundsX: [-46, 46]` (outer 112 vs `W`'s 128) with `WIDTH_MULT_N = 1.10` in
    `src/engine/widths.ts`.
  - **Multi-line comparison calibration (`/?compare`):** new parent calibration page
    (`src/components/CompareCalibration.tsx`, `src/components/CompareCalibrationSvg.tsx`, pure
    layout in `src/lib/compareLayout.ts`) linked as **Compare Lines** from the main utility row and
    Settings drawer. Lets a parent enter one short phrase (generic default `"New Warm Day"`),
    independently configure up to 3 lines (size preset/slider, mode, guide lines, trace style/dots,
    model position/size, word gap, border weight), preview them stacked on one US Letter page with
    per-line settings labels, and print them all on one sheet at exact physical size (including
    iPad AirPrint crop support). Never auto-shrinks; warns if the 3 lines overflow one page.
- **Kid Mode main screen + 4 kid-selectable themes (Nick, Dec 30, 2026 — superseded same day by
  World redesign below):** Replaced by the 4-World redesign below.
- **World redesign for Kid Mode (Nick, Dec 30, 2026 — approved, supersedes the old 4-theme spec):**
  Replaces the palette-only themes (Ocean/Space/Dino/Sunshine) with 4 original interactive Worlds
  (**Dino Dig**, **Space Mission**, **Ocean Dive**, **Builder Blocks**; saved `sunshine` migrates
  automatically to `builder`) featuring original inline SVG mascots, scenic backdrops, screen-only
  decorated letter-box frames, world-specific print celebrations, and 6 inline SVG stickers per
  world (24 total, persisted in `dhb:v1:stickers`, awarded once per unique normalized
  `sentence + world` on print invocation, resettable in Parents). No third-party IP, no external
  assets, no new dependencies.
  - **Frozen print output:** All world art, mascots, decorated frames, stars, celebrations, and
    stickers are screen-only (`.no-print`); printed SVG geometry, inch sizing, calibration square,
    and pure-black protections are untouched.
  - **Fixed action button colors across all 4 worlds:** Speak = orange (`#f97316`), Read to Me =
    blue (`#2563eb`), Print = green (`#16a34a`), New Sentence = pale neutral (`#f1f5f9`).
  - **Picture-first 1-2-3 layout & empty fresh load:** Fresh load always starts empty (`Tap to
    Speak!`, mascot pointing at the mic; only settings/world/stickers/sound persist across loads).
    At `1024×768`+ controls sit on the left and decorated on-screen letter boxes immediately on the
    right above the fold (stacked in narrow/portrait). Numbered step badges (`1 Say it`, `2 Hear
    it`, `3 Print it`), speaker icons on every word chip with staggered pop-in (`~80ms`) and
    karaoke highlighting during Read to Me, purely celebratory word stars near the mascot, and a
    Silly-Sentence Dice button (`28` original short decodable sentences, no repeats until
    exhausted, no auto-mic/auto-read). `"New Sentence"` clears to empty with Undo without starting
    listening; bottom row slots stay fixed.
  - **Parents gate & controls:** Parents button requires a `1.5s` hold (pointer or keyboard
    `Enter`/`Space`) with a visible progress ring; the `Build <sha>` stamp lives inside the Parents
    drawer only. Parents drawer adds a **Sound effects** toggle (`dhb:v1:sound`, respected by all
    synthesized Web Audio chimes) and **Reset stickers**. All animations respect
    `prefers-reduced-motion: reduce`.
- **World redesign delta polish (Nick, Dec 30, 2026 — approved polish pass on live build `c201074`):**
  - **Sticky bottom action bar:** Always-visible bottom bar holding the 5 fixed-color actions
    (`Speak` orange `#f97316`, `Read to Me` blue `#2563eb`, `Print My Boxes` green `#16a34a`,
    `New Sentence` pale `#f1f5f9`, `Undo` pale `#f1f5f9`) so Print and every action stay above the
    fold with zero page scroll at `1024×768`, `1366×768`, `1920×879`, and `768×1024` portrait for
    typical 5–8 word sentences.
  - **One preview only:** Removed the plain `Paper Sheet Preview` from the kid screen and moved it
    behind Parents as a `"Show paper preview"` toggle (default off); print output is unchanged.
  - **Auto-fit screen preview (`computePreviewCrop`):** Screen-only decorated box preview crops
    tightly to laid-out blocks and auto-fits 1–2 line sentences with zero inner scrollbar or
    clipped rows; longer paragraphs scroll with a kid-styled scrollbar; preview scroll resets to
    top on every sentence change, dice roll, world switch, and Undo; `"My Boxes"` heading sits in a
    non-scrolling top rail.
  - **Bigger world picture cards & dice:** World selector uses picture cards `>= 64px` tall with
    `>= 40px` mascot portraits and obvious selected ring + star badge + mascot wave; Dice button is
    `>= 56px` tall with prominent icon and `"Silly sentence"` label.
  - **Collectible sticker strip:** Labeled `"Print to earn stickers!"` with a printer icon;
    unearned slots show a soft silhouette with a sparkle/`?` mystery badge and earned slots show
    full color; tapping the strip makes the mascot point at Print (`point-print`) and nudges the
    Print My Boxes button.
  - **Single clear path & de-formed left card:** Removed the `Clear` button (`New Sentence` +
    `Undo` is the sole clear path; typing/paste stays functional), removed the textarea resize
    handle (`resize-none`), enlarged `1 Say it` / `2 Hear it` / `3 Print it` step labels, and
    replaced the `"Handwriting Boxes"` header title with the active world's name and mascot.

## Open questions

Blocking Phase 1 (Nick to answer; defaults in this spec let work start if he prefers):

- [x] Which son / grade: 7 years old, 2nd grade (Nick, Dec 19, 2026). Name stays out of the repo.
- [x] Primary device: PC first, iPad later and must not be designed out (Nick, Dec 19, 2026).
- [x] Printer: chosen in the OS print dialog each time (Nick, Dec 19, 2026); no printer-specific
      code or configuration. AirPrint from iPad uses the same dialog model in Phase 3.
- [x] Box size: Large (0.50 in x-height) default; measure/adjust after first real print (Nick,
      Dec 19, 2026).
- [x] School letter style: print, single-story `a`/`g` target (Nick, Dec 19, 2026); swap fonts
      later if a school worksheet shows a different form.
- [x] Hosting: **Cloudflare Pages** (`dynamic-handwriting-boxes`, custom domain
      `https://boxes.nickweseman.com`) auto-deploying from GitHub `master`, **public / no
      Cloudflare Access**; repo stays public (Nick, Dec 19, 2026; updated in Phase 2 from PC Tunnel).
- [x] Default branch: `master` (Nick, Dec 19, 2026). `main` deleted; `master` is the only and
      default branch.

Non-blocking:

- [x] Default mode: Trace → Copy repeat (Nick, Dec 19, 2026).
- [x] Name/date header: off by default, clean sheet (Nick, Dec 19, 2026).
- [x] Teacher/OT link: site is public (no Cloudflare Access), so sharing the URL works directly;
      no v1 scope change (Nick, Dec 19, 2026).

## Sources

- Reference printable: https://www.createprintables.com/letter-box-word-copy-trace/
- Web Speech API support and quirks (Chrome/Edge/Safari; iOS PWA limits; Edge silent-failure
  history): MDN `SpeechRecognition`; caniuse "Speech Recognition".
- Andika (SIL OFL, literacy letterforms, single-story `a`/`g`): https://software.sil.org/andika/
- Dot Trail dotted trace font (SIL OFL 1.1): https://www.casper.tw/free-fonts/dot-trail/
- Dysgraphia support background (separating composing from transcription, adapted paper with
  visual cues for letter placement, reduced copying, speech-to-text as accommodation):
  https://www.letterschool.com/en/dysgraphia
