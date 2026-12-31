import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC = fs.readFileSync(
  path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src', 'site', 'app.js'), 'utf8');

// ---- tiny fake DOM ----
class El {
  constructor(tag, attrs = {}) {
    this.tagName = tag; this.attrs = { ...attrs }; this.listeners = {}; this.sel = {};
    this.clientWidth = 800; this.clientHeight = 600; this.hidden = true;
    this.cls = new Set(); this.classList = { add: (c) => { this.cls.add(c); }, remove: (c) => { this.cls.delete(c); }, contains: (c) => this.cls.has(c) };
    this.scrolled = 0; this.focused = 0;
  }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  removeAttribute(k) { delete this.attrs[k]; }
  hasAttribute(k) { return k in this.attrs; }
  get id() { return this.attrs.id || ''; }
  addEventListener(t, f) { (this.listeners[t] ||= []).push(f); }
  fire(t, e = {}) { e.preventDefault ||= () => { e.prevented = true; }; (this.listeners[t] || []).forEach((f) => f(e)); return e; }
  querySelector(s) { return (this.sel[s] || [])[0] || null; }
  querySelectorAll(s) { return this.sel[s] || []; }
  scrollIntoView() { this.scrolled++; }
  focus() { this.focused++; }
  getBoundingClientRect() { return { left: 0, top: 0, width: 800, height: 600 }; }
}

function makeEnv({ hidden = false, reduced = false, ids = ['a', 'b'], scenes = {} } = {}) {
  const calls = [];
  const rafQ = new Map(); let rafId = 0;
  const document = new El('DOCUMENT');
  document.hidden = hidden;
  document.documentElement = new El('HTML');
  const reels = ids.map((id) => {
    const reel = new El('SECTION', { id, 'data-bg': '#101010', 'data-accent': '#ff0', 'data-ink': '#fff' });
    const canvas = new El('CANVAS');
    canvas.ctx = new Proxy({}, { get: (o, k) => (k === 'canvas' ? canvas : o[k] ?? ((...a) => { calls.push([id, k, ...a]); })), set: (o, k, v) => { o[k] = v; return true; } });
    canvas.getContext = () => canvas.ctx;
    reel.sel['canvas.scene'] = [canvas];
    reel.canvas = canvas;
    return reel;
  });
  const secret = new El('P', { 'data-js-only': '' });
  document.sel['.reel'] = reels;
  document.sel['[data-js-only]'] = [secret];
  document.sel['nav[aria-label=Places] button[data-target]'] = [];
  const observers = [];
  const win = {
    NYScenes: scenes, document, devicePixelRatio: 3, innerWidth: 800, innerHeight: 600,
    location: { hash: '', pathname: '/', search: '' },
    history: { replaceState: (_s, _t, u) => { win.location.hash = u.includes('#') ? u.slice(u.indexOf('#')) : ''; } },
    performance: { now: () => 0 },
    matchMedia: () => ({ matches: reduced, addEventListener() {} }),
    requestAnimationFrame: (f) => { rafQ.set(++rafId, f); return rafId; },
    cancelAnimationFrame: (id) => rafQ.delete(id),
    IntersectionObserver: class { constructor(cb) { this.cb = cb; observers.push(this); } observe() {} },
    listeners: {}, addEventListener(t, f) { (this.listeners[t] ||= []).push(f); },
  };
  win.window = win;
  vm.createContext(win);
  vm.runInContext(SRC, win);
  const env = {
    win, document, reels, calls, secret, rafQ,
    show(i, ratio = 0.8) { observers[0].cb([{ target: reels[i], isIntersecting: true, intersectionRatio: ratio }]); },
    hide(i) { observers[0].cb([{ target: reels[i], isIntersecting: false, intersectionRatio: 0 }]); },
    step(ts) { const q = [...rafQ]; rafQ.clear(); q.forEach(([, f]) => f(ts)); },
    key(key, extra = {}) { return document.fire('keydown', { key, target: { tagName: 'BODY' }, ...extra }); },
  };
  return env;
}

function recorder(id) {
  const log = [];
  return { log, scene: { draw(ctx, w, h, t, input, rand) { log.push({ w, h, t, input: { ...input }, r: rand() }); }, stillT: 3 } };
}

test('exposes only NYEngine, adds js class, reveals js-only', () => {
  const e = makeEnv();
  assert.deepEqual(Object.keys(e.win.NYEngine), ['version']);
  assert.ok(e.document.documentElement.cls.has('js'));
  assert.equal(e.secret.hidden, false);
});

test('only one rAF loop runs, for the active reel', () => {
  const a = recorder(), b = recorder();
  const e = makeEnv({ scenes: { a: a.scene, b: b.scene } });
  assert.equal(e.rafQ.size, 0);
  e.show(0); assert.equal(e.rafQ.size, 1);
  e.show(1); assert.equal(e.rafQ.size, 1);
  e.step(0); e.step(34); e.step(68);
  assert.equal(e.rafQ.size, 1);
  assert.equal(a.log.length, 0);
  assert.ok(b.log.length >= 3);
  assert.equal(e.win.location.hash, '#b');
  e.hide(1); assert.equal(e.rafQ.size, 0);
  e.show(0, 0.5); // below 60% does not activate
  assert.equal(e.rafQ.size, 0);
});

test('canvas capped at 1280 long side, DPR<=2, 30fps cap, bg fill, seeded rand', () => {
  const a = recorder();
  const e = makeEnv({ scenes: { a: a.scene } });
  e.show(0);
  assert.ok(Math.max(e.reels[0].canvas.width, e.reels[0].canvas.height) <= 1280);
  e.step(0); e.step(10); e.step(20); e.step(34);
  assert.equal(a.log.length, 2); // 10 and 20 skipped
  assert.ok(e.calls.some((c) => c[1] === 'fillRect'));
  assert.equal(a.log[0].input.pal.accent, '#ff0');
  const first = a.log[0].r;
  e.hide(0); a.log.length = 0; e.show(0); e.step(0);
  assert.equal(a.log[0].r, first); // reseeded on each activation
});

test('hidden document runs no loop; visibility resume restarts it', () => {
  const a = recorder();
  const e = makeEnv({ hidden: true, scenes: { a: a.scene } });
  e.show(0);
  assert.equal(e.rafQ.size, 0);
  e.document.hidden = false; e.document.fire('visibilitychange');
  assert.equal(e.rafQ.size, 1);
  e.document.hidden = true; e.document.fire('visibilitychange');
  assert.equal(e.rafQ.size, 0);
});

test('reduced motion draws once at stillT and schedules no rAF', () => {
  const a = recorder(), b = recorder();
  const e = makeEnv({ reduced: true, scenes: { a: a.scene, b: b.scene } });
  e.show(0);
  assert.equal(e.rafQ.size, 0);
  assert.equal(a.log.length, 1);
  assert.equal(a.log[0].t, 3);
  assert.equal(b.log.length, 1);
});

test('keyboard maps to input x/down/taps; Page keys scroll between reels', () => {
  const a = recorder();
  const e = makeEnv({ scenes: { a: a.scene } });
  e.show(0);
  e.key('ArrowRight'); e.key('ArrowRight');
  const sp = e.key(' ');
  e.key('Enter'); e.key('Enter');
  e.step(0);
  const inp = a.log[0].input;
  assert.ok(Math.abs(inp.x - 0.6) < 1e-9);
  assert.equal(inp.down, true);
  assert.equal(inp.taps, 2);
  assert.equal(sp.prevented, true);
  e.document.fire('keyup', { key: ' ' });
  e.step(34);
  assert.equal(a.log[1].input.down, false);
  e.key('PageDown'); assert.equal(e.reels[1].scrolled, 1);
  e.key('End'); assert.equal(e.reels[1].scrolled, 2);
  e.key('Home'); assert.equal(e.reels[0].scrolled, 1);
});

test('pointer tap increments taps and sets position', () => {
  const a = recorder();
  const e = makeEnv({ scenes: { a: a.scene } });
  e.show(0);
  e.reels[0].fire('pointerdown', { clientX: 400, clientY: 150, target: { tagName: 'CANVAS' } });
  e.step(0);
  assert.equal(a.log[0].input.taps, 1);
  assert.equal(a.log[0].input.x, 0.5);
  assert.equal(a.log[0].input.y, 0.25);
});

test('throwing scene is isolated; other scenes keep drawing', () => {
  const b = recorder();
  let n = 0;
  const bad = { draw() { n++; throw new Error('boom'); }, stillT: 1 };
  const e = makeEnv({ scenes: { a: bad, b: b.scene } });
  e.show(0);
  e.step(0);
  assert.equal(n, 1);
  assert.equal(e.rafQ.size, 0);
  e.show(1); e.step(0); e.step(34);
  assert.ok(b.log.length >= 2);
  e.show(0); e.step(0);
  assert.equal(n, 1); // disabled, never called again
});

test('slow frames halve quality', () => {
  const a = recorder();
  let clock = 0;
  const e = makeEnv({ scenes: { a: a.scene } });
  e.win.performance.now = () => { clock += 30; return clock; }; // every draw costs 30ms
  e.show(0);
  for (let i = 0; i < 50; i++) e.step(i * 34);
  assert.equal(a.log[a.log.length - 1].input.quality, 0.5);
});

test('More button opens sheet (fallback), Esc closes and restores focus', () => {
  const { more: m, sheet: sh, env } = makeEnvWithSheet();
  m.fire('click');
  assert.equal(m.getAttribute('aria-expanded'), 'true');
  assert.ok(sh.hasAttribute('open'));
  env.key('Escape');
  assert.equal(m.getAttribute('aria-expanded'), 'false');
  assert.ok(!sh.hasAttribute('open'));
  assert.ok(m.focused >= 1);
});

function makeEnvWithSheet() {
  // wire the sheet before the script runs by patching querySelector via a pre-built reel
  const more = new El('BUTTON', { 'aria-expanded': 'false' });
  const sheet = new El('DIALOG');
  sheet.querySelector = () => null;
  sheet.querySelectorAll = () => [];
  const orig = El.prototype.querySelector;
  El.prototype.querySelector = function (s) {
    if (this.tagName === 'SECTION' && s === '.more') return more;
    if (this.tagName === 'SECTION' && s === 'dialog.sheet') return sheet;
    return orig.call(this, s);
  };
  try { return { more, sheet, env: makeEnv() }; } finally { El.prototype.querySelector = orig; }
}

test('PageDown from the cold open goes to the FIRST reel, PageUp there does nothing', () => {
  const a = recorder();
  const e = makeEnv({ scenes: { a: a.scene } });
  e.key('PageUp'); assert.equal(e.reels[0].scrolled || 0, 0);
  e.key('PageDown');
  assert.equal(e.reels[0].scrolled, 1);
  assert.equal(e.reels[1].scrolled || 0, 0);
});
