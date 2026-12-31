import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const data = JSON.parse(readFileSync(new URL('../src/data/celebrations.json', import.meta.url), 'utf8'));
const REGIONS = ['Africa','Asia','Europe','North America','South America','Oceania','Middle East'];
const BANNED = ['times square','sydney harbour','london eye','burj khalifa'];
const str = (v) => typeof v === 'string' && v.trim().length > 0;

test('has 16-18 entries covering all 7 regions', () => {
  assert.ok(Array.isArray(data) && data.length >= 16 && data.length <= 18);
  assert.equal(new Set(data.map(d => d.region)).size, 7);
});
test('regional balance: 2+ entries each for the Americas, 1+ for Oceania', () => {
  const n = (r) => data.filter(d => d.region === r).length;
  assert.ok(n('North America') >= 2 && n('South America') >= 2 && n('Oceania') >= 1);
});
test('most entries name a specific small place, not a wide area', () => {
  const vague = data.filter(d => d.place.startsWith('Villages across'));
  assert.ok(vague.length < data.length / 4, `too many vague places: ${vague.map(d => d.id)}`);
  const generic = data.filter(d => /^villages |^towns |across|^local |herder/i.test(d.place));
  assert.ok(generic.length < data.length / 2, `generic places: ${generic.map(d => d.id)}`);
});
test('ids are unique kebab-case', () => {
  const ids = data.map(d => d.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const id of ids) assert.match(id, /^[a-z0-9]+(-[a-z0-9]+)*$/);
});
test('each entry has valid fields', () => {
  for (const d of data) {
    for (const k of ['id','country','place','newYearName','whenText','summary','funFact','emoji'])
      assert.ok(str(d[k]), `${d.id}: ${k}`);
    if ('food' in d) { assert.ok(str(d.food), `${d.id}: food`); assert.ok(!/not covered/i.test(d.food), `${d.id}: placeholder food`); }
    assert.ok(REGIONS.includes(d.region), `${d.id}: region`);
    assert.ok(Number.isInteger(d.month) && d.month >= 1 && d.month <= 12, `${d.id}: month`);
    assert.ok(d.summary.length <= 280, `${d.id}: summary length`);
    assert.ok(Array.isArray(d.traditions) && d.traditions.length >= 2 && d.traditions.every(str), `${d.id}: traditions`);
    assert.ok(Array.isArray(d.sources) && d.sources.length >= 1 && d.sources.every(s => /^https:\/\/\S+$/.test(s)), `${d.id}: sources`);
  }
});
test('at least 4 entries are not in January', () => {
  assert.ok(data.filter(d => d.month !== 1).length >= 4);
});
test('avoids the most famous spots', () => {
  const blob = JSON.stringify(data).toLowerCase();
  for (const b of BANNED) assert.ok(!blob.includes(b), b);
});
