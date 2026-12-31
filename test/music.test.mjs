import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';

const SRC_PATH = new URL('../src/site/music.js', import.meta.url);
const SRC = fs.readFileSync(SRC_PATH, 'utf8');
const DATA = JSON.parse(fs.readFileSync(new URL('../src/data/celebrations.json', import.meta.url), 'utf8'));
const IDS = DATA.map((e) => e.id);

class Param {
  constructor(v = 0) { this.value = v; this.events = []; }
  setValueAtTime(v, t) { this.events.push({ k: 'set', v, t }); }
  linearRampToValueAtTime(v, t) { this.events.push({ k: 'lin', v, t }); }
  exponentialRampToValueAtTime(v, t) { this.events.push({ k: 'exp', v, t }); }
  cancelScheduledValues() {}
}
class Node {
  constructor(ctx, kind) {
    this.ctx = ctx; this.kind = kind; this.out = []; this.started = null; this.stopped = null;
    this.gain = new Param(1); this.frequency = new Param(440); this.detune = new Param(0);
    this.Q = new Param(1); this.threshold = new Param(); this.ratio = new Param(); this.attack = new Param(); this.release = new Param();
    ctx.nodes.push(this);
  }
  connect(n) { this.out.push(n); return n; }
  disconnect() { this.disconnected = true; }
  start(t) { this.started = t; }
  stop(t) { this.stopped = t; }
}
function makeAC(log) {
  return class MockAC {
    constructor() {
      this.nodes = []; this.currentTime = 0; this.sampleRate = 8000; this.state = 'running';
      this.destination = new Node(this, 'destination'); log.created.push(this);
    }
    createGain() { return new Node(this, 'gain'); }
    createOscillator() { return new Node(this, 'osc'); }
    createBufferSource() { return new Node(this, 'noise'); }
    createBiquadFilter() { return new Node(this, 'filter'); }
    createDynamicsCompressor() { return new Node(this, 'comp'); }
    createConvolver() { return new Node(this, 'conv'); }
    createBuffer(ch, len) { const d = Array.from({ length: ch }, () => new Float32Array(len)); return { getChannelData: (i) => d[i] }; }
    resume() { this.state = 'running'; return Promise.resolve(); }
    suspend() { this.state = 'suspended'; return Promise.resolve(); }
  };
}

function load({ withDom = true } = {}) {
  const log = { created: [] };
  const timers = { intervals: new Map(), timeouts: [], id: 0 };
  const listeners = {};
  const buttons = IDS.map((id) => {
    const reel = { id, querySelector: () => ({ textContent: ` Name ${id} ` }) };
    const attrs = { hidden: '' };
    return { reel, attrs, textContent: '', closest(sel) { return sel === '.play' ? this : reel; },
      setAttribute(k, v) { attrs[k] = String(v); }, removeAttribute(k) { delete attrs[k]; } };
  });
  const doc = {
    hidden: false, readyState: 'complete',
    addEventListener(t, f) { (listeners[t] = listeners[t] || []).push(f); },
    querySelectorAll: () => buttons,
  };
  const sb = {
    console, Math, Float32Array, Promise, WeakMap,
    setInterval: (f, ms) => { const i = ++timers.id; timers.intervals.set(i, { f, ms }); return i; },
    clearInterval: (i) => timers.intervals.delete(i),
    setTimeout: (f, ms) => { timers.timeouts.push({ f, ms }); return ++timers.id; },
    AudioContext: makeAC(log),
  };
  if (withDom) sb.document = doc;
  sb.window = sb;
  vm.runInNewContext(SRC, sb, { filename: 'music.js' });
  const fire = (type, ev) => (listeners[type] || []).forEach((f) => f(ev));
  const flush = () => { const t = timers.timeouts.splice(0); t.forEach((x) => x.f()); };
  const tick = (ctx, dt) => { ctx.currentTime += dt; for (const v of [...timers.intervals.values()]) v.f(); };
  return { M: sb.NYMusic, log, timers, doc, buttons, fire, flush, tick, sb };
}
const click = (h, i = 0) => h.fire('click', { target: h.buttons[i] });
const activate = (h, id) => h.fire('ny:activate', { detail: { id } });
const masterOf = (ctx) => ctx.nodes.find((n) => n.out.includes(ctx.destination));
const finalVal = (p) => { const e = p.events.filter((x) => x.k !== 'set' || x.t > 0); return e.length ? e[e.length - 1].v : p.value; };

// Run schedule() for a recipe against the mock and return note descriptors.
function notes(M, id, t0, t1) {
  const log = { created: [] };
  const ctx = new (makeAC(log))();
  const dest = ctx.createGain();
  M.schedule(ctx, dest, M.recipes[id], t0, t1);
  const voices = ctx.nodes.filter((n) => n.kind === 'osc' || n.kind === 'noise');
  return { ctx, voices, dest };
}
function gainOf(ctx, voice) { return voice.out.find((n) => n.kind === 'gain') || voice.out[0].out.find((n) => n.kind === 'gain'); }

test('no AudioContext at load; only after a click on .play', () => {
  const h = load();
  assert.equal(h.log.created.length, 0);
  assert.equal(h.M.isOn(), false);
  activate(h, IDS[0]);
  h.fire('visibility' + 'change', {});
  assert.equal(h.log.created.length, 0);
  click(h);
  assert.equal(h.log.created.length, 1);
  assert.equal(h.M.isOn(), true);
});

test('click outside .play does nothing', () => {
  const h = load();
  h.fire('click', { target: { closest: () => null } });
  assert.equal(h.log.created.length, 0);
});

test('buttons are unhidden and labelled', () => {
  const h = load();
  const b = h.buttons[0];
  assert.equal('hidden' in b.attrs, false);
  assert.equal(b.textContent, 'Play music');
  assert.equal(b.attrs['aria-pressed'], 'false');
  assert.match(b.attrs['aria-label'], /^Play music for Name /);
  click(h);
  assert.equal(b.textContent, 'Stop music');
  assert.equal(b.attrs['aria-pressed'], 'true');
  assert.match(b.attrs['aria-label'], /^Stop music for /);
  assert.equal(h.buttons[5].textContent, 'Stop music');
});

test('one active track; ny:activate crossfades only when on', () => {
  const h = load();
  activate(h, IDS[1]);
  assert.equal(h.log.created.length, 0, 'activate while off creates nothing');
  click(h, 0); // reel 0 starts
  const ctx = h.log.created[0];
  assert.equal(h.timers.intervals.size, 1);
  const buses = () => ctx.nodes.filter((n) => n.kind === 'gain' && n.out.length && n.out[0] !== ctx.destination && n.gain.events.some((e) => e.k === 'lin' && e.v === 1));
  assert.equal(buses().length, 1);
  activate(h, IDS[2]);
  assert.equal(h.timers.intervals.size, 1, 'still one scheduler');
  const [oldBus, newBus] = buses();
  const last = (b) => b.gain.events[b.gain.events.length - 1];
  assert.equal(last(oldBus).v, 0);
  assert.equal(last(oldBus).t - ctx.currentTime, 2);
  assert.equal(last(newBus).v, 1);
  assert.equal(last(newBus).t, 2);
  activate(h, IDS[2]);
  assert.equal(buses().length, 2, 'same id does not restart');
  h.flush();
  assert.equal(oldBus.disconnected, true);
});

test('toggle off fades and suspends; activate while off is silent', () => {
  const h = load();
  click(h);
  const ctx = h.log.created[0];
  h.tick(ctx, 0.3);
  click(h);
  assert.equal(h.M.isOn(), false);
  assert.equal(h.timers.intervals.size, 0);
  const m = masterOf(ctx);
  const ev = m.gain.events;
  assert.equal(ev[ev.length - 1].v, 0);
  assert.ok(Math.abs(ev[ev.length - 1].t - ctx.currentTime - 0.4) < 1e-9);
  assert.equal(ctx.state, 'running');
  h.flush();
  assert.equal(ctx.state, 'suspended');
  const n = ctx.nodes.length;
  activate(h, IDS[3]);
  assert.equal(ctx.nodes.length, n);
  click(h); // back on reuses the context
  assert.equal(h.log.created.length, 1);
  assert.equal(ctx.state, 'running');
});

test('hidden document suspends, visible resumes only if on', () => {
  const h = load();
  click(h);
  const ctx = h.log.created[0];
  h.doc.hidden = true; h.fire('visibility' + 'change', {});
  assert.equal(h.timers.intervals.size, 0);
  h.flush();
  assert.equal(ctx.state, 'suspended');
  h.doc.hidden = false; h.fire('visibility' + 'change', {});
  assert.equal(ctx.state, 'running');
  assert.equal(h.timers.intervals.size, 1);
  click(h); h.flush();
  h.doc.hidden = true; h.fire('visibility' + 'change', {});
  h.doc.hidden = false; h.fire('visibility' + 'change', {});
  assert.equal(h.M.isOn(), false);
  assert.equal(ctx.state, 'suspended');
});

test('master gain is capped at 0.45 and fades in over 1.5s', () => {
  const h = load();
  click(h);
  const ctx = h.log.created[0];
  const m = masterOf(ctx);
  const vals = [m.gain.value, ...m.gain.events.map((e) => e.v)];
  assert.ok(Math.max(...vals) <= 0.45 + 1e-9);
  assert.equal(m.gain.events.at(-1).v, 0.45);
  assert.equal(m.gain.events.at(-1).t, 1.5);
  assert.ok(ctx.nodes.some((n) => n.kind === 'comp'), 'compressor');
  assert.ok(ctx.nodes.some((n) => n.kind === 'filter' && n.type === 'lowpass'), 'lowpass');
  assert.ok(ctx.nodes.some((n) => n.kind === 'conv'), 'reverb');
});

test('recipes match data ids and carry required fields', () => {
  const { M } = load({ withDom: false });
  assert.deepEqual(Object.keys(M.recipes).sort(), [...IDS].sort());
  for (const id of IDS) {
    const r = M.recipes[id];
    assert.ok(Array.isArray(r.scale) && r.scale.length >= 5, id);
    assert.ok(r.root >= 50 && r.root <= 500, id);
    assert.ok(r.bpm >= 40 && r.bpm <= 70, id);
    assert.ok(r.pad && r.pad.type && Array.isArray(r.pad.notes), id);
    assert.ok(r.pluck && r.pluck.type && r.pluck.decay > 0 && r.pluck.density > 0, id);
    assert.ok(r.octaves >= 1 && typeof r.mood === 'string' && r.mood, id);
    assert.match(r.credit, /^Synthesized ambient, inspired by .+; not a recording$/, id);
    for (const t of [r.pad.type, r.pluck.type]) assert.ok(t === 'sine' || t === 'triangle', id);
  }
  assert.equal(M.recipes['ogoh-ogoh-kesiman-denpasar-bali'].mood, 'hush');
});

test('schedule: every recipe makes safe, soft, enveloped notes', () => {
  const { M } = load({ withDom: false });
  for (const id of IDS) {
    const { ctx, voices } = notes(M, id, 0, 10);
    assert.ok(voices.length >= 1, `${id} has notes`);
    for (const v of voices) {
      if (v.kind === 'osc') {
        assert.ok(v.frequency.value >= 30 && v.frequency.value <= 4000, `${id} f=${v.frequency.value}`);
        assert.ok(['sine', 'triangle'].includes(v.type), id);
      } else {
        const f = v.out[0];
        assert.ok(f.frequency.value >= 30 && f.frequency.value <= 4000, `${id} filter`);
      }
      const g = gainOf(ctx, v);
      const e = g.gain.events;
      assert.equal(e.length, 4, id);
      assert.equal(e[0].v, 0);
      assert.equal(e[3].v, 0);
      const peak = e[1].v;
      assert.ok(peak > 0 && peak <= 0.12, `${id} peak ${peak}`);
      assert.ok(e[1].t - e[0].t >= 0.02 - 1e-9, `${id} attack`);
      assert.ok(e[3].t - e[2].t >= 0.2 - 1e-9, `${id} release`);
      assert.ok(v.started >= 0 && v.started < 10 && v.stopped > e[3].t, id);
    }
  }
});

test('schedule is deterministic and window-independent', () => {
  const { M } = load({ withDom: false });
  const sig = (id, a, b) => notes(M, id, a, b).voices.map((v) => [v.kind, v.type, v.frequency.value, v.detune.value, v.started].join(':'));
  for (const id of IDS) {
    assert.deepEqual(sig(id, 0, 10), sig(id, 0, 10), id);
    const whole = sig(id, 0, 30).sort();
    const parts = [...sig(id, 0, 7), ...sig(id, 7, 19), ...sig(id, 19, 30)].sort();
    assert.deepEqual(parts, whole, `${id} windows`);
  }
});

test('bali is very sparse: at most one note per 5s', () => {
  const { M } = load({ withDom: false });
  const { voices } = notes(M, 'ogoh-ogoh-kesiman-denpasar-bali', 0, 120);
  assert.ok(voices.length <= 24, `${voices.length}`);
  const starts = voices.map((v) => v.started).sort((a, b) => a - b);
  for (let i = 1; i < starts.length; i++) {
    const gap = starts[i] - starts[i - 1];
    assert.ok(gap >= 6 - 1e-9 && gap <= 10 + 1e-9, `gap ${gap}`);
  }
});

test('source: size, no nondeterministic randomness, no audio at load', () => {
  assert.ok(Buffer.byteLength(SRC) <= 14 * 1024, `${Buffer.byteLength(SRC)} bytes`);
  assert.doesNotMatch(SRC, /Math\.random|Date\.now|new Date|performance\.now/);
  assert.doesNotMatch(SRC, /createMediaElementSource|new Audio\(|<audio|https?:\/\//);
  const m = SRC.match(/function schedule[\s\S]*?\n {1,2}\}\n/);
  assert.ok(m && !/Math\.random/.test(m[0]));
});

test('CommonJS export mirrors window.NYMusic', () => {
  const sb = { module: { exports: {} }, setInterval() {}, clearInterval() {}, setTimeout() {}, window: null };
  sb.window = sb;
  vm.runInNewContext(SRC, sb);
  assert.equal(sb.module.exports, sb.NYMusic);
  for (const k of ['recipes', 'schedule', 'toggle', 'isOn', 'stopAll']) assert.ok(k in sb.NYMusic, k);
});
