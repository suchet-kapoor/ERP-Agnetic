# Visual redesign: "Reel"

Goal: feels like video, almost no reading. One page, 16 full-screen looping
generative scenes (canvas 2D), one poke-interaction per scene, details on demand.
No images, video, external requests or dependencies. No emoji.
Music is a playlist of openly licensed songs (mp3/ogg in `src/site/audio/`, see Music below), played by one global player.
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
- Each reel: `<canvas class="scene" aria-hidden="true">`, `<p class="timecode">` (dateShort + place), `<h2 id="h-<id>">` huge name (newYearName), `<p class="line">`, `<div class="actions">` holding `<button class="more" aria-expanded>`; the sheet is a `<dialog>` or `<div role="dialog">` with summary, traditions, funFact, sources, whenText (focus trapped, Esc closes, focus restored).
- Cold-open reel at top: title "Sixteen new years" + hint. Chapter dots `<nav aria-label="Places">` of 16 `<button>`s (>=44px target).
- Without JS: scenes are blank dark panels, text and `<details>` are fully usable, no dead controls.
- Scripts in order: scenes/*.js, engine app.js, player.js (all deferred), plus the inert `<script type="application/json" id="playlist">`.
- One footer after `<main>`, outside the reels: the note "Songs are openly licensed; see credits.", a "Music credits" button (`data-js-only`) that opens `<dialog id="credits">`, and a `<details class="credits-nojs">` with the same list for no-JS. Each entry: title, artist, attribution, license link, source link (CC-BY needs this). Hash `#<id>` syncs with the active reel.
- Engine: one rAF loop only for the reel >=60% visible; paused when hidden; 30fps cap; DPR<=2; canvas <=1280px long side; auto-halve work if frame >24ms for 1s (expose `input.quality` 0.5|1). prefers-reduced-motion: draw each scene once at `stillT`, no loop, no smooth scroll.
- Keyboard parity for every pointer feature: ArrowKeys move input.x/y, Space/Enter = down/tap, PgUp/PgDn/Home/End move between reels, Esc closes sheet.

## Music (src/site/player.js, src/site/audio/)
**Playlist.** `src/site/audio/playlist.json` is an array (or `{ "tracks": [...] }`) of
`{ id, title, artist, file, lang, license, licenseUrl, sourceUrl, attribution }`. `id` is kebab-case and unique,
`file` is a plain file name in `src/site/audio/` ending in `.mp3` or `.ogg`, `lang` is `en` or `hi`, both URLs are `https://`.
`scripts/build.mjs` validates it (the build fails with a message naming the track), inlines the normalised list
(`src` = `audio/<file>`) into `<script type="application/json" id="playlist">`, and copies the listed files to `dist/audio/`
(`playlist.json` itself is not copied). `NY_AUDIO_DIR` points the build at another folder (tests use `test/fixtures/audio-playlist/` until real audio exists).

**Capsule.** One `<div class="player" role="group" aria-label="Music player" data-js-only hidden>` inside `<header>`, outside every reel,
`position: fixed` top-left (clear of the right-edge chapter dots and the bottom-left titles). Four icon-only buttons in order:
Previous, Play/Pause (label toggles `Play`/`Pause`, `aria-pressed`), Next, Stop; inline SVG, `aria-label`, 44x44 px, `:focus-visible`.
Flat colour from the active reel (`--ink` on translucent `--bg`; player.js copies the reel's palette on `ny:activate`).
Resting opacity 0.45 (never below 0.35), full on hover, focus-within, touch (`hover: none`) and for 3s after any interaction or track change.
A 3-bar CSS equalizer animates only while playing and is off under `prefers-reduced-motion`. A one-line mono label ("title - artist") fades in on hover, focus and track change.

**Behaviour.** `new Audio()` is created lazily on the first Play (click, or the `M` key), `preload = 'none'`, volume 0.8, never autoplay, nothing stored.
Next/Previous wrap. While paused they only change the selection. `ended` advances. An `error` skips to the next track; after one full loop of failures it pauses and shows "Track unavailable".
Stop pauses, rewinds to 0 and resets to track 1. `M` toggles play/pause unless focus is in an input. Media Session metadata and handlers (play, pause, previoustrack, nexttrack, stop) are set inside try/catch.
Music may continue in a background tab.

## Adding your own song
Copy an `.mp3` or `.ogg` into `src/site/audio/`, add an entry to `src/site/audio/playlist.json` (fields above, with the license and source), run `npm run check`.

## Anti-slop (enforced by test/slop.test.mjs, run in `npm test` and the pre-commit hook)
See docs/SLOP.md.
