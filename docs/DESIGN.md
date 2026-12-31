# Visual redesign: "Reel"

Goal: feels like video, almost no reading. One page, 16 full-screen looping
generative scenes (canvas 2D), one poke-interaction per scene, details on demand.
No images, video, audio files, external requests or dependencies. No emoji.
Music is allowed only as in-browser synthesis (see Music below), never as files.
Facts stay in the data file; scenes are decorative (`aria-hidden`).
No claim that all places share one midnight: dates differ (Nyepi March, Willkakuti 21 June).

## Data (src/data/celebrations.json), new fields per entry
`line` (<=12 words, the only sentence on the scene), `dateShort` (e.g. "31 DEC"),
`bg`, `accent`, `ink` (hex). `emoji` removed. Existing `summary`, `traditions`,
`funFact`, `sources`, `whenText` go behind the "More" sheet.

## Scene API (src/site/scenes/<id>.js, one file per entry, file name = entry id)
Plain browser script (no modules), registers:
```js
(window.NYScenes = window.NYScenes || {})['<id>'] = {
  // draw one frame. Must be deterministic for same (t, input, seed). No timers, no rAF, no DOM, no Math.random (use rand).
  draw(ctx, w, h, t, input, rand) { ... },
  stillT: 3.0   // seconds value used to draw the reduced-motion still frame
};
```
- `ctx`: CanvasRenderingContext2D, already cleared by the engine to `bg`; draw in CSS pixels (engine scales for DPR). 
- `t`: seconds since scene became active (loops are the scene's job: use `t % period`).
- `input`: `{x, y, down, taps, dx, dy}`: x,y in 0..1 (pointer, or arrow-key driven), `down` true while pointer/Space held, `taps` count of taps/Enter presses since activation, dx/dy pointer velocity per second (0..~3).
- `rand`: seeded PRNG `() => [0,1)`, re-seeded per scene so frames are reproducible. Scenes may keep own state in a closure keyed on `t`, but must be a pure function of (t, input, seed) when input is idle.
- Palette: use the entry's `bg/accent/ink` (passed as `ctx.canvas.dataset.bg/accent/ink` and as `input.pal = {bg,accent,ink}`).
- Budget: <= 300 particles, <= 6KB per file, <= 2ms per frame idle. No text drawn on canvas.
- Poke: each scene must visibly react to `input.down`, `input.taps` or `input.x/y` (see docs/SCENES.md).

## Page contract (built by scripts/build.mjs into dist/index.html + assets)
- `<main>`: `<section class="reel" id="<id>" aria-labelledby="h-<id>" data-bg data-accent data-ink>` x16, 100svh, `scroll-snap-type: y mandatory`.
- Each reel: `<canvas class="scene" aria-hidden="true">`, `<p class="timecode">` (dateShort + place), `<h2 id="h-<id>">` huge name (newYearName), `<p class="line">`, `<div class="actions">` (flex row) holding `<button class="more" aria-expanded>` and `<button class="play" type="button" data-js-only hidden aria-pressed="false">Play music</button>`; the sheet is a `<dialog>` or `<div role="dialog">` with summary, traditions, funFact, sources, whenText (focus trapped, Esc closes, focus restored).
- Cold-open reel at top: title "Sixteen new years" + hint. Chapter dots `<nav aria-label="Places">` of 16 `<button>`s (>=44px target).
- Without JS: scenes are blank dark panels, text and `<details>` are fully usable, no dead controls.
- Scripts in order: scenes/*.js, engine app.js, music.js (all deferred; music.js is copied to dist when present, and a build test requires it).
- One footer note after `<main>`, outside the reels: "Music is synthesized in your browser, inspired by regional scales. It is not a recording." The "Play music" label is exempt from the 25-word reel count (kept to 2 words, and hidden until JS). Hash `#<id>` syncs with the active reel.
- Engine: one rAF loop only for the reel >=60% visible; paused when hidden; 30fps cap; DPR<=2; canvas <=1280px long side; auto-halve work if frame >24ms for 1s (expose `input.quality` 0.5|1). prefers-reduced-motion: draw each scene once at `stillT`, no loop, no smooth scroll.
- Keyboard parity for every pointer feature: ArrowKeys move input.x/y, Space/Enter = down/tap, PgUp/PgDn/Home/End move between reels, Esc closes sheet.

## Music (src/site/music.js)
Plain deferred script. On click of a reel's `.play`, it builds a synthesized ambient track for that place
(Web Audio oscillators and gain; AudioContext is created inside the click path only). The button toggles
`aria-pressed`; a second click stops. Never starts automatically; at most one track plays, and moving to
another reel stops it (any `ny:activate` handler must check the on-state first; see SLOP rule 15). No audio files, `<audio>`, or `new Audio(`.
Style: `.play` matches `.more` (flat, 3px border, min 44x44, `:focus-visible`). Pressed state is a filled
accent background; the build sets `--on` (black or white, whichever contrasts more with the accent, >= 4.5:1) as the text colour.

## Anti-slop (enforced by test/slop.test.mjs, run in `npm test` and the pre-commit hook)
See docs/SLOP.md.
