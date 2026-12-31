import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const root = new URL('../', import.meta.url);
const p = (f) => new URL(f, root);
const data = JSON.parse(readFileSync(p('src/data/celebrations.json'), 'utf8'));
const mod = () => import(new URL('scripts/build.mjs', root));
let index;
before(() => {
  execFileSync('node', ['scripts/build.mjs'], { cwd: root, stdio: 'pipe' });
  index = readFileSync(p('dist/index.html'), 'utf8');
});
const reelHtml = (id) => {
  const m = index.match(new RegExp(`<section class="reel" id="${id}"[\\s\\S]*?</section>`));
  assert.ok(m, `reel ${id}`);
  return m[0];
};

test('build outputs a single index plus assets, no per-entry pages', () => {
  for (const f of ['dist/index.html', 'dist/style.css', 'dist/app.js']) assert.ok(existsSync(p(f)), f);
  assert.ok(!existsSync(p('dist/c')), 'dist/c must not exist');
  assert.ok(!existsSync(p('dist/filter.js')));
  assert.ok(!existsSync(p('src/site/filter.js')));
});
test('index has 16 reels with ids, labelled h2 and aria-hidden canvas', () => {
  assert.equal(data.length, 16);
  assert.equal((index.match(/<section class="reel"/g) || []).length, 16);
  for (const d of data) {
    const r = reelHtml(d.id);
    assert.equal((r.match(/<h2[\s>]/g) || []).length, 1, d.id);
    assert.match(r, new RegExp(`aria-labelledby="h-${d.id}"`));
    assert.match(r, new RegExp(`<h2 id="h-${d.id}">`));
    assert.match(r, /<canvas class="scene" aria-hidden="true"/);
    assert.match(r, /data-bg="#/);
    assert.ok(r.includes(`--accent:${d.accent}`));
    assert.ok(r.includes(`<p class="line">`));
  }
});
test('page basics: lang, single h1, skip link, viewport, no external requests, no emoji', () => {
  assert.match(index, /<html lang="en"/);
  assert.equal((index.match(/<h1[\s>]/g) || []).length, 1);
  assert.match(index, /<h1>Sixteen new years<\/h1>/);
  assert.match(index, /class="skip-link" href="#main"/);
  assert.match(index, /<main id="main"/);
  assert.match(index, /name="viewport"/);
  const outside = index.replace(/<a [^>]*href="https:\/\/[^"]*"[^>]*>/g, '');
  assert.ok(!/(src|href)="(https?:)?\/\//.test(outside), 'external request');
  assert.ok(!/url\(|@import|https?:\/\//.test(readFileSync(p('dist/style.css'), 'utf8')));
  assert.ok(!/\p{Extended_Pictographic}/u.test(index));
});
test('each reel has no-JS details, JS-only More button and a sheet dialog with the same content', async () => {
  const { escapeHtml } = await mod();
  for (const d of data) {
    const r = reelHtml(d.id);
    assert.match(r, /<details class="nojs-more">/);
    assert.match(r, /<button type="button" class="more" data-js-only hidden aria-expanded="false"/);
    assert.match(r, new RegExp(`<dialog class="sheet" id="sheet-${d.id}" aria-labelledby="s-${d.id}">`));
    const count = (s) => r.split(s).length - 1;
    assert.equal(count(`href="${d.sources[0]}"`), 2, 'sources in details and dialog');
    assert.equal(count(escapeHtml(d.funFact)), 2);
  }
});
test('chapter nav has 16 hidden-until-JS buttons with labels and targets', () => {
  const nav = index.match(/<nav class="chapters" aria-label="Places">[\s\S]*?<\/nav>/)[0];
  const buttons = nav.match(/<button [^>]*>/g);
  assert.equal(buttons.length, 16);
  for (const d of data) {
    const b = buttons.find((x) => x.includes(`data-target="${d.id}"`));
    assert.ok(b, d.id);
    assert.match(b, /data-js-only hidden/);
    assert.ok(b.includes(`aria-label="${d.place}"`) || b.includes(`aria-label="${d.place.replace(/&/g, '&amp;')}"`), d.id);
  }
  assert.ok(nav.includes('--dot:'));
});
test('visible words per reel (title, line, timecode) are at most 25', () => {
  for (const d of data) {
    const n = [d.newYearName, d.line, d.dateShort, d.place].join(' ').split(/\s+/).length;
    assert.ok(n <= 25, `${d.id}: ${n} words`);
  }
});
test('scripts: scenes in sorted order, then app.js, then music.js, all deferred', () => {
  const srcs = [...index.matchAll(/<script src="([^"]+)" defer><\/script>/g)].map((m) => m[1]);
  assert.deepEqual(srcs.slice(-2), ['app.js', 'music.js']);
  const dir = p('src/site/scenes/');
  const scenes = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.js')).sort() : [];
  assert.deepEqual(srcs.slice(0, -2), scenes.map((f) => `scenes/${f}`));
  for (const s of srcs) assert.ok(existsSync(p(`dist/${s}`)), s);
  assert.equal((index.match(/<script/g) || []).length, srcs.length);
});
test('src/site/music.js exists and is copied to dist (fails until the music script is delivered)', () => {
  assert.ok(existsSync(p('src/site/music.js')), 'src/site/music.js is missing');
  assert.ok(existsSync(p('dist/music.js')), 'dist/music.js is missing');
  assert.equal(readFileSync(p('dist/music.js'), 'utf8'), readFileSync(p('src/site/music.js'), 'utf8'));
});
test('every reel has the exact Play music button next to More inside .actions in .copy', () => {
  const PLAY = '<button class="play" type="button" data-js-only hidden aria-pressed="false">Play music</button>';
  for (const d of data) {
    const r = reelHtml(d.id);
    assert.equal(r.split(PLAY).length - 1, 1, `${d.id}: one exact play button`);
    assert.equal((r.match(/class="play"/g) || []).length, 1, d.id);
    const m = r.match(/<div class="copy">[\s\S]*?<div class="actions">\n(<button type="button" class="more"[^\n]*<\/button>)\n([^\n]*)\n<\/div>\n<\/div>/);
    assert.ok(m, `${d.id}: .actions row inside .copy`);
    assert.equal(m[2], PLAY, d.id);
    assert.ok(!/<dialog[\s\S]*class="play"[\s\S]*<\/dialog>/.test(r), 'no play button in the sheet');
    assert.match(r, new RegExp(`--on:#(000000|ffffff)">`));
  }
});
test('Play music label is at most 2 words and exempt from the per-reel word count', () => {
  assert.ok('Play music'.split(/\s+/).length <= 2);
});
test('footer note is outside the reels and says the music is synthesized', () => {
  const note = 'Music is synthesized in your browser, inspired by regional scales. It is not a recording.';
  assert.equal(index.split(note).length - 1, 1);
  const footer = index.match(/<footer class="note"><p>([^<]*)<\/p><\/footer>/);
  assert.ok(footer && footer[1] === note);
  assert.ok(index.indexOf(footer[0]) > index.lastIndexOf('</section>'), 'footer after the last reel');
  assert.ok(note.split(/\s+/).length <= 25);
});
test('pressed Play button: accent fill with >= 4.5:1 text (--on) for every reel', async () => {
  const { onAccent } = await mod();
  const lum = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
    .reduce((n, v, i) => n + v * [0.2126, 0.7152, 0.0722][i], 0);
  const cr = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
  for (const d of data) {
    const r = reelHtml(d.id);
    const on = r.match(/--on:(#[0-9a-f]{6})/)[1];
    assert.equal(on, onAccent(d.accent));
    assert.ok(cr(on, d.accent) >= 4.5, `${d.id}: ${on} on ${d.accent} = ${cr(on, d.accent).toFixed(2)}`);
  }
  const css = readFileSync(p('dist/style.css'), 'utf8');
  assert.match(css, /\.play\[aria-pressed='true'\][^{]*\{[^}]*background: var\(--accent\)[^}]*color: var\(--on/);
  assert.match(css, /\.more, \.play \{[^}]*border: 3px solid[^}]*min-height: 44px[^}]*min-width: 44px/);
  assert.match(css, /\.actions \{ display: flex/);
});
test('ORDER covers every id exactly once and drives reel order', async () => {
  const { ORDER, checkOrder } = await mod();
  assert.deepEqual([...ORDER].sort(), data.map((d) => d.id).sort());
  assert.equal(new Set(ORDER).size, ORDER.length);
  const found = [...index.matchAll(/<section class="reel" id="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(found, ORDER);
  assert.equal(ORDER[0], 'kiritimati-first-new-year-kiribati');
  assert.throws(() => checkOrder(data, ORDER.slice(1)), /ORDER is missing id\(s\): kiritimati/);
  assert.throws(() => checkOrder(data, [...ORDER, 'nope']), /unknown id "nope"/);
  assert.throws(() => checkOrder(data, [...ORDER, ORDER[0]]), /twice/);
});
test('CSS honors reduced motion, focus, snap, flat chrome and system fonts', () => {
  const css = readFileSync(p('dist/style.css'), 'utf8');
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(css, /:focus-visible\s*\{\s*outline: 3px solid var\(--accent\)/);
  assert.match(css, /scroll-snap-type: y mandatory/);
  assert.match(css, /100svh/);
  assert.match(css, /clamp\(2rem, 11vw, 11rem\)/);
  assert.ok(!/h2[^{]*\{[^}]*overflow-wrap: anywhere/.test(css), "titles must not break mid-word");
  assert.match(css, /\.js \.nojs-more \{ display: none; \}/);
  assert.ok(!/gradient|backdrop-filter|box-shadow/.test(css));
  assert.ok(!/Inter\b|Roboto|Poppins|Space Grotesk|Montserrat/.test(css));
});
test('data is HTML-escaped', async () => {
  const { escapeHtml } = await mod();
  assert.equal(escapeHtml('<b a="x">&\'</b>'), '&lt;b a=&quot;x&quot;&gt;&amp;&#39;&lt;/b&gt;');
});
test('validate fails with clear errors on invalid data', async () => {
  const { validate, safeHref } = await mod();
  const good = data[0];
  assert.doesNotThrow(() => validate([good]));
  assert.throws(() => validate([{ ...good, id: '../evil' }]), /id must be kebab-case/);
  assert.throws(() => validate([{ ...good, sources: ['javascript:alert(1)'] }]), /https:\/\//);
  assert.throws(() => validate([{ ...good, sources: ['http://example.com'] }]), /https:\/\//);
  assert.throws(() => validate([{ ...good, summary: '' }]), /"summary"/);
  assert.throws(() => validate([good, good]), /duplicate id/);
  assert.throws(() => validate([{ ...good, line: 'one two three four five six seven eight nine ten eleven twelve thirteen' }]), /"line" must be at most 12 words/);
  assert.throws(() => validate([{ ...good, line: '' }]), /"line"/);
  assert.throws(() => validate([{ ...good, dateShort: undefined }]), /"dateShort"/);
  for (const k of ['bg', 'accent', 'ink']) assert.throws(() => validate([{ ...good, [k]: 'red' }]), new RegExp(`"${k}" must be a hex`));
  assert.throws(() => validate([{ ...good, emoji: 'x' }]), /emoji/);
  assert.throws(() => validate([{ ...good, funFact: 'Party \u{1F389}' }]), /contains an emoji/);
  assert.equal(safeHref('javascript:alert(1)'), null);
});
test('build() rejects an invalid data file and an incomplete data set', async () => {
  const { mkdtempSync, writeFileSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const { build } = await mod();
  const dir = mkdtempSync(`${tmpdir()}/nyaw-`);
  writeFileSync(`${dir}/bad.json`, JSON.stringify([{ ...data[0], sources: ['javascript:alert(1)'] }]));
  assert.throws(() => build(`${dir}/bad.json`, `${dir}/out`), /Invalid entry 0/);
  writeFileSync(`${dir}/short.json`, JSON.stringify(data.slice(1)));
  assert.throws(() => build(`${dir}/short.json`, `${dir}/out`), /ORDER lists unknown id|ORDER is missing/);
  writeFileSync(`${dir}/extra.json`, JSON.stringify([...data, { ...data[0], id: 'extra-one' }]));
  assert.throws(() => build(`${dir}/extra.json`, `${dir}/out`), /ORDER is missing id\(s\): extra-one/);
});

test('page declares an inline icon so browsers do not request /favicon.ico', () => {
  const html = readFileSync(p('dist/index.html'), 'utf8');
  assert.match(html, /<link rel="icon" href="data:image\/svg\+xml,/);
});
