// Anti-slop rules from docs/SLOP.md, checked mechanically. Rule 14 lives in test/scenes.test.mjs.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, extname, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { contrast, hue, hueDistance, isPurple, findColors } from './helpers/color.mjs';
import { parseRules, declarations, extractCalls, splitTopLevel, toPx, stripComments } from './helpers/css.mjs';
import { parseHtml, walk, isEl, classes, textOf, words } from './helpers/html.mjs';
import { ORDER } from '../scripts/build.mjs';
import { walkFiles, read, byExt } from './helpers/files.mjs';
import { audioDir } from './helpers/audio.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const P = (...a) => join(root, ...a);
const data = JSON.parse(read(P('src/data/celebrations.json')));
const EMOJI = /\p{Extended_Pictographic}/u;
const rel = (f) => relative(root, f);

// ---- build once into a temp dir (build() takes outDir) ----
let out, buildErr = null;
before(async () => {
  out = mkdtempSync(join(tmpdir(), 'slop-dist-'));
  try {
    const { build } = await import(pathToFileURL(P('scripts/build.mjs')).href);
    const log = console.log; console.log = () => {};
    try { build(P('src/data/celebrations.json'), out, audioDir()); } finally { console.log = log; }
  } catch (e) { buildErr = e; }
});
after(() => { if (out) rmSync(out, { recursive: true, force: true }); });

// Rules needing built HTML: skip only if build threw AND no index.html; otherwise fail loudly.
function needDist(t) {
  if (existsSync(join(out, 'index.html'))) return true;
  if (buildErr) { t.skip(`dist/index.html missing because build() threw: ${buildErr.message}`); return false; }
  assert.fail('build() did not throw but produced no index.html');
}
const distFiles = () => walkFiles(out);
const srcSite = () => walkFiles(P('src/site'));
const srcAll = () => walkFiles(P('src'));
const textFiles = (files) => byExt(files, '.css', '.js', '.mjs', '.html', '.json');

// CSS texts: src css + dist css + inline <style> of dist html
function cssTexts(includeDist) {
  const list = byExt(srcSite(), '.css').map((f) => ({ label: rel(f), text: read(f) }));
  if (includeDist) {
    for (const f of distFiles()) {
      if (extname(f) === '.css') list.push({ label: 'dist/' + relative(out, f), text: read(f) });
      if (extname(f) === '.html') for (const m of read(f).matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)) list.push({ label: 'dist/' + relative(out, f) + ' <style>', text: m[1] });
    }
  }
  return list;
}
const distCssAvailable = () => existsSync(join(out, 'index.html'));
const allCss = () => cssTexts(distCssAvailable());
const uniq = (arr) => [...new Set(arr)];

// ---- 1 gradients ----
test('slop 1: no purple/indigo/violet (hue 250-290) in any gradient', () => {
  const bad = [];
  for (const { label, text } of allCss())
    for (const g of extractCalls(stripComments(text)))
      for (const c of findColors(g)) if (isPurple(c.rgb)) bad.push(`${label}: ${c.text} (hue ${Math.round(hue(c.rgb))}) in ${g.slice(0, 60)}`);
  for (const f of byExt(walkFiles(P('src/site/scenes')), '.js'))
    for (const m of read(f).matchAll(/addColorStop\([^,]+,\s*(['"`])(.*?)\1/g))
      for (const c of findColors(m[2])) if (isPurple(c.rgb)) bad.push(`${rel(f)}: gradient stop ${c.text}`);
  assert.deepEqual(uniq(bad), [], 'purple gradient stops');
});
test('slop 1: no CSS gradients in page chrome (only scene-local light)', () => {
  const bad = [];
  for (const { label, text } of allCss())
    for (const r of parseRules(text))
      if (/gradient\(/i.test(r.body) && !/\.scene\b|\bcanvas\b|\.(glow|light)\b/.test(r.selector)) bad.push(`${label}: ${r.selector}`);
  assert.deepEqual(uniq(bad), [], 'gradients outside scene-local selectors (.scene, canvas, .glow, .light)');
});

// ---- 2 fonts ----
test('slop 2: no banned fonts, no web-font loading', () => {
  const files = textFiles([...srcSite(), ...(distCssAvailable() ? distFiles() : [])]);
  const bad = [];
  for (const f of files) {
    const s = read(f);
    for (const m of s.matchAll(/\b(Inter|Roboto|Poppins|Space[ -]Grotesk|Montserrat)\b/gi)) bad.push(`${f.replace(root, '')}: ${m[0]}`);
    if (/@font-face|fonts\.(googleapis|gstatic)\.com|\.woff2?\b|\.ttf\b|\.otf\b/i.test(s)) bad.push(`${f.replace(root, '')}: web font loading`);
  }
  assert.deepEqual(uniq(bad), []);
});

// ---- 3 external requests ----
test('slop 3: no external requests in src or dist (only <a href> source links)', (t) => {
  const bad = [];
  const scanCode = (label, s) => {
    const clean = stripComments(s).replace(/http:\/\/www\.w3\.org\/\d{4}\/[a-z0-9]+/gi, '');
    if (/@import/i.test(clean)) bad.push(`${label}: @import`);
    for (const m of clean.matchAll(/url\(\s*['"]?\s*(?:https?:)?\/\/[^)]*\)/gi)) bad.push(`${label}: ${m[0]}`);
    for (const m of clean.matchAll(/\b(?:fetch|import|XMLHttpRequest\.open|open|sendBeacon|WebSocket|EventSource|Worker)\s*\(\s*['"`](?:https?:)?\/\/[^'"`]*/g)) bad.push(`${label}: ${m[0]}`);
  };
  for (const f of byExt(srcSite(), '.css', '.js')) scanCode(rel(f), read(f));
  if (distCssAvailable()) {
    for (const f of distFiles()) {
      const label = 'dist/' + relative(out, f);
      if (extname(f) === '.css' || extname(f) === '.js') scanCode(label, read(f));
      if (extname(f) === '.html') {
        const html = read(f);
        scanCode(label, [...html.matchAll(/<(?:style|script)[^>]*>([\s\S]*?)<\/(?:style|script)>/gi)].map((m) => m[1]).join('\n'));
        for (const el of walk(parseHtml(html))) if (isEl(el))
          for (const k of ['src', 'href', 'action', 'poster', 'srcset', 'data', 'content', 'style'])
            if (el.attrs[k] && /(^|[\s(])(https?:)?\/\//i.test(el.attrs[k]) && !(el.tag === 'a' && k === 'href') && !(el.tag === 'meta' && k === 'content' && !/^(og:image|twitter:image)$/.test(el.attrs.property || el.attrs.name || '')))
              bad.push(`${label}: <${el.tag} ${k}="${el.attrs[k].slice(0, 60)}">`);
      }
    }
  } else if (buildErr) t.diagnostic(`dist not built (${buildErr.message}); only src scanned`);
  assert.deepEqual(uniq(bad), []);
});

// ---- 4 emoji ----
test('slop 4: no emoji in data, src or dist', () => {
  const files = [...walkFiles(P('src')), ...(distCssAvailable() ? distFiles() : [])];
  const bad = [];
  for (const f of textFiles(files)) { const m = EMOJI.exec(read(f)); if (m) bad.push(`${f.replace(root, '').replace(out, 'dist')}: U+${m[0].codePointAt(0).toString(16)}`); }
  for (const d of data) if ('emoji' in d) bad.push(`${d.id}: "emoji" field must be removed`);
  assert.deepEqual(bad, []);
});

// ---- 5 repeated siblings ----
test('slop 5: no run of >3 identical-class siblings in dist/index.html (except .reel, chapter buttons)', (t) => {
  if (!needDist(t)) return;
  const tree = parseHtml(read(join(out, 'index.html')));
  const bad = [];
  for (const n of walk(tree)) {
    let run = [];
    const flush = () => { if (run.length > 3) bad.push(`<${n.tag}> has ${run.length} consecutive <${run[0].tag} class="${run[0].attrs.class}">`); run = []; };
    for (const c of (n.children || []).filter(isEl)) {
      const cls = (c.attrs.class || '').trim();
      const exempt = classes(c).includes('reel') || c.tag === 'button';
      if (cls && !exempt && run.length && run[0].attrs.class.trim() === cls) run.push(c);
      else { flush(); if (cls && !exempt) run = [c]; }
    }
    flush();
  }
  assert.deepEqual(bad, []);
});

// ---- 6 words ----
test('slop 6: data lines are <=12 words and present', () => {
  const bad = data.filter((d) => typeof d.line !== 'string' || !d.line.trim() || words(d.line).length > 12).map((d) => `${d.id}: line ${JSON.stringify(d.line)}`);
  assert.deepEqual(bad, []);
});
test('slop 6: visible words per reel (excluding sheet) <= 25; line <= 12; 16 reels', (t) => {
  if (!needDist(t)) return;
  const tree = parseHtml(read(join(out, 'index.html')));
  const reels = [...walk(tree)].filter((n) => isEl(n) && n.tag === 'section' && classes(n).includes('reel'));
  const bad = [];
  const sheet = (n) => isEl(n) && (n.tag === 'dialog' || n.tag === 'details' || n.attrs.role === 'dialog' || n.attrs.hidden !== undefined || n.tag === 'canvas' || classes(n).includes('sheet') || classes(n).includes('more') || n.tag === 'button' && classes(n).includes('more'));
  for (const r of reels) {
    const w = words(textOf(r, sheet)).length;
    if (w > 25) bad.push(`${r.attrs.id || '?'}: ${w} words`);
    for (const l of [...walk(r)].filter((n) => isEl(n) && classes(n).includes('line'))) { const lw = words(textOf(l)).length; if (lw > 12) bad.push(`${r.attrs.id}: line has ${lw} words`); }
  }
  const dataReels = reels.filter((r) => data.some((d) => d.id === r.attrs.id)).length;
  if (dataReels !== data.length) bad.push(`expected ${data.length} <section class="reel" id=<entry id>>, found ${dataReels}`);
  assert.deepEqual(bad, []);
});

// ---- 7 contrast ----
test('slop 7: ink on bg >= 7:1 and accent on bg >= 3:1 for every entry', () => {
  const bad = [];
  for (const d of data) {
    for (const k of ['bg', 'accent', 'ink']) if (!/^#[0-9a-f]{6}$/i.test(d[k] || '')) bad.push(`${d.id}: ${k} must be #rrggbb, got ${d[k]}`);
    if (bad.some((b) => b.startsWith(d.id))) continue;
    const ink = contrast(d.ink, d.bg), acc = contrast(d.accent, d.bg);
    if (ink < 7) bad.push(`${d.id}: ink ${d.ink} on ${d.bg} = ${ink.toFixed(2)}:1 (<7)`);
    if (acc < 3) bad.push(`${d.id}: accent ${d.accent} on ${d.bg} = ${acc.toFixed(2)}:1 (<3)`);
  }
  assert.deepEqual(bad, []);
});

// ---- 8 touch targets ----
test('slop 8: button and a rules set min-height and min-width >= 44px', () => {
  const bad = [];
  for (const { label, text } of allCss()) {
    const seen = { button: { h: 0, w: 0, n: 0 }, a: { h: 0, w: 0, n: 0 } };
    for (const r of parseRules(text)) {
      if (r.selector.startsWith('@')) continue;
      for (const sel of splitTopLevel(r.selector)) {
        const last = sel.split(/[\s>+~]+/).pop();
        const m = /^(button|a)((?:\.[\w-]+|\[[^\]]*\])*)$/.exec(last);
        if (!m) continue;
        const s = seen[m[1]]; s.n++;
        for (const [k, v] of declarations(r.body)) {
          if (k === 'min-height' || k === 'height') { const px = toPx(v); if (px !== null) { s.h = Math.max(s.h, px); if (k === 'min-height' && px < 44) bad.push(`${label}: ${sel} min-height ${v}`); } }
          if (k === 'min-width' || k === 'width') { const px = toPx(v); if (px !== null) { s.w = Math.max(s.w, px); if (k === 'min-width' && px < 44) bad.push(`${label}: ${sel} min-width ${v}`); } }
        }
      }
    }
    if (!/\bbutton\b|[\s,}]a[\s,{.:]/.test(stripComments(text).replace(/\{[^}]*\}/g, '{}'))) continue; // file has no button/a rules (e.g. fragment)
    for (const tag of ['button', 'a']) {
      const s = seen[tag];
      if (!s.n) bad.push(`${label}: no rule for <${tag}> (needs min-height/min-width >= 44px)`);
      else { if (s.h < 44) bad.push(`${label}: <${tag}> rules never reach min-height 44px (max ${s.h})`); if (s.w < 44) bad.push(`${label}: <${tag}> rules never reach min-width 44px (max ${s.w})`); }
    }
  }
  const css = byExt(srcSite(), '.css');
  if (!css.length) bad.push('no src/site/*.css found');
  assert.deepEqual(uniq(bad), []);
});

// ---- 9 reduced motion ----
test('slop 9: animation/transition/rAF/smooth-scroll require prefers-reduced-motion handling', () => {
  const bad = [];
  for (const { label, text } of allCss()) {
    const rules = parseRules(text);
    const motion = rules.some((r) => !r.at.some((a) => /prefers-reduced-motion/.test(a)) && declarations(r.body).some(([k, v]) => /^(animation|transition)(-name)?$/.test(k) && !/^(none|0s?)$/.test(v) || (k === 'scroll-behavior' && v === 'smooth')));
    const handled = rules.some((r) => r.at.some((a) => /prefers-reduced-motion:\s*reduce/.test(a)) && declarations(r.body).some(([k]) => /^(animation|transition|scroll-behavior)/.test(k)));
    if (motion && !handled) bad.push(`${label}: motion without @media (prefers-reduced-motion: reduce) block resetting animation/transition/scroll-behavior`);
  }
  for (const f of byExt(srcSite(), '.js')) {
    const s = read(f);
    if (/requestAnimationFrame/.test(s) && !(/matchMedia\(\s*['"`][^'"`]*prefers-reduced-motion/.test(s))) bad.push(`${rel(f)}: requestAnimationFrame without matchMedia('(prefers-reduced-motion...)')`);
  }
  assert.deepEqual(uniq(bad), []);
});

// ---- 10 keyboard parity ----
test('slop 10: pointer handlers in src have keydown parity (arrows, Space, Enter, PageUp/Down, Home/End, Escape)', () => {
  const bad = [];
  for (const f of byExt(srcSite(), '.js')) {
    const s = read(f);
    if (!/(pointer(down|move|up)|mouse(down|move|up)|touch(start|move)|ondrag|['"]drag)/.test(s)) continue;
    if (!/keydown|onkeydown/.test(s)) { bad.push(`${rel(f)}: pointer handlers but no keydown`); continue; }
    for (const key of ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter', 'Escape', 'PageUp', 'PageDown', 'Home', 'End'])
      if (!s.includes(key)) bad.push(`${rel(f)}: keydown handling lacks ${key}`);
    if (!/['"`] ['"`]|Space/.test(s)) bad.push(`${rel(f)}: keydown handling lacks Space`);
  }
  assert.deepEqual(bad, []);
});

// ---- 11 banned copy and CSS ----
test('slop 11: banned words absent from data, src and dist', () => {
  const re = /\b(embark|journey|tapestry|vibrant|discover|unlock|seamless)\w*/gi;
  const files = [...walkFiles(P('src')), ...(distCssAvailable() ? distFiles() : [])];
  const bad = [];
  for (const f of textFiles(files)) for (const m of read(f).matchAll(re)) bad.push(`${f.replace(root, '').replace(out, 'dist')}: "${m[0]}"`);
  assert.deepEqual(uniq(bad), []);
});
test('slop 11: no backdrop-filter, no 3+ layer box-shadow, no pill radius on cards', () => {
  const bad = [];
  for (const { label, text } of allCss()) {
    if (/backdrop-filter/i.test(text)) bad.push(`${label}: backdrop-filter`);
    for (const r of parseRules(text)) for (const [k, v] of declarations(r.body)) {
      if (k === 'box-shadow' && splitTopLevel(v).length >= 3) bad.push(`${label}: ${r.selector} box-shadow has ${splitTopLevel(v).length} layers`);
      if (/^border(-[a-z]+)*-radius$/.test(k) && /\b9{3,4}px\b|\b9{3,4}rem\b/.test(v) && !/button|\.dot|\.btn|\.chip|\.pill|\bnav\b/.test(r.selector)) bad.push(`${label}: ${r.selector} ${k}: ${v}`);
    }
  }
  assert.deepEqual(uniq(bad), []);
});

// ---- 12 budget and audio ----
// Audio files (mp3/ogg) are allowed only in src/site/audio and dist/audio, each referenced by the playlist, <= 30MB in total.
// Everything else (text assets) stays <= 200KB. Web Audio is banned; `new Audio(` lives only in player.js.
const MEDIA_FILE = /\.(png|jpe?g|gif|webp|avif|svg|ico|bmp|mp3|wav|ogg|m4a|aac|flac|mp4|webm|mov|m4v)$/i;
const AUDIO_FILE = /\.(mp3|ogg)$/i;
const MAX_AUDIO = 30 * 1024 * 1024;
const inAudioDir = (f, base) => relative(base, f).split(/[\\/]/).slice(0, 2).join('/') === 'site/audio' || relative(base, f).split(/[\\/]/)[0] === 'audio';
const isPlayerJs = (f) => /(^|[\\/])player\.js$/.test(f) && !/scenes[\\/]/.test(f);
function audioDirIssues(label, dir, playlistFiles) {
  const bad = [];
  const files = walkFiles(dir).filter((f) => !/playlist\.json$/.test(f));
  let total = 0;
  for (const f of files) {
    const n = relative(dir, f).replace(/\\/g, '/');
    total += statSync(f).size;
    if (MEDIA_FILE.test(f) && !AUDIO_FILE.test(f)) bad.push(`${label}/${n}: only mp3/ogg media allowed`);
    if (AUDIO_FILE.test(f) && !playlistFiles.includes(n)) bad.push(`${label}/${n}: not referenced by the playlist`);
  }
  for (const n of playlistFiles) if (!files.some((f) => relative(dir, f).replace(/\\/g, '/') === n)) bad.push(`${label}: playlist references missing file ${n}`);
  if (total > MAX_AUDIO) bad.push(`${label}: ${(total / 1048576).toFixed(1)}MB of audio (>30MB)`);
  return bad;
}
const playlistFiles = (dir) => {
  const raw = JSON.parse(read(join(dir, 'playlist.json')));
  return (Array.isArray(raw) ? raw : raw.tracks).map((t) => String(t.file).replace(/^audio\//, ''));
};
// `new Audio(` must sit inside a function and the file needs a click listener.
function audioCtorChecks(label, s) {
  const bad = [];
  const code = stripComments(s);
  if (!/addEventListener\(\s*['"`]click['"`]/.test(code)) bad.push(`${label}: no 'click' listener`);
  for (const m of code.matchAll(/new\s+Audio\s*\(/g))
    if (!/function/.test(code.slice(Math.max(0, m.index - 400), m.index))) bad.push(`${label}: "new Audio(" at offset ${m.index} is not inside a function`);
  return bad;
}
test('slop 12: text assets in dist (everything except audio/) <= 200KB; no media files elsewhere; no <audio>/<video>/<img>, no autoplay', (t) => {
  if (!needDist(t)) return;
  const files = distFiles().filter((f) => !inAudioDir(f, out));
  const total = files.reduce((n, f) => n + statSync(f).size, 0);
  const bad = [];
  if (total > 200 * 1024) bad.push(`dist text assets are ${(total / 1024).toFixed(1)}KB (>200KB)`);
  for (const f of files) {
    if (MEDIA_FILE.test(f)) bad.push(`media file outside audio/: ${relative(out, f)}`);
    if (/\.(html|js|css)$/.test(f)) {
      const s = read(f);
      if (/<(audio|video|img|picture)[\s>]/i.test(s)) bad.push(`${relative(out, f)}: audio/video/img element`);
      if (/\bautoplay\b/i.test(s)) bad.push(`${relative(out, f)}: autoplay`);
    }
  }
  assert.deepEqual(bad, []);
});
test('slop 12: dist/audio holds only mp3/ogg files named by the embedded playlist, <= 30MB', (t) => {
  if (!needDist(t)) return;
  const tracks = JSON.parse(read(join(out, 'index.html')).match(/id="playlist">([\s\S]*?)<\/script>/)[1]);
  assert.deepEqual(audioDirIssues('dist/audio', join(out, 'audio'), tracks.map((x) => x.src.replace(/^audio\//, ''))), []);
});
test('slop 12: media in src only under src/site/audio (mp3/ogg, referenced by playlist.json, <= 30MB); no <audio>/<video>/<img>/autoplay in src', () => {
  const dir = audioDir(); // real src/site/audio once it has a playlist, otherwise the fixture
  const bad = srcAll().filter((f) => MEDIA_FILE.test(f) && !inAudioDir(f, P('src'))).map((f) => `media file outside src/site/audio: ${rel(f)}`);
  bad.push(...audioDirIssues(rel(dir), dir, playlistFiles(dir)));
  if (existsSync(P('src/site/audio')) && dir !== P('src/site/audio')) bad.push('src/site/audio exists without playlist.json');
  for (const f of textFiles(srcAll())) if (/\bautoplay\b|<(audio|video|img|picture)[\s>]/i.test(read(f))) bad.push(`${rel(f)}: autoplay or audio/video/img element`);
  assert.deepEqual(bad, []);
});
test('slop 12: AudioContext/webkitAudioContext appears nowhere in src or dist', () => {
  const bad = [];
  for (const f of srcAll()) if (/\.(js|mjs|html|css|json)$/.test(f) && /AudioContext/.test(read(f))) bad.push(rel(f));
  if (distCssAvailable()) for (const f of distFiles()) if (/\.(js|html|css|json)$/.test(f) && /AudioContext/.test(read(f))) bad.push('dist/' + relative(out, f));
  assert.deepEqual(bad, []);
});
test('slop 12: `new Audio(` only in player.js (src and dist), inside a function, with a click listener', () => {
  const bad = [];
  const check = (label, f) => {
    const s = read(f);
    if (!/new\s+Audio\s*\(/.test(stripComments(s))) return;
    if (!isPlayerJs(f)) bad.push(`${label}: new Audio( outside player.js`); else bad.push(...audioCtorChecks(label, s));
  };
  for (const f of srcAll()) if (/\.(js|mjs|html|css|json)$/.test(f)) check(rel(f), f);
  if (distCssAvailable()) for (const f of distFiles()) if (/\.(js|html|css)$/.test(f)) check('dist/' + relative(out, f), f);
  assert.deepEqual(uniq(bad), []);
  assert.ok(existsSync(P('src/site/player.js')));
  assert.ok(audioCtorChecks('x', "const a = new Audio();\nel.addEventListener('click', f);").length > 0);
  assert.ok(audioCtorChecks('x', "function go(){ return new Audio(); }\nel.addEventListener('click', go);").length === 0);
  assert.ok(audioCtorChecks('x', 'function go(){ return new Audio(); }').length > 0);
});
test('slop 12: the audio directory check itself rejects stray, unreferenced and oversized files', async () => {
  const { mkdtempSync, writeFileSync } = await import('node:fs');
  const d = mkdtempSync(join(tmpdir(), 'slop-audio-'));
  try {
    writeFileSync(join(d, 'a.mp3'), 'x'); writeFileSync(join(d, 'b.mp3'), 'x'); writeFileSync(join(d, 'c.png'), 'x'); writeFileSync(join(d, 'd.wav'), 'x');
    const issues = audioDirIssues('t', d, ['a.mp3', 'missing.ogg']).join('\n');
    assert.match(issues, /b\.mp3: not referenced/);
    assert.match(issues, /c\.png: only mp3\/ogg/);
    assert.match(issues, /d\.wav: only mp3\/ogg/);
    assert.match(issues, /missing\.ogg/);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

// ---- 13 accents ----
test('slop 13: accents pairwise distinct; adjacent reels differ by >= 25deg of hue', () => {
  const bad = [];
  const seen = new Map();
  const byId = new Map(data.map((d) => [d.id, d]));
  const ordered = ORDER.map((id) => byId.get(id)).filter(Boolean);
  ordered.forEach((d, i) => {
    if (!/^#[0-9a-f]{6}$/i.test(d.accent || '')) { bad.push(`${d.id}: accent must be #rrggbb, got ${d.accent}`); return; }
    const k = d.accent.toLowerCase();
    if (seen.has(k)) bad.push(`${d.id} and ${seen.get(k)} share accent ${k}`); else seen.set(k, d.id);
    const p = ordered[i - 1];
    if (p && /^#[0-9a-f]{6}$/i.test(p.accent || '')) {
      const dist = hueDistance(hue(d.accent), hue(p.accent));
      if (dist < 25) bad.push(`adjacent ${p.id} (${p.accent}) / ${d.id} (${d.accent}): hue distance ${dist.toFixed(1)}deg < 25`);
    }
  });
  assert.deepEqual(bad, []);
});

// ---- 15 music never starts by itself ----
// grep-level checks on player.js (behaviour is covered by test/player.test.mjs): audio starts only from a click/key handler,
// a Media Session handler or the ended/error skip chain, never from load, scroll, visibility or a scene event.
const playerFiles = () => [P('src/site/player.js'), ...(distCssAvailable() ? [join(out, 'player.js')] : [])].filter((f) => existsSync(f));
const START = /\.(?:play|resume|load)\s*\(/g;
test('slop 15: no play()/resume()/load() calls on audio outside player.js (none in scenes or app.js)', () => {
  const bad = [];
  for (const f of byExt(srcAll(), '.js')) if (!isPlayerJs(f) && /\.(?:play|resume)\s*\(|\bAudio\b/.test(stripComments(read(f)))) bad.push(`${rel(f)}: audio call outside player.js`);
  assert.deepEqual(bad, []);
});
test('slop 15: player.js starts audio only inside functions, with click, key and Media Session entry points, and no automatic triggers or autoplay', () => {
  const bad = [];
  assert.ok(playerFiles().length >= 1, 'src/site/player.js missing');
  for (const f of playerFiles()) {
    const label = f.startsWith(out) ? 'dist/player.js' : rel(f);
    const code = stripComments(read(f));
    if (!/addEventListener\(\s*['"`]click['"`]/.test(code)) bad.push(`${label}: no click listener`);
    if (!/addEventListener\(\s*['"`]keydown['"`]/.test(code)) bad.push(`${label}: no keydown listener`);
    if (!/setActionHandler/.test(code)) bad.push(`${label}: no Media Session handlers`);
    for (const m of code.matchAll(/['"`](?:load|pageshow|focus|scroll|visibilitychange|canplay|loadeddata)['"`]|window\.onload|IntersectionObserver|\.autoplay|\bautoplay\b|DOMContentLoaded|setInterval/g)) bad.push(`${label}: automatic trigger "${m[0]}"`);
    for (const m of code.matchAll(START)) if (!/function|=>/.test(code.slice(Math.max(0, m.index - 400), m.index))) bad.push(`${label}: "${m[0]}" at offset ${m.index} not inside a function`);
    // scene-driven events never touch audio
    for (const m of code.matchAll(/ny:activate/g)) if (/\bplay\s*\(|\bstart\s*\(|new Audio|toggle\s*\(|\.src\b/.test(code.slice(m.index, m.index + 700).split(/\n\s*\n/)[0])) bad.push(`${label}: ny:activate handler touches audio`);
    // top-level statements never call start/toggle/play
    const top = code.replace(/\(function \(\) \{|\}\)\(\);/g, '');
    if (/^ {2}(?:start|toggle|play|move|stop)\(\)/m.test(top)) bad.push(`${label}: top-level call that could start audio`);
  }
  assert.deepEqual(bad, []);
});
test('slop 15: the capsule ships hidden until JS with Play paused, and no element autoplays', (t) => {
  if (!needDist(t)) return;
  const tree = parseHtml(read(join(out, 'index.html')));
  const caps = [...walk(tree)].filter((n) => isEl(n) && classes(n).includes('player'));
  assert.equal(caps.length, 1);
  assert.ok(caps[0].attrs.hidden !== undefined && caps[0].attrs['data-js-only'] !== undefined);
  const play = [...walk(caps[0])].filter((n) => isEl(n) && n.tag === 'button')[1];
  assert.equal(play.attrs['aria-pressed'], 'false');
  assert.ok(![...walk(tree)].some((n) => isEl(n) && (n.tag === 'audio' || n.attrs.autoplay !== undefined)));
});
