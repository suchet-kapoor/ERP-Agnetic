# New Year Around the World

A single scrolling page of 16 full-screen looping canvas scenes, one per New Year
celebration in a small or lesser-known place, including new years that don't fall
on 1 January (Nowruz, Tsagaan Sar, Enkutatash, Willkakuti, Nyepi and more).
Scroll or use PgUp/PgDn, poke each scene with the pointer or the arrow keys,
and open "More" for the facts and sources. No images, video, emoji,
external requests or runtime dependencies.

## Music
One small player sits at the top-left of every view: Previous, Play/Pause, Next, Stop (the `M` key
toggles play/pause). It plays openly licensed songs from `src/site/audio/` (list in
`src/site/audio/playlist.json`, credits in the footer dialog and `docs/AUDIO-LICENSES.md`). Nothing plays
until you press Play, and without JavaScript the player is hidden.

**Add your own song:** drop an `.mp3` or `.ogg` file into `src/site/audio/`, add an entry to
`src/site/audio/playlist.json` (`id`, `title`, `artist`, `file`, `lang` en|hi, `license`, `licenseUrl`,
`sourceUrl`, `attribution`), then run `npm run check`. The build rejects missing files, duplicate ids,
missing license info and non-https links.

- Design: `docs/DESIGN.md`, scene recipes: `docs/SCENES.md`, anti-slop rules: `docs/SLOP.md`
- Data: `src/data/celebrations.json` (every entry cites sources)
- Scenes: `src/site/scenes/<id>.js`, one file per data entry

```
npm test         # data, build, engine, scene and anti-slop tests (Node >= 20, no dependencies)
npm run build    # writes dist/ (open dist/index.html, or host on any static server)
npm run check    # test, then build
npm run hooks    # once per clone: enables .githooks/pre-commit, which runs npm test
```

`test/slop.test.mjs` checks every rule in `docs/SLOP.md`; `test/scenes.test.mjs` runs each
scene against a recording mock canvas (determinism, call budget, no text, reacts to input).

Pages must use **Settings > Pages > Source: GitHub Actions** (not "Deploy from a branch", which renders this README with Jekyll). Deployed by `.github/workflows/pages.yml` on every push to `main` (tests run first). All links are relative, so the same `dist/` also works on Vercel (output directory `dist`, build command `npm run build`).
