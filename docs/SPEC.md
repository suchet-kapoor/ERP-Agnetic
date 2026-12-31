# New Year Around the World: Spec

## Goal
A cheerful, accessible static website showing how New Year is celebrated in
different countries, focusing on small or lesser-known places rather than
the usual big-city fireworks (no Times Square, Sydney Harbour, London, Dubai).

## Requirements
- R1 Data: `src/data/celebrations.json`, array of >= 12 entries from >= 6 regions.
- R2 Entry fields (all required, non-empty): `id` (kebab-case, unique), `country`,
  `place`, `region` (Africa | Asia | Europe | North America | South America | Oceania | Middle East),
  `newYearName`, `whenText`, `month` (1-12, Gregorian month it usually falls in),
  `summary` (<= 280 chars), `traditions` (array, >= 2 strings), `food` (string),
  `funFact`, `emoji`, `sources` (array, >= 1 `https://` URL).
- R3 At least 4 entries have `month` != 1 (non-1-January new years).
- R4 Build: `npm run build` generates `dist/index.html` (card grid) and
  `dist/c/<id>.html` per entry, plus copied CSS/JS. No runtime dependencies.
- R5 Home page: filter by region and by month, text search, all client-side
  with progressive enhancement (all cards visible without JS).
- R6 Accessibility: `<html lang="en">`, one `<h1>` per page, skip link, labelled
  controls, visible focus, color contrast AA, respects `prefers-reduced-motion`.
- R7 Responsive from 320px; no external requests (fonts/CDN) at runtime.
- R8 Content accuracy: only claims that are widely documented; each entry cites sources.
- R9 HTML output escapes data (no raw injection from JSON).
- R10 Tests: `npm test` (node:test, no deps) covers R1-R4, R6 (static checks), R9.

## Out of scope
Backend, accounts, i18n, maps.
