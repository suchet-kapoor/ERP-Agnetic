import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';

const { fold, matches } = createRequire(import.meta.url)('../src/site/filter.js');

const item = (o) => ({ region: 'Asia', month: 2, search: fold('Hanoi Vietnam Tết Nguyên Đán Bánh chưng sticky rice cake'), ...o });

test('fold lowercases and strips diacritics', () => {
  assert.equal(fold('Tết Nguyên Đán'), 'tet nguyen dan');
  assert.equal(fold('Año Viejo'), 'ano viejo');
  assert.equal(fold(null), '');
});
test('food search finds the entry', () => {
  assert.ok(matches(item(), { query: 'sticky rice' }));
  assert.ok(matches(item(), { query: 'BANH CHUNG' }));
  assert.ok(!matches(item(), { query: 'injera' }));
});
test("'tet' matches 'Tết' and accented queries match unaccented text", () => {
  assert.ok(matches(item(), { query: 'tet' }));
  assert.ok(matches(item(), { query: 'Tết' }));
  assert.ok(matches(item({ search: 'ano viejo' }), { query: 'Año' }));
});
test('region filter', () => {
  assert.ok(matches(item(), { region: 'Asia' }));
  assert.ok(!matches(item(), { region: 'Europe' }));
});
test('month filter accepts strings and numbers', () => {
  assert.ok(matches(item(), { month: '2' }));
  assert.ok(matches(item(), { month: 2 }));
  assert.ok(!matches(item(), { month: '3' }));
});
test('empty criteria match everything; filters combine', () => {
  assert.ok(matches(item(), {}));
  assert.ok(matches(item(), { region: '', month: '', query: '   ' }));
  assert.ok(!matches(item(), { region: 'Asia', month: '2', query: 'injera' }));
});
test('built data-search covers food, traditions, name, place, country', async () => {
  const data = JSON.parse(readFileSync(new URL('../src/data/celebrations.json', import.meta.url), 'utf8'));
  const { build } = await import('../scripts/build.mjs');
  build();
  const html = readFileSync(new URL('../dist/index.html', import.meta.url), 'utf8');
  const cards = [...html.matchAll(/data-search="([^"]*)"/g)].map((m) => m[1]);
  assert.equal(cards.length, data.length);
  data.forEach((d, i) => {
    for (const field of [d.food || d.traditions[1], d.traditions[0], d.newYearName, d.place, d.country]) {
      const word = fold(field).split(/[^a-z0-9]+/).find((w) => w.length > 3);
      if (word) assert.ok(cards[i].includes(word), `${d.id}: ${word}`);
    }
  });
});
