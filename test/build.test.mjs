import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const root = new URL('../', import.meta.url);
const p = (f) => new URL(f, root);
const data = JSON.parse(readFileSync(p('src/data/celebrations.json'), 'utf8'));
let index;
before(() => {
  execFileSync('node', ['scripts/build.mjs'], { cwd: root, stdio: 'pipe' });
  index = readFileSync(p('dist/index.html'), 'utf8');
});

test('build outputs index, assets and one page per entry', () => {
  for (const f of ['dist/index.html','dist/style.css','dist/app.js']) assert.ok(existsSync(p(f)), f);
  for (const d of data) assert.ok(existsSync(p(`dist/c/${d.id}.html`)), d.id);
});
test('index lists every entry without JS and links to its page', () => {
  for (const d of data) assert.ok(index.includes(`href="c/${d.id}.html"`), d.id);
});
test('every page has lang, single h1, skip link, viewport, no external requests', () => {
  const pages = ['dist/index.html', ...data.map(d => `dist/c/${d.id}.html`)];
  for (const f of pages) {
    const h = readFileSync(p(f), 'utf8');
    assert.match(h, /<html lang="en"/, f);
    assert.equal((h.match(/<h1[\s>]/g) || []).length, 1, f);
    assert.match(h, /class="skip-link"/, f);
    assert.match(h, /name="viewport"/, f);
    assert.ok(!/(src|href)="https?:\/\/[^"]*\.(css|js|woff2?)"/.test(h), `${f}: external asset`);
  }
});
test('home has labelled filter controls', () => {
  for (const id of ['region','month','search']) assert.match(index, new RegExp(`<label[^>]*for="${id}"`));
});
test('CSS honors reduced motion and focus', () => {
  const css = readFileSync(p('dist/style.css'), 'utf8');
  assert.match(css, /prefers-reduced-motion/);
  assert.match(css, /:focus-visible/);
});
test('data is HTML-escaped', async () => {
  const { escapeHtml } = await import(new URL('scripts/build.mjs', root));
  assert.equal(escapeHtml('<b a="x">&\'</b>'), '&lt;b a=&quot;x&quot;&gt;&amp;&#39;&lt;/b&gt;');
});
test('filter form is hidden in HTML and scripts load filter.js before app.js', () => {
  assert.match(index, /<form[^>]*id="filters"[^>]*\shidden/);
  assert.ok(existsSync(p('dist/filter.js')));
  assert.ok(index.indexOf('src="filter.js"') !== -1 && index.indexOf('src="filter.js"') < index.indexOf('src="app.js"'));
});
test('build fails with a clear error on invalid data', async () => {
  const { validate, safeHref } = await import(new URL('scripts/build.mjs', root));
  const good = data[0];
  assert.doesNotThrow(() => validate([good]));
  assert.throws(() => validate([{ ...good, id: '../evil' }]), /id must be kebab-case/);
  assert.throws(() => validate([{ ...good, sources: ['javascript:alert(1)'] }]), /https:\/\//);
  assert.throws(() => validate([{ ...good, sources: ['http://example.com'] }]), /https:\/\//);
  assert.throws(() => validate([{ ...good, summary: '' }]), /"summary"/);
  assert.throws(() => validate([good, good]), /duplicate id/);
  assert.equal(safeHref('javascript:alert(1)'), null);
});
test('build() rejects an invalid data file', async () => {
  const { mkdtempSync, writeFileSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const { build } = await import(new URL('scripts/build.mjs', root));
  const dir = mkdtempSync(`${tmpdir()}/nyaw-`);
  writeFileSync(`${dir}/bad.json`, JSON.stringify([{ ...data[0], sources: ['javascript:alert(1)'] }]));
  assert.throws(() => build(`${dir}/bad.json`, `${dir}/out`), /Invalid entry 0/);
});
