// Rule 14 (docs/SLOP.md) and the scene API contract (docs/DESIGN.md, docs/SCENES.md).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { createMockCtx, mulberry32, seedOf } from './helpers/mockctx.mjs';

const root = new URL('../', import.meta.url);
// SCENES_DIR / SCENES_DATA override the inputs (used to sanity-check the rules against bad fixtures).
const data = JSON.parse(readFileSync(process.env.SCENES_DATA || new URL('src/data/celebrations.json', root), 'utf8'));
const dir = (process.env.SCENES_DIR || fileURLToPath(new URL('src/site/scenes/', root))).replace(/\/?$/, '/');
const W = 800, H = 600, TIMES = [0, 0.5, 3, 9.9];
const CALL_CAP = 4000, SIZE_CAP = 6 * 1024;
const base = { x: 0.5, y: 0.5, down: false, taps: 0, dx: 0, dy: 0, quality: 1 };
const INPUTS = {
  idle: base,
  'pointer-down': { ...base, x: 0.3, y: 0.65, down: true, dx: 1.2, dy: 0.4 },
  'tapped(5)': { ...base, x: 0.7, y: 0.4, taps: 5 },
  keys: { ...base, x: 0.85, y: 0.15, down: true, taps: 1 },
};
const FORBIDDEN = ['Math.random', 'Date', 'requestAnimationFrame', 'setTimeout', 'setInterval', 'fetch', 'document', 'performance', 'XMLHttpRequest', 'localStorage', 'measureText'];

const fileOf = (id) => `${dir}${id}.js`;
const present = data.filter((d) => existsSync(fileOf(d.id)));
const stripComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"\\])\/\/.*$/gm, '$1');

function load(d) {
  const window = {};
  const sandbox = vm.createContext({ window }, { codeGeneration: { strings: false, wasm: false } });
  vm.runInContext(readFileSync(fileOf(d.id), 'utf8'), sandbox, { filename: `${d.id}.js`, timeout: 2000 });
  const scene = window.NYScenes && window.NYScenes[d.id];
  return { window, sandbox, scene };
}
function frame(env, d, t, input) {
  const { ctx, log, stats } = createMockCtx(W, H, { bg: d.bg, accent: d.accent, ink: d.ink });
  const inp = { ...input, pal: { bg: d.bg, accent: d.accent, ink: d.ink } };
  env.window.__a = [ctx, W, H, t, inp, mulberry32(seedOf(d.id))];
  try { vm.runInContext(`window.NYScenes[${JSON.stringify(d.id)}].draw(...window.__a)`, env.sandbox, { timeout: 2000 }); }
  finally { delete env.window.__a; }
  return { log, stats };
}
// Run every (t, input) once on a fresh scene instance; returns Map key -> {log, stats}.
function runAll(d) {
  const env = load(d), res = new Map();
  for (const [name, input] of Object.entries(INPUTS)) for (const t of TIMES) res.set(`${name}@t=${t}`, frame(env, d, t, input));
  return res;
}
const msg = (id, rule, detail) => `[scene ${id}] ${rule}: ${detail}`;
// Report each (scene, rule) once, at the first frame where it failed.
const once = (bad) => { const seen = new Set(); return (id, rule, detail) => { if (!seen.has(id + rule)) { seen.add(id + rule); bad.push(msg(id, rule, detail)); } }; };
const errText = (e) => String(e && e.message || e).split('\n')[0];

test('scene files: one src/site/scenes/<id>.js per data entry, and no strays', () => {
  const missing = data.filter((d) => !existsSync(fileOf(d.id))).map((d) => msg(d.id, 'file exists', `src/site/scenes/${d.id}.js is missing`));
  const ids = new Set(data.map((d) => d.id));
  const stray = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.js') && !ids.has(f.slice(0, -3))).map((f) => `[scene ${f}] file name must equal an entry id`) : [];
  assert.deepEqual([...missing, ...stray], []);
});

test('scene source: <=6KB, registers NYScenes[id], no banned APIs', () => {
  const bad = [];
  for (const d of present) {
    const src = readFileSync(fileOf(d.id), 'utf8');
    const size = Buffer.byteLength(src);
    if (size > SIZE_CAP) bad.push(msg(d.id, 'size <= 6KB', `${size} bytes`));
    const code = stripComments(src);
    for (const f of FORBIDDEN) if (new RegExp(`(?<![\\w$])${f.replace('.', '\\.')}(?![\\w$])`).test(code)) bad.push(msg(d.id, `no ${f}`, 'found in source'));
    if (/^\s*(import|export)\s/m.test(code)) bad.push(msg(d.id, 'plain script', 'import/export found; scenes are not modules'));
    try {
      const { scene } = load(d);
      if (!scene || typeof scene.draw !== 'function') bad.push(msg(d.id, 'registers scene', `window.NYScenes['${d.id}'].draw must be a function`));
      else if (typeof scene.stillT !== 'number' || !Number.isFinite(scene.stillT)) bad.push(msg(d.id, 'stillT finite number', `got ${scene.stillT}`));
    } catch (e) { bad.push(msg(d.id, 'loads in vm sandbox with only window', errText(e))); }
  }
  assert.deepEqual(bad, []);
});

test('scene draw: no throw, >=1 draw call at idle, finite args, no text, <=4000 calls/frame', () => {
  const bad = [], add = once(bad);
  for (const d of present) {
    let res;
    try { res = runAll(d); } catch (e) { bad.push(msg(d.id, 'draw() does not throw', errText(e))); continue; }
    for (const [key, { log, stats }] of res) {
      if (stats.text.length) add(d.id, 'no canvas text', `${stats.text[0]} called at ${key}`);
      if (stats.nonFinite.length) add(d.id, 'finite numeric args', `${stats.nonFinite[0]} at ${key}`);
      if (log.length > CALL_CAP) add(d.id, `<= ${CALL_CAP} calls per frame`, `${log.length} at ${key}`);
      if (key.startsWith('idle') && stats.draws < 1) add(d.id, '>=1 draw call at idle', `none at ${key}`);
    }
    try { const env = load(d); frame(env, d, env.scene.stillT, INPUTS.idle); } catch (e) { bad.push(msg(d.id, 'draw at stillT', errText(e))); }
  }
  assert.deepEqual(bad, []);
});

test('scene determinism: same (t, input, seed) gives the same call log across fresh runs', () => {
  const bad = [], add = once(bad);
  for (const d of present) {
    let a, b;
    try { a = runAll(d); b = runAll(d); } catch { continue; } // throw reported by the draw test
    for (const [key, { log }] of a) {
      const other = b.get(key).log;
      const i = log.findIndex((l, n) => l !== other[n]);
      if (i >= 0 || log.length !== other.length) add(d.id, 'deterministic call log', `differs at ${key}, op #${Math.max(i, 0)}: ${log[i]} vs ${other[i]}`);
    }
    // Idle frames must not depend on earlier frames: replay t=3 idle on a fresh instance.
    const solo = frame(load(d), d, 3, INPUTS.idle).log;
    const seq = a.get('idle@t=3').log;
    if (solo.join('\n') !== seq.join('\n')) bad.push(msg(d.id, 'idle frame is a pure function of (t, input, seed)', 'idle t=3 differs when drawn after other frames'));
  }
  assert.deepEqual(bad, []);
});

test('scene poke: input changes the call log versus idle', () => {
  const bad = [];
  for (const d of present) {
    let res;
    try { res = runAll(d); } catch { continue; }
    const pokes = Object.keys(INPUTS).filter((n) => n !== 'idle');
    const reacts = pokes.some((name) => TIMES.some((t) => res.get(`${name}@t=${t}`).log.join('\n') !== res.get(`idle@t=${t}`).log.join('\n')));
    if (!reacts) bad.push(msg(d.id, 'reacts to input', `call log identical to idle for ${pokes.join(', ')} at every t`));
  }
  assert.deepEqual(bad, []);
});
