# New Year Around the World: Spec ("Reel" redesign)

## Goal
A single full-screen, scroll-snapping page: 16 looping generative scenes, one per
small or lesser-known place (no Times Square, Sydney Harbour, London, Dubai), with
almost no reading. Details sit behind a "More" sheet. Visual rules: docs/DESIGN.md,
docs/SLOP.md, docs/SCENES.md.

## Requirements
- R1 Data: `src/data/celebrations.json`, array of 16 entries covering all 7 regions
  (>= 2 each for North and South America, >= 1 for Oceania). Most entries name a
  specific small place.
- R2 Entry fields. Required, non-empty: `id` (kebab-case, unique), `country`, `place`,
  `region` (Africa | Asia | Europe | North America | South America | Oceania | Middle East),
  `newYearName`, `whenText`, `month` (1-12), `summary`, `traditions` (>= 2 strings),
  `funFact`, `sources` (>= 1 `https://` URL), `line` (<= 12 words, the only sentence on
  the scene), `dateShort` (<= 12 chars, e.g. "31 DEC"), `bg`, `accent`, `ink` (`#rrggbb`).
  Optional: `food` (omit if no verified dish). `emoji` is removed and rejected; no emoji
  anywhere.
- R3 At least 4 entries have `month` != 1. Dates differ per place; the page never claims
  that all places share one midnight.
- R4 Build: `npm run build` generates only `dist/index.html`, copies `style.css`, `app.js`
  and every `src/site/scenes/*.js` (to `dist/scenes/`; the directory may be missing or empty).
  There are no per-entry pages. The build validates every entry (fields, hex colours,
  line length, no emoji, https-only sources) and fails with a clear error. No runtime
  dependencies.
- R5 Order: `ORDER` in `scripts/build.mjs` lists every id once and sets the display order
  (a storyline by season, starting at Kiritimati and Gisborne; scenes alternate dark, warm
  and cool; the light Dhaka scene sits mid-way; adjacent accents differ by more than 25
  degrees of hue). The build fails if an id is missing, unknown or duplicated.
- R6 Page structure: cold-open header with `<h1>Sixteen new years</h1>` and a hint line;
  `<nav class="chapters" aria-label="Places">` with 16 `<button data-target aria-label>`
  (>= 44px, tinted dot, fixed on the right edge, `hidden data-js-only`); then `<main id="main">`
  with 16 `<section class="reel" id aria-labelledby>` carrying `data-bg/accent/ink` and inline
  `--bg --accent --ink`. Each reel has an `aria-hidden` canvas, timecode (dateShort + place),
  one `<h2>` (newYearName), the line, `<details class="nojs-more">`, `<button class="more"
  data-js-only hidden>` and `<dialog class="sheet">`. The details and the dialog hold the same
  content: whenText, summary, traditions, food, funFact, sources. Visible words per reel
  (title, line, timecode) <= 25.
- R7 Scripts: `scenes/*.js` in sorted order, then `app.js`, all `defer`.
- R8 CSS: system fonts only (serif for huge uppercase names at `clamp(3rem,13vw,11rem)`, monospace
  for timecodes, system sans for lines); no gradients, backdrop-filter or shadows in chrome;
  `scroll-snap-type: y mandatory`, 100svh reels; text on a flat 60% `--bg` band; 3px accent
  `:focus-visible` outline; skip link; targets >= 44px; sheet max-width 40rem, internal scroll,
  18px text; `prefers-reduced-motion: reduce` disables all animation, transition and smooth
  scroll; title entrance animation <= 600ms.
- R9 No JS: canvases are hidden, each reel is a solid colour panel with its text and a usable
  `<details>`; JS-only controls stay `hidden`. `app.js` adds class `js` to `<html>`
  (`.js .nojs-more` is hidden, `.js .scene` shown) and `is-active` to the active reel.
- R10 Accessibility: `<html lang="en">`, one `<h1>`, one `<h2>` per reel, skip link, visible
  focus, contrast ink on bg >= 7:1 and accent on bg >= 3:1, keyboard parity for pointer features.
- R11 No external requests (fonts, CDN, images, audio, video); HTML output escapes data.
- R12 Content accuracy: only widely documented claims; each entry cites sources.
- R13 Tests: `npm test` (node:test, no deps). `test/build.test.mjs` covers R2 to R11 for the
  generator; the slop and scene tests cover docs/SLOP.md.

## Out of scope
Backend, accounts, i18n, maps, search or filter UI.
