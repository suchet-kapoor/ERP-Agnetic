# Anti-slop rules (all mechanically checked in test/slop.test.mjs, no deps)
1. No purple/indigo/violet hue (250-290deg) in any linear/radial-gradient in CSS. No gradient in page chrome at all except scene-local light.
2. Banned fonts: Inter, Roboto, Poppins, Space Grotesk, Montserrat. System/local stacks only.
3. No external requests in dist (http(s):// in src/href/url()/@import) except `<a href>` source links on detail text.
4. No emoji (\p{Extended_Pictographic}) in data, src, or dist.
5. No run of >3 consecutive sibling elements with identical class in dist/index.html except `.reel` and chapter `button`s.
6. Visible words per reel (excluding sheet) <= 25 (title+line+timecode); line <= 12 words.
7. Contrast: ink on bg >= 7:1 for every entry, accent on bg >= 3:1.
8. Touch targets: button/a rules have min-height and min-width >= 44px.
9. Any `animation`/`transition`/`requestAnimationFrame` requires prefers-reduced-motion handling (CSS block or matchMedia).
10. Every pointer handler in src has keydown parity.
11. Banned copy/CSS: "embark","journey","tapestry","vibrant","discover","unlock","seamless"; backdrop-filter; >=3-layer box-shadow stacks; border-radius 9999px/999px on cards.
12. Budget: dist total <= 200KB; no audio/video/image files, `<audio>`/`<video>`/`<img>`, `new Audio(`, or `autoplay`. `AudioContext`/`webkitAudioContext` is allowed ONLY in `src/site/music.js` and its dist copy: no other file mentions it, `music.js` has a `click` listener, and every `new AudioContext`/`new (window.AudioContext` is preceded within 400 chars by `function` (never constructed at top level).
13. Accents: all 16 accent hexes pairwise distinct; no two adjacent reels share a hue within 25deg.
14. Scene files: each draws via mock ctx without throwing, makes >=1 call, makes identical call logs for identical (t,input,seed), and no Math.random/Date/rAF/setTimeout in them.
15. Music never starts by itself: no `.play()`/`.resume()` outside `music.js`; inside it every such call is within a function, there is no load/pageshow/focus/scroll/IntersectionObserver trigger (pausing on visibilitychange is allowed), and any `ny:activate` handler checks the on-state (`aria-pressed` or a `playing` flag) within 500 chars. The Play button ships `aria-pressed="false"`, `hidden`, `data-js-only`, label <= 2 words (exempt from rule 6).
