import { readFileSync, writeFileSync, mkdirSync, copyFileSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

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
${js ? `<script src="${js}" defer></script>\n` : ''}</body>
</html>
`;
}

function card(d) {
  const search = [d.place, d.country, d.newYearName, d.region, d.summary].join(' ').toLowerCase();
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
<form class="filters" role="search" aria-label="Filter celebrations" onsubmit="return false">
<div class="field"><label for="search">Search</label>
<input type="search" id="search" name="search" placeholder="Try a place or food" autocomplete="off"></div>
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
    css: 'style.css', js: 'app.js', body,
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
<h2>Food</h2>
<p>${e(d.food)}</p>
<h2>Fun fact</h2>
<p>${e(d.funFact)}</p>
<h2>Sources</h2>
<ul class="sources">
${d.sources.map((s) => `<li><a href="${e(s)}" rel="noopener noreferrer" target="_blank">${e(s)}</a></li>`).join('\n')}
</ul>
<nav class="pager" aria-label="More celebrations">
${prev ? `<a class="prev" href="${e(prev.id)}.html" rel="prev">← ${e(prev.place)}</a>` : '<span></span>'}
${next ? `<a class="next" href="${e(next.id)}.html" rel="next">${e(next.place)} →</a>` : '<span></span>'}
</nav>
</main>`;
  return layout({
    title: `${d.place}, ${d.country}: ${d.newYearName}`,
    description: d.summary,
    css: '../style.css', js: '', body,
  });
}

export function build() {
  const data = JSON.parse(readFileSync(resolve(root, 'src/data/celebrations.json'), 'utf8'));
  const dist = resolve(root, 'dist');
  rmSync(dist, { recursive: true, force: true });
  mkdirSync(resolve(dist, 'c'), { recursive: true });
  writeFileSync(resolve(dist, 'index.html'), indexPage(data));
  data.forEach((d, i) => {
    writeFileSync(resolve(dist, 'c', `${d.id}.html`), detailPage(d, data[i - 1], data[i + 1]));
  });
  for (const f of ['style.css', 'app.js']) copyFileSync(resolve(root, 'src/site', f), resolve(dist, f));
  console.log(`Built ${data.length} celebrations into dist/`);
}

if (process.argv[1] && import.meta.url === new URL(`file://${resolve(process.argv[1])}`).href) build();
