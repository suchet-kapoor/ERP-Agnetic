import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { audioDir, hasRealAudio, FIXTURE_AUDIO_DIR } from './helpers/audio.mjs';
import { parseHtml, walk, isEl, classes } from './helpers/html.mjs';
import { parseRules, declarations, toPx } from './helpers/css.mjs';

const root = new URL('../', import.meta.url);
const p = (f) => new URL(f, root);
const data = JSON.parse(readFileSync(p('src/data/celebrations.json'), 'utf8'));
const mod = () => import(new URL('scripts/build.mjs', root));
let index;
before(() => {
  execFileSync('node', ['scripts/build.mjs'], { cwd: root, stdio: 'pipe', env: { ...process.env, NY_AUDIO_DIR: audioDir() } });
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
test('scripts: scenes in sorted order, then app.js, then player.js, all deferred; no music.js', () => {
  const srcs = [...index.matchAll(/<script src="([^"]+)" defer><\/script>/g)].map((m) => m[1]);
  assert.deepEqual(srcs.slice(-2), ['app.js', 'player.js']);
  const dir = p('src/site/scenes/');
  const scenes = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.js')).sort() : [];
  assert.deepEqual(srcs.slice(0, -2), scenes.map((f) => `scenes/${f}`));
  for (const s of srcs) assert.ok(existsSync(p(`dist/${s}`)), s);
  assert.equal((index.match(/<script/g) || []).length, srcs.length + 1, 'deferred scripts plus the playlist JSON');
  assert.ok(!existsSync(p('src/site/music.js')) && !existsSync(p('dist/music.js')));
  assert.ok(!/class="play"|Play music|synthesi/i.test(index));
  assert.equal(readFileSync(p('dist/player.js'), 'utf8'), readFileSync(p('src/site/player.js'), 'utf8'));
  assert.ok(statSync(p('src/site/player.js')).size <= 10 * 1024, 'player.js <= 10KB');
});

// ---- music player capsule ----
const tree = () => parseHtml(index);
const find = (pred) => [...walk(tree())].filter((n) => isEl(n) && pred(n));
const textIn = (n) => (n.children || []).map((c) => (c.text !== undefined ? c.text : textIn(c))).join('');
test('capsule: one hidden-until-JS group inside <header> before the h1, outside every .reel', () => {
  const caps = find((n) => classes(n).includes('player'));
  assert.equal(caps.length, 1);
  const cap = caps[0];
  assert.ok(cap.attrs.hidden !== undefined && cap.attrs['data-js-only'] !== undefined);
  assert.equal(cap.attrs.role, 'group');
  assert.ok(cap.attrs['aria-label']);
  assert.equal(cap.parent.tag, 'header');
  const siblings = cap.parent.children.filter(isEl);
  assert.ok(siblings.indexOf(cap) < siblings.findIndex((n) => n.tag === 'h1'), 'before the title');
  for (let n = cap.parent; n; n = n.parent) assert.ok(!(n.tag === 'section' && classes(n).includes('reel')), 'not inside a reel');
  assert.ok(index.indexOf('class="player"') < index.indexOf('<section class="reel"'));
});
test('capsule: exactly four buttons in order Previous, Play/Pause, Next, Stop with aria-labels and inline SVG icons', () => {
  const cap = find((n) => classes(n).includes('player'))[0];
  const buttons = [...walk(cap)].filter((n) => isEl(n) && n.tag === 'button');
  assert.equal(buttons.length, 4);
  assert.deepEqual(buttons.map((b) => b.attrs['aria-label']), ['Previous', 'Play', 'Next', 'Stop']);
  assert.ok(buttons.every((b) => b.attrs.type === 'button'));
  assert.equal(buttons[1].attrs['aria-pressed'], 'false');
  for (const b of buttons) {
    assert.equal([...walk(b)].filter((n) => isEl(n) && n.tag === 'svg').length, b === buttons[1] ? 2 : 1, 'inline svg icon');
    assert.equal(textIn(b).trim(), '', 'icon-only');
    assert.ok(![...walk(b)].some((n) => isEl(n) && (n.tag === 'img' || n.attrs.href || n.attrs.src)), 'no images or external refs');
  }
  assert.ok(!/\p{Extended_Pictographic}/u.test(cap.children.map(textIn).join('')));
});
test('capsule CSS: >=44px buttons, flat colours from the reel palette, opacity floor, focus, no effects', () => {
  const rules = parseRules(readFileSync(p('dist/style.css'), 'utf8'));
  const decl = (sel, at = null) => rules.filter((r) => r.selector === sel && (at === null || r.at.join() === at)).flatMap((r) => declarations(r.body));
  const get = (list, k) => (list.find(([n]) => n === k) || [])[1];
  const btn = decl('.player button');
  assert.ok(toPx(get(btn, 'min-width')) >= 44 && toPx(get(btn, 'min-height')) >= 44);
  assert.ok(toPx(get(btn, 'width')) >= 44 && toPx(get(btn, 'height')) >= 44);
  const cap = decl('.player');
  assert.equal(get(cap, 'position'), 'fixed');
  assert.equal(get(cap, 'top'), '0.75rem');
  assert.equal(get(cap, 'left'), '0.75rem');
  assert.ok(!cap.some(([k]) => k === 'right'), 'stays clear of the right-edge chapter dots');
  assert.match(get(cap, 'max-width'), /100% - 4\.5rem/);
  assert.equal(get(cap, 'color'), 'var(--ink)');
  assert.ok(cap.filter(([k]) => k === 'background').some(([, v]) => v === 'var(--bg)'));
  assert.ok(cap.filter(([k]) => k === 'background').some(([, v]) => /color-mix\(.*var\(--bg\)/.test(v)), 'translucent --bg');
  const rest = parseFloat(get(cap, 'opacity'));
  assert.ok(rest >= 0.35 && rest <= 0.5, `resting opacity ${rest}`);
  for (const r of rules) for (const [k, v] of declarations(r.body)) if (k === 'opacity' && /^\.player(?![\w-])/.test(r.selector) && !/\.np/.test(r.selector)) assert.ok(parseFloat(v) >= 0.35, `${r.selector} opacity ${v}`);
  const full = rules.filter((r) => /\.player:hover/.test(r.selector) && /opacity: 1/.test(r.body)).map((r) => r.selector).join();
  assert.match(full, /:focus-within/);
  assert.match(full, /\.player\.awake/);
  assert.ok(rules.some((r) => /hover: none/.test(r.at.join()) && /\.player/.test(r.selector) && /opacity: 1/.test(r.body)), 'full opacity on touch');
  assert.ok(!/gradient|backdrop-filter|box-shadow/.test(JSON.stringify(cap)));
  assert.ok(get(cap, 'z-index') > 20, 'above chapter dots');
  assert.ok(toPx(get(cap, 'border-radius')) < 999);
  assert.match(get(decl('.np'), 'font-family'), /mono/);
  assert.equal(get(decl('.np'), 'opacity'), '0');
});
test('capsule CSS: equalizer animates only while playing and is switched off under reduced motion', () => {
  const rules = parseRules(readFileSync(p('dist/style.css'), 'utf8'));
  const anim = rules.filter((r) => /animation/.test(r.body) && /\.eq/.test(r.selector));
  assert.ok(anim.length >= 1);
  for (const r of anim) assert.ok(r.at.length > 0 || /\.is-playing/.test(r.selector), `${r.selector} must need .is-playing or the reduce block`);
  assert.ok(!rules.some((r) => /^\.eq i$/.test(r.selector) && /animation/.test(r.body) && !r.at.length), 'idle bars do not animate');
  const reduce = rules.filter((r) => r.at.some((a) => /prefers-reduced-motion:\s*reduce/.test(a)));
  assert.ok(reduce.some((r) => /\.eq i/.test(r.selector) && /animation: none/.test(r.body)), 'explicit .eq reduced-motion rule');
  assert.ok(reduce.some((r) => /transition: none/.test(r.body)));
  assert.ok(rules.some((r) => /\.player\s+\[aria-pressed='true'\]\s+\.i-pause|\.player \[aria-pressed='true'\] \.i-pause/.test(r.selector)), 'icon swap by aria-pressed');
});
test('footer: openly-licensed note, credits button and dialog list every track with license and source links', () => {
  const tracks = JSON.parse(index.match(/<script type="application\/json" id="playlist">([\s\S]*?)<\/script>/)[1]);
  assert.ok(tracks.length >= 1);
  const footer = index.match(/<footer class="note">[\s\S]*?<\/footer>/)[0];
  assert.ok(index.indexOf(footer) > index.lastIndexOf('</section>'), 'footer after the last reel');
  assert.ok(footer.includes('<p>Songs are openly licensed; see credits.</p>'));
  assert.match(footer, /<button type="button" class="credits-btn" data-js-only hidden aria-haspopup="dialog" aria-controls="credits">Music credits<\/button>/);
  const dlg = footer.match(/<dialog class="sheet" id="credits"[\s\S]*?<\/dialog>/)[0];
  const lis = dlg.match(/<li>[\s\S]*?<\/li>/g);
  assert.equal(lis.length, tracks.length);
  tracks.forEach((t, i) => {
    assert.ok(lis[i].includes(escapeText(t.title)) && lis[i].includes(escapeText(t.artist)) && lis[i].includes(escapeText(t.attribution)), t.id);
    assert.ok(lis[i].includes(`href="${t.licenseUrl}"`) && lis[i].includes(`href="${t.sourceUrl}"`), t.id);
    assert.ok(footer.split(`href="${t.sourceUrl}"`).length - 1 === 2, 'also in the no-JS details');
  });
  assert.match(footer, /<details class="credits-nojs">/);
  assert.ok(!/synthesi|not a recording/i.test(index));
});
const escapeText = (v) => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
test('dist/audio holds exactly the playlist files (playlist.json is inlined)', () => {
  const tracks = JSON.parse(index.match(/<script type="application\/json" id="playlist">([\s\S]*?)<\/script>/)[1]);
  const files = readdirSync(p('dist/audio/')).sort();
  assert.deepEqual(files, tracks.map((t) => t.src.replace('audio/', '')).sort());
  for (const t of tracks) assert.deepEqual(readFileSync(p(`dist/${t.src}`)), readFileSync(`${audioDir()}/${t.src.replace('audio/', '')}`));
  assert.ok(!/<\/script/i.test(index.match(/id="playlist">([\s\S]*?)<\/script>/)[1]));
});
test('the real src/site/audio (when present) builds and validates', async () => {
  if (!hasRealAudio()) return; // fixture is used until the real playlist lands
  const { readPlaylist, validatePlaylist, DEFAULT_AUDIO_DIR } = await mod();
  const list = validatePlaylist(readPlaylist(DEFAULT_AUDIO_DIR), DEFAULT_AUDIO_DIR);
  assert.ok(list.length >= 1);
  assert.ok(list.every((t) => ['en', 'hi'].includes(t.lang)));
});
test('validatePlaylist rejects missing files, bad licences, bad URLs, bad lang, bad extensions and duplicate ids', async () => {
  const { validatePlaylist, readPlaylist } = await mod();
  const dir = FIXTURE_AUDIO_DIR;
  const good = readPlaylist(dir);
  assert.equal(validatePlaylist(good, dir).length, good.length);
  assert.equal(validatePlaylist(good, dir)[0].src, `audio/${good[0].file}`);
  assert.equal(validatePlaylist([{ ...good[0], file: `audio/${good[0].file}` }], dir)[0].src, `audio/${good[0].file}`, 'audio/ prefix accepted');
  const t0 = good[0];
  const bad = (patch, re) => assert.throws(() => validatePlaylist([{ ...t0, ...patch }], dir), re);
  bad({ file: 'nope.mp3' }, /file not found: nope\.mp3/);
  bad({ file: 'audio/../escape.mp3' }, /plain file name ending in \.mp3 or \.ogg/);
  bad({ file: 'silence-one.wav' }, /\.mp3 or \.ogg/);
  bad({ license: '' }, /"license"/);
  bad({ license: undefined }, /"license"/);
  bad({ attribution: ' ' }, /"attribution"/);
  bad({ licenseUrl: 'http://example.org/l' }, /"licenseUrl" must be a valid https/);
  bad({ licenseUrl: undefined }, /"licenseUrl"/);
  bad({ sourceUrl: 'javascript:alert(1)' }, /"sourceUrl" must be a valid https/);
  bad({ lang: 'fr' }, /lang must be one of: en, hi/);
  bad({ id: 'Bad Id' }, /id must be kebab-case/);
  bad({ title: 'Party \u{1F389}' }, /"title" contains an emoji/);
  assert.throws(() => validatePlaylist([t0, { ...good[1], id: t0.id }], dir), /duplicate id/);
  assert.throws(() => validatePlaylist([], dir), /non-empty/);
  assert.throws(() => readPlaylist(`${dir}/missing-dir`), /Playlist not found/);
});
test('build() fails on an invalid playlist and never emits an incomplete dist', async () => {
  const { mkdtempSync, writeFileSync, cpSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const { build } = await mod();
  const dir = mkdtempSync(`${tmpdir()}/nyaud-`);
  cpSync(FIXTURE_AUDIO_DIR, `${dir}/audio`, { recursive: true });
  const pl = JSON.parse(readFileSync(`${dir}/audio/playlist.json`, 'utf8'));
  const run = (list) => { writeFileSync(`${dir}/audio/playlist.json`, JSON.stringify(list)); build(p('src/data/celebrations.json'), `${dir}/out`, `${dir}/audio`); };
  assert.doesNotThrow(() => run(pl));
  assert.throws(() => run([{ ...pl[0], file: 'gone.mp3' }]), /file not found/);
  assert.throws(() => run([{ ...pl[0], license: '' }]), /"license"/);
  assert.throws(() => run([pl[0], pl[0]]), /duplicate id/);
  assert.throws(() => build(p('src/data/celebrations.json'), `${dir}/out`, `${dir}/none`), /Playlist not found/);
});
test('ORDER covers every id exactly once and drives reel order', async () => {
  const { ORDER, checkOrder } = await mod();
  assert.deepEqual([...ORDER].sort(), data.map((d) => d.id).sort());
  assert.equal(new Set(ORDER).size, ORDER.length);
  const found = [...index.matchAll(/<section class="reel" id="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(found, ORDER);
  assert.equal(ORDER[0], 'stonehaven-fireballs-scotland');
  assert.equal(ORDER.at(-1), 'kiritimati-first-new-year-kiribati');
  assert.throws(() => checkOrder(data, ORDER.slice(1)), /ORDER is missing id\(s\): stonehaven/);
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
