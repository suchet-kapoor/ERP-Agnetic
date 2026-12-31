# New Year Around the World

A cheerful static website about how New Year is celebrated in small and
lesser-known places, including new years that don't fall on 1 January
(Nowruz, Tsagaan Sar, Enkutatash, Willkakuti and more).

- Spec: `docs/SPEC.md`, plan: `docs/PLAN.md`
- Data: `src/data/celebrations.json` (every entry cites sources)

```
npm test         # data, build, filter tests (Node >= 20, no dependencies)
npm run build    # writes dist/ (open dist/index.html, or host on any static server)
```

Deployed to GitHub Pages by `.github/workflows/pages.yml` on every push to `main`. All links are relative, so the same `dist/` also works on Vercel (output directory `dist`, build command `npm run build`).

```
```
