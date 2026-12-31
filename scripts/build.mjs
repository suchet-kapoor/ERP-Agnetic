import { readFileSync, writeFileSync, mkdirSync, copyFileSync, rmSync, readdirSync, existsSync, statSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, resolve } from 'node:path';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

export function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
const e = escapeHtml;

// Display order: a storyline across the year, not data order.
// Starts at the first dawn (Kiribati, NZ), alternates dark/warm/cool scenes,
// puts the light scene (Dhaka) mid-way and never puts similar accent hues next to each other.
export const ORDER = [
  'kiritimati-first-new-year-kiribati',
  'gisborne-first-sunrise-new-zealand',
  'enkutatash-entoto-raguel-ethiopia',
  'newroz-palangan-iran',
  'sardine-drop-eastport-maine',
  'junkanoo-bahamas',
  'burning-of-the-clavie-burghead-scotland',
  'willkakuti-tiwanaku-bolivia',
  'pohela-boishakh-ramna-batamul-dhaka-bangladesh',
  'tsagaan-sar-mongolia',
  'bisket-jatra-bhaktapur-nepal',
  'ano-viejo-sangolqui-ecuador',
  'namahage-oga-japan',
  'ogoh-ogoh-kesiman-denpasar-bali',
  'songkran-luang-prabang-laos',
  'stonehaven-fireballs-scotland',
];

const REGIONS = ['Africa', 'Asia', 'Europe', 'North America', 'South America', 'Oceania', 'Middle East'];
const ID_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const HEX_RE = /^#[0-9a-fA-F]{6}$/;
const EMOJI_RE = /\p{Extended_Pictographic}/u;
const nonEmpty = (v) => typeof v === 'string' && v.trim().length > 0;
const words = (s) => String(s).trim().split(/\s+/).filter(Boolean).length;

// Only plain https URLs are allowed as source links (blocks javascript:, data:, http:).
export function safeHref(url) {
  let u;
  try { u = new URL(String(url)); } catch { return null; }
  return u.protocol === 'https:' && /^https:\/\/\S+$/.test(String(url)) ? u.href : null;
}

export function validate(data) {
  if (!Array.isArray(data) || data.length === 0) throw new Error('Data must be a non-empty array');
  const ids = new Set();
  data.forEach((d, i) => {
    const at = `entry ${i}${d && d.id ? ` (${d.id})` : ''}`;
    const fail = (msg) => { throw new Error(`Invalid ${at}: ${msg}`); };
    if (!d || typeof d !== 'object') fail('not an object');
    if (!nonEmpty(d.id) || !ID_RE.test(d.id)) fail('id must be kebab-case (a-z, 0-9, hyphens)');
    if (ids.has(d.id)) fail('duplicate id');
    ids.add(d.id);
    if ('emoji' in d) fail('"emoji" is no longer allowed, remove it');
    for (const k of ['country', 'place', 'newYearName', 'whenText', 'summary', 'funFact', 'line', 'dateShort'])
      if (!nonEmpty(d[k])) fail(`missing or empty "${k}"`);
    if (words(d.line) > 12) fail(`"line" must be at most 12 words (has ${words(d.line)})`);
    if (d.dateShort.length > 12) fail('"dateShort" must be at most 12 characters');
    for (const k of ['bg', 'accent', 'ink'])
      if (typeof d[k] !== 'string' || !HEX_RE.test(d[k])) fail(`"${k}" must be a hex colour like #0a0b0c`);
    if (d.food !== undefined && !nonEmpty(d.food)) fail('food, when present, must be non-empty');
    if (!REGIONS.includes(d.region)) fail(`region must be one of: ${REGIONS.join(', ')}`);
    if (!Number.isInteger(d.month) || d.month < 1 || d.month > 12) fail('month must be an integer 1-12');
    if (!Array.isArray(d.traditions) || d.traditions.length < 2 || !d.traditions.every(nonEmpty))
      fail('traditions must be an array of at least 2 non-empty strings');
    if (!Array.isArray(d.sources) || d.sources.length < 1) fail('sources must be a non-empty array');
    for (const s of d.sources) if (!safeHref(s)) fail(`source is not a valid https:// URL: ${JSON.stringify(s)}`);
    for (const [k, v] of Object.entries(d))
      if (EMOJI_RE.test(JSON.stringify(v))) fail(`"${k}" contains an emoji`);
  });
}

export function checkOrder(data, order = ORDER) {
  const ids = new Set(data.map((d) => d.id));
  const seen = new Set();
  for (const id of order) {
    if (seen.has(id)) throw new Error(`ORDER lists "${id}" twice`);
    seen.add(id);
    if (!ids.has(id)) throw new Error(`ORDER lists unknown id "${id}"`);
  }
  const missing = [...ids].filter((id) => !seen.has(id));
  if (missing.length) throw new Error(`ORDER is missing id(s): ${missing.join(', ')}`);
}

// ---- Playlist (src/site/audio/playlist.json) ----
const LANGS = ['en', 'hi'];
const AUDIO_FILE_RE = /^[A-Za-z0-9][A-Za-z0-9._-]*\.(mp3|ogg)$/i;
export const DEFAULT_AUDIO_DIR = resolve(root, 'src/site/audio');

export function readPlaylist(audioDir = DEFAULT_AUDIO_DIR) {
  const file = resolve(audioDir, 'playlist.json');
  if (!existsSync(file)) throw new Error(`Playlist not found: ${file}`);
  const raw = JSON.parse(readFileSync(file, 'utf8'));
  return Array.isArray(raw) ? raw : raw && Array.isArray(raw.tracks) ? raw.tracks : raw;
}

// Checks every track and returns the normalised list the page embeds ({ id, title, artist, src, lang, ... }).
export function validatePlaylist(list, audioDir = DEFAULT_AUDIO_DIR) {
  if (!Array.isArray(list) || list.length === 0) throw new Error('Playlist must be a non-empty array (or { "tracks": [...] })');
  const ids = new Set();
  return list.map((t, i) => {
    const at = `track ${i}${t && t.id ? ` (${t.id})` : ''}`;
    const fail = (msg) => { throw new Error(`Invalid ${at}: ${msg}`); };
    if (!t || typeof t !== 'object') fail('not an object');
    if (!nonEmpty(t.id) || !ID_RE.test(t.id)) fail('id must be kebab-case (a-z, 0-9, hyphens)');
    if (ids.has(t.id)) fail('duplicate id');
    ids.add(t.id);
    for (const k of ['title', 'artist', 'license', 'attribution']) if (!nonEmpty(t[k])) fail(`missing or empty "${k}"`);
    if (!LANGS.includes(t.lang)) fail(`lang must be one of: ${LANGS.join(', ')}`);
    // "file" is a plain name in the audio folder; a leading "audio/" (path relative to src/site) is accepted too.
    const name = nonEmpty(t.file) ? t.file.replace(/^audio\//, '') : '';
    if (!AUDIO_FILE_RE.test(name)) fail('file must be a plain file name ending in .mp3 or .ogg');
    if (!existsSync(resolve(audioDir, name)) || !statSync(resolve(audioDir, name)).isFile()) fail(`file not found: ${t.file}`);
    for (const k of ['licenseUrl', 'sourceUrl']) if (!safeHref(t[k])) fail(`"${k}" must be a valid https:// URL`);
    for (const k of ['title', 'artist', 'license', 'attribution'])
      if (EMOJI_RE.test(t[k])) fail(`"${k}" contains an emoji`);
    return {
      id: t.id, title: t.title.trim(), artist: t.artist.trim(), src: `audio/${name}`, lang: t.lang,
      license: t.license.trim(), licenseUrl: safeHref(t.licenseUrl), sourceUrl: safeHref(t.sourceUrl), attribution: t.attribution.trim(),
    };
  });
}

const ICON = {
  prev: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><rect x="5" y="5" width="3" height="14" rx="1" fill="currentColor"/><path d="M19 5.5v13L9.5 12z" fill="currentColor"/></svg>',
  play: '<svg class="i-play" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><path d="M7 4.5v15l12-7.5z" fill="currentColor"/></svg>',
  pause: '<svg class="i-pause" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><rect x="6" y="5" width="4" height="14" rx="1" fill="currentColor"/><rect x="14" y="5" width="4" height="14" rx="1" fill="currentColor"/></svg>',
  next: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><rect x="16" y="5" width="3" height="14" rx="1" fill="currentColor"/><path d="M5 5.5v13L14.5 12z" fill="currentColor"/></svg>',
  stop: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/></svg>',
};

function playerHtml() {
  return `<div class="player" role="group" aria-label="Music player" data-js-only hidden>
<span class="eq" aria-hidden="true"><i></i><i></i><i></i></span>
<button type="button" class="p-prev" aria-label="Previous">${ICON.prev}</button>
<button type="button" class="p-play" aria-label="Play" aria-pressed="false">${ICON.play}${ICON.pause}</button>
<button type="button" class="p-next" aria-label="Next">${ICON.next}</button>
<button type="button" class="p-stop" aria-label="Stop">${ICON.stop}</button>
<p class="np" role="status"></p>
</div>`;
}

function creditItems(tracks) {
  return tracks.map((t) => `<li><strong>${e(t.title)}</strong> by ${e(t.artist)}. ${e(t.attribution)} License: <a href="${e(t.licenseUrl)}" rel="noopener noreferrer" target="_blank">${e(t.license)}</a>. <a href="${e(t.sourceUrl)}" rel="noopener noreferrer" target="_blank">Source</a></li>`).join('\n');
}

function footerHtml(tracks) {
  return `<footer class="note">
<p>Songs are openly licensed; see credits.</p>
<button type="button" class="credits-btn" data-js-only hidden aria-haspopup="dialog" aria-controls="credits">Music credits</button>
<details class="credits-nojs">
<summary>Music credits</summary>
<ul>
${creditItems(tracks)}
</ul>
</details>
<dialog class="sheet" id="credits" aria-labelledby="credits-title">
<h3 id="credits-title" class="sheet-title">Music credits</h3>
<ul>
${creditItems(tracks)}
</ul>
<button type="button" class="close">Close</button>
</dialog>
</footer>`;
}

// JSON inside a <script> must not be able to close the tag or open a comment.
const inlineJson = (v) => JSON.stringify(v).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');

function details(d) {
  return `<p class="when">${e(d.whenText)}</p>
<p>${e(d.summary)}</p>
<h3>Traditions</h3>
<ul>
${d.traditions.map((t) => `<li>${e(t)}</li>`).join('\n')}
</ul>
${d.food ? `<h3>Food</h3>\n<p>${e(d.food)}</p>\n` : ''}<h3>Fun fact</h3>
<p>${e(d.funFact)}</p>
<h3>Sources</h3>
<ul>
${d.sources.map((s) => `<li><a href="${e(safeHref(s))}" rel="noopener noreferrer" target="_blank">${e(s)}</a></li>`).join('\n')}
</ul>`;
}

function reel(d) {
  const pal = `data-bg="${e(d.bg)}" data-accent="${e(d.accent)}" data-ink="${e(d.ink)}"`;
  return `<section class="reel" id="${e(d.id)}" aria-labelledby="h-${e(d.id)}" ${pal} style="--bg:${e(d.bg)};--accent:${e(d.accent)};--ink:${e(d.ink)}">
<canvas class="scene" aria-hidden="true" ${pal}></canvas>
<div class="copy">
<p class="timecode"><span class="date">${e(d.dateShort)}</span> <span class="place">${e(d.place)}</span></p>
<h2 id="h-${e(d.id)}">${e(d.newYearName.replace(/\s*\([^)]*\)/g, '').trim() || d.newYearName)}</h2>
<p class="line">${e(d.line)}</p>
<details class="nojs-more">
<summary>More</summary>
${details(d)}
</details>
<div class="actions">
<button type="button" class="more" data-js-only hidden aria-expanded="false" aria-haspopup="dialog" aria-controls="sheet-${e(d.id)}" aria-label="More about ${e(d.newYearName)}">More</button>
</div>
</div>
<dialog class="sheet" id="sheet-${e(d.id)}" aria-labelledby="s-${e(d.id)}">
<h3 id="s-${e(d.id)}" class="sheet-title">${e(d.place)}, ${e(d.country)}</h3>
${details(d)}
<button type="button" class="close">Close</button>
</dialog>
</section>`;
}

function page(data, scripts, tracks) {
  const chapters = data.map((d) =>
    `<button type="button" data-js-only hidden data-target="${e(d.id)}" aria-label="${e(d.place)}"><span class="dot" aria-hidden="true" style="--dot:${e(d.accent)}"></span></button>`).join('\n');
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Sixteen new years</title>
<meta name="description" content="Sixteen small places and how they begin a new year, one full-screen scene each.">
<meta name="color-scheme" content="dark light">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 32 32%27%3E%3Crect width=%2732%27 height=%2732%27 fill=%27%2306080d%27/%3E%3Ccircle cx=%2716%27 cy=%2716%27 r=%278%27 fill=%27%23ff7a1a%27/%3E%3C/svg%3E">
<link rel="stylesheet" href="style.css">
</head>
<body>
<a class="skip-link" href="#main">Skip to the first place</a>
<header class="cold" id="top">
${playerHtml()}
<h1>Sixteen new years</h1>
<p class="hint">Scroll down. Touch each scene.</p>
</header>
<nav class="chapters" aria-label="Places">
${chapters}
</nav>
<main id="main">
${data.map(reel).join('\n')}
</main>
${footerHtml(tracks)}
<script type="application/json" id="playlist">${inlineJson(tracks)}</script>
${scripts.map((f) => `<script src="${e(f)}" defer></script>\n`).join('')}</body>
</html>
`;
}

export function build(dataPath = resolve(root, 'src/data/celebrations.json'), outDir = resolve(root, 'dist'), audioDir = process.env.NY_AUDIO_DIR ? resolve(process.env.NY_AUDIO_DIR) : DEFAULT_AUDIO_DIR) {
  const raw = JSON.parse(readFileSync(dataPath, 'utf8'));
  validate(raw);
  checkOrder(raw);
  const tracks = validatePlaylist(readPlaylist(audioDir), audioDir);
  const byId = new Map(raw.map((d) => [d.id, d]));
  const data = ORDER.map((id) => byId.get(id));

  const site = resolve(root, 'src/site');
  const scenesDir = resolve(site, 'scenes');
  const scenes = existsSync(scenesDir) ? readdirSync(scenesDir).filter((f) => f.endsWith('.js')).sort() : [];

  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(outDir, { recursive: true });
  const scripts = [...scenes.map((f) => `scenes/${f}`), 'app.js', 'player.js'];
  writeFileSync(resolve(outDir, 'index.html'), page(data, scripts, tracks));
  for (const f of ['style.css', 'app.js', 'player.js']) copyFileSync(resolve(site, f), resolve(outDir, f));
  if (scenes.length) mkdirSync(resolve(outDir, 'scenes'), { recursive: true });
  for (const f of scenes) copyFileSync(resolve(scenesDir, f), resolve(outDir, 'scenes', f));
  // Only the files the playlist names are copied; playlist.json itself is inlined into index.html.
  mkdirSync(resolve(outDir, 'audio'), { recursive: true });
  for (const t of tracks) copyFileSync(resolve(audioDir, t.src.slice('audio/'.length)), resolve(outDir, t.src));
  console.log(`Built ${data.length} reels, ${scenes.length} scene files and ${tracks.length} tracks into ${outDir}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) build();
