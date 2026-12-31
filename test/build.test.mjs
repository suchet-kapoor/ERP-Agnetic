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
