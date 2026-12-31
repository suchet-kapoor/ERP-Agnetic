import { readFileSync, writeFileSync, mkdirSync, copyFileSync, rmSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, resolve } from 'node:path';
import { createRequire } from 'node:module';

const { fold } = createRequire(import.meta.url)('../src/site/filter.js');

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];

export function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
const e = escapeHtml;

const REGIONS = ['Africa', 'Asia', 'Europe', 'North America', 'South America', 'Oceania', 'Middle East'];
const ID_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const nonEmpty = (v) => typeof v === 'string' && v.trim().length > 0;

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
    for (const k of ['country', 'place', 'newYearName', 'whenText', 'summary', 'funFact', 'emoji'])
      if (!nonEmpty(d[k])) fail(`missing or empty "${k}"`);
    if (d.food !== undefined && !nonEmpty(d.food)) fail('food, when present, must be non-empty');
    if (!REGIONS.includes(d.region)) fail(`region must be one of: ${REGIONS.join(', ')}`);
    if (!Number.isInteger(d.month) || d.month < 1 || d.month > 12) fail('month must be an integer 1-12');
    if (!Array.isArray(d.traditions) || d.traditions.length < 2 || !d.traditions.every(nonEmpty))
      fail('traditions must be an array of at least 2 non-empty strings');
    if (!Array.isArray(d.sources) || d.sources.length < 1) fail('sources must be a non-empty array');
    for (const s of d.sources) if (!safeHref(s)) fail(`source is not a valid https:// URL: ${JSON.stringify(s)}`);
  });
}

const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function layout({ title, description, css, js, body, bodyClass = '' }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${e(title)}</title>
<meta name="description" content="${e(description)}">
<link rel="stylesheet" href="${css}">
</head>
<body class="${bodyClass}">
<a class="skip-link" href="#main">Skip to main content</a>
${body}
<footer class="site-footer">
<p>Details here are short summaries, not complete guides. Sources for each celebration are linked on its page.</p>
</footer>
${js.map((f) => `<script src="${f}" defer></script>\n`).join('')}</body>
</html>
`;
}

function card(d) {
  const search = fold([d.place, d.country, d.newYearName, d.region, d.summary, d.food || '', ...d.traditions].join(' '));
  return `<li class="card region-${e(slug(d.region))}" data-region="${e(d.region)}" data-month="${e(d.month)}" data-search="${e(search)}">
<a class="card-link" href="c/${e(d.id)}.html">
<span class="card-emoji" aria-hidden="true">${e(d.emoji)}</span>
<span class="card-region">${e(d.region)}</span>
<h2 class="card-title">${e(d.place)}, ${e(d.country)}</h2>
<span class="card-name">${e(d.newYearName)}</span>
<span class="card-when">${e(d.whenText)}</span>
<span class="card-summary">${e(d.summary)}</span>
</a>
</li>`;
}

function indexPage(data) {
  const regions = [...new Set(data.map((d) => d.region))].sort();
  const months = [...new Set(data.map((d) => d.month))].sort((a, b) => a - b);
  const body = `<header class="site-header">
<div class="sparkles" aria-hidden="true"><span>✨</span><span>🎉</span><span>✨</span><span>🎊</span><span>✨</span></div>
<h1>New Year Around the World</h1>
<p class="tagline">Small places, big welcomes: how people greet a new year far from the famous fireworks.</p>
</header>
<main id="main">
<form class="filters" id="filters" role="search" aria-label="Filter celebrations" hidden>
<div class="field"><label for="search">Search</label>
<input type="search" id="search" name="search" placeholder="Try a place, food or tradition" autocomplete="off"></div>
<div class="field"><label for="region">Region</label>
<select id="region" name="region"><option value="">All regions</option>
${regions.map((r) => `<option value="${e(r)}">${e(r)}</option>`).join('\n')}
</select></div>
<div class="field"><label for="month">Month</label>
<select id="month" name="month"><option value="">All months</option>
${months.map((m) => `<option value="${m}">${e(MONTHS[m - 1])}</option>`).join('\n')}
</select></div>
</form>
<p id="result-count" class="result-count" role="status" aria-live="polite">Showing all ${data.length} celebrations</p>
<p id="no-results" class="no-results" hidden>No celebrations match. Try clearing a filter or a different word.</p>
<ul class="grid" id="grid">
${data.map(card).join('\n')}
</ul>
</main>`;
  return layout({
    title: 'New Year Around the World',
    description: 'How New Year is celebrated in lesser-known places around the world.',
    css: 'style.css', js: ['filter.js', 'app.js'], body,
  });
}

function detailPage(d, prev, next) {
  const body = `<header class="site-header site-header--small">
<p class="detail-emoji" aria-hidden="true">${e(d.emoji)}</p>
<p class="card-region">${e(d.region)}</p>
<h1>${e(d.place)}, ${e(d.country)}</h1>
<p class="tagline">${e(d.newYearName)}</p>
</header>
<main id="main" class="detail region-${e(slug(d.region))}">
<p><a class="back-link" href="../index.html">← All celebrations</a></p>
<p class="when"><strong>When:</strong> ${e(d.whenText)}</p>
<p class="summary">${e(d.summary)}</p>
<h2>Traditions</h2>
<ul>
${d.traditions.map((t) => `<li>${e(t)}</li>`).join('\n')}
</ul>
${d.food ? `<h2>Food</h2>\n<p>${e(d.food)}</p>\n` : ''}<h2>Fun fact</h2>
<p>${e(d.funFact)}</p>
<h2>Sources</h2>
<ul class="sources">
${d.sources.map((s) => `<li><a href="${e(safeHref(s))}" rel="noopener noreferrer" target="_blank">${e(s)}</a></li>`).join('\n')}
</ul>
<nav class="pager" aria-label="More celebrations">
${prev ? `<a class="prev" href="${e(prev.id)}.html" rel="prev">← ${e(prev.place)}</a>` : '<span></span>'}
${next ? `<a class="next" href="${e(next.id)}.html" rel="next">${e(next.place)} →</a>` : '<span></span>'}
</nav>
</main>`;
  return layout({
    title: `${d.place}, ${d.country}: ${d.newYearName}`,
    description: d.summary,
    css: '../style.css', js: [], body,
  });
}

export function build(dataPath = resolve(root, 'src/data/celebrations.json'), outDir = resolve(root, 'dist')) {
  const data = JSON.parse(readFileSync(dataPath, 'utf8'));
  validate(data);
  const dist = outDir;
  rmSync(dist, { recursive: true, force: true });
  mkdirSync(resolve(dist, 'c'), { recursive: true });
  writeFileSync(resolve(dist, 'index.html'), indexPage(data));
  data.forEach((d, i) => {
    writeFileSync(resolve(dist, 'c', `${d.id}.html`), detailPage(d, data[i - 1], data[i + 1]));
  });
  for (const f of ['style.css', 'filter.js', 'app.js']) copyFileSync(resolve(root, 'src/site', f), resolve(dist, f));
  console.log(`Built ${data.length} celebrations into dist/`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) build();
