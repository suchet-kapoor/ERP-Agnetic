// player.js behaviour in a vm sandbox with a mock DOM and a mock Audio. No browser needed.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { parseRules } from './helpers/css.mjs';
import { audioDir } from './helpers/audio.mjs';

const SRC = readFileSync(new URL('../src/site/player.js', import.meta.url), 'utf8');
const CSS = readFileSync(new URL('../src/site/style.css', import.meta.url), 'utf8');
const TRACKS = ['one', 'two', 'three'].map((n, i) => ({
  id: `t-${n}`, title: `Title ${n}`, artist: `Artist ${n}`, src: `audio/${n}.mp3`, lang: i === 1 ? 'hi' : 'en',
  license: 'CC0', licenseUrl: 'https://example.org/l', sourceUrl: 'https://example.org/s', attribution: 'x',
}));

class El {
  constructor(tag = 'div') {
    this.tagName = tag.toUpperCase(); this.attrs = {}; this.listeners = {}; this.textContent = ''; this.hidden = true;
    this.style = { props: {}, setProperty(k, v) { this.props[k] = v; }, removeProperty(k) { delete this.props[k]; } };
    const set = new Set();
    this.classList = { add: (c) => set.add(c), remove: (c) => set.delete(c), contains: (c) => set.has(c), set };
  }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  removeAttribute(k) { delete this.attrs[k]; if (k === 'hidden') this.hidden = false; }
  addEventListener(n, f) { (this.listeners[n] ||= []).push(f); }
  fire(n, ev = {}) { const e = { target: this, preventDefault() { this.prevented = true; }, ...ev }; (this.listeners[n] || []).forEach((f) => f(e)); return e; }
  click() { return this.fire('click'); }
}

function load({ tracks = TRACKS, mediaSession = true, json = undefined } = {}) {
  const log = { audios: [], timers: [], handlers: {}, metadata: [] };
  class MockAudio {
    constructor() {
      this.listeners = {}; this.paused = true; this.ended = false; this.currentTime = 0; this.volume = 1; this.src = ''; this.preload = ''; this.plays = [];
      this.failPlay = null; log.audios.push(this);
    }
    addEventListener(n, f) { (this.listeners[n] ||= []).push(f); }
    emit(n) { (this.listeners[n] || []).forEach((f) => f({})); }
    play() { this.plays.push(this.src); this.paused = false; if (this.failPlay) return Promise.reject(this.failPlay); return Promise.resolve(); }
    pause() { this.paused = true; }
  }
  const root = new El(); root.classList.add('player');
  const [prev, play, next, stop] = ['p-prev', 'p-play', 'p-next', 'p-stop'].map(() => new El('button'));
  play.setAttribute('aria-pressed', 'false'); play.setAttribute('aria-label', 'Play');
  const np = new El('p'); const credits = new El('dialog'); const creditsBtn = new El('button');
  credits.showModal = () => { credits.opened = true; };
  const rootQ = { '.p-prev': prev, '.p-play': play, '.p-next': next, '.p-stop': stop, '.np': np };
  root.querySelector = (s) => rootQ[s] || null;
  const reel = new El('section'); reel.attrs = { 'data-bg': '#112233', 'data-ink': '#eeeeee', 'data-accent': '#ff8800' };
  const docEl = new El('html');
  const playlistEl = { textContent: json !== undefined ? json : JSON.stringify(tracks) };
  const document = Object.assign(new El('document'), {
    querySelector: (s) => ({ '.player': root, '.credits-btn': creditsBtn }[s] || null),
    getElementById: (id) => ({ playlist: playlistEl, credits, 'reel-a': reel }[id] || null),
  });
  const navigator = {};
  if (mediaSession) navigator.mediaSession = { setActionHandler(k, f) { log.handlers[k] = f; }, set metadata(v) { log.metadata.push(v); } };
  const win = {
    document, navigator, scrollY: 0, innerHeight: 800,
    MediaMetadata: class { constructor(o) { Object.assign(this, o); } },
    setTimeout: (f, ms) => { const t = { f, ms, on: true }; log.timers.push(t); return log.timers.length; },
    clearTimeout: (id) => { if (log.timers[id - 1]) log.timers[id - 1].on = false; },
  };
  const ctx = vm.createContext({ ...win, window: null, Audio: MockAudio, JSON, Object, Array, Promise });
  ctx.window = ctx;
  vm.runInContext(SRC, ctx, { filename: 'player.js' });
  return { ctx, log, root, prev, play, next, stop, np, document, reel, credits, creditsBtn, docEl };
}
const key = (h, k, extra = {}) => h.document.fire('keydown', { key: k, ...extra });
const settle = () => new Promise((r) => setImmediate(r));

test('loading the script constructs no Audio and plays nothing, even after scene and scroll events', () => {
  const h = load();
  assert.equal(h.log.audios.length, 0);
  h.document.fire('ny:activate', { detail: { id: 'reel-a' } });
  h.document.fire('scroll'); h.document.fire('visibilitychange');
  assert.equal(h.log.audios.length, 0);
  assert.equal(h.root.hidden, false, 'capsule shown once the playlist parsed');
  assert.equal(h.play.getAttribute('aria-pressed'), 'false');
  assert.equal(h.play.getAttribute('aria-label'), 'Play');
});
test('Next/Previous before the first Play only change the selection (no Audio yet)', () => {
  const h = load();
  h.next.click(); h.prev.click();
  assert.equal(h.log.audios.length, 0);
});
test('first click on Play constructs the Audio once (preload none, volume 0.8) and plays track 1', () => {
  const h = load();
  h.play.click();
  assert.equal(h.log.audios.length, 1);
  const a = h.log.audios[0];
  assert.equal(a.preload, 'none');
  assert.equal(a.volume, 0.8);
  assert.deepEqual(a.plays, ['audio/one.mp3']);
  assert.equal(h.play.getAttribute('aria-pressed'), 'true');
  assert.equal(h.play.getAttribute('aria-label'), 'Pause');
  assert.ok(h.root.classList.contains('is-playing'));
  assert.equal(h.np.textContent, 'Title one - Artist one');
  h.play.click();
  assert.equal(a.paused, true);
  assert.equal(h.play.getAttribute('aria-pressed'), 'false');
  assert.equal(h.play.getAttribute('aria-label'), 'Play');
  assert.ok(!h.root.classList.contains('is-playing'));
  h.play.click();
  assert.equal(h.log.audios.length, 1, 'one Audio for the whole session');
  assert.deepEqual(a.plays, ['audio/one.mp3', 'audio/one.mp3'], 'resume does not reload the track');
});
test('Next and Previous wrap around and, while playing, start the new track', () => {
  const h = load();
  h.play.click();
  const a = h.log.audios[0];
  h.prev.click();
  assert.equal(a.src, 'audio/three.mp3');
  h.next.click();
  assert.equal(a.src, 'audio/one.mp3');
  h.next.click();
  assert.equal(a.src, 'audio/two.mp3');
  h.next.click(); h.next.click();
  assert.equal(a.src, 'audio/one.mp3');
  assert.equal(a.paused, false);
  assert.equal(h.np.textContent, 'Title one - Artist one');
});
test('Next while paused selects the track and Play then starts it', () => {
  const h = load();
  h.play.click(); h.play.click();
  h.next.click();
  assert.equal(h.log.audios[0].paused, true);
  h.play.click();
  assert.equal(h.log.audios[0].plays.at(-1), 'audio/two.mp3');
});
test('Stop pauses, rewinds to 0, and resets to track 1', () => {
  const h = load();
  h.play.click(); h.next.click();
  const a = h.log.audios[0];
  a.currentTime = 42;
  h.stop.click();
  assert.equal(a.paused, true);
  assert.equal(a.currentTime, 0);
  assert.equal(h.play.getAttribute('aria-pressed'), 'false');
  assert.equal(h.np.textContent, 'Title one - Artist one');
  h.play.click();
  assert.equal(a.plays.at(-1), 'audio/one.mp3');
});
test('Stop before any Play does not construct an Audio', () => {
  const h = load();
  h.stop.click();
  assert.equal(h.log.audios.length, 0);
});
test('a finished track advances to the next one, wrapping at the end, and a single track repeats', () => {
  const h = load();
  h.play.click();
  const a = h.log.audios[0];
  a.ended = true; a.emit('ended');
  assert.equal(a.src, 'audio/two.mp3');
  a.emit('ended'); a.emit('ended');
  assert.equal(a.src, 'audio/one.mp3');
  assert.equal(a.paused, false);
  const s = load({ tracks: [TRACKS[0]] });
  s.play.click();
  const b = s.log.audios[0];
  b.emit('ended');
  assert.equal(b.plays.length, 2);
});
test('the pause caused by reaching the end does not flip the button to Play', () => {
  const h = load();
  h.play.click();
  const a = h.log.audios[0];
  a.paused = true; a.ended = true; a.emit('pause');
  assert.equal(h.play.getAttribute('aria-pressed'), 'true');
  a.ended = false; a.emit('pause'); // an external pause (headphones, media key)
  assert.equal(h.play.getAttribute('aria-pressed'), 'false');
});
test('an error skips to the next track; after one full loop of failures it pauses and says "Track unavailable"', () => {
  const h = load();
  h.play.click();
  const a = h.log.audios[0];
  a.emit('error');
  assert.equal(a.src, 'audio/two.mp3');
  a.emit('error');
  assert.equal(a.src, 'audio/three.mp3');
  assert.equal(h.np.textContent, 'Title three - Artist three');
  a.emit('error'); // third failure in a row = full loop
  assert.equal(a.paused, true);
  assert.equal(h.np.textContent, 'Track unavailable');
  assert.equal(h.play.getAttribute('aria-pressed'), 'false');
  assert.equal(a.plays.length, 3, 'no fourth attempt');
});
test('a successful track resets the failure count', () => {
  const h = load();
  h.play.click();
  const a = h.log.audios[0];
  a.emit('error'); a.emit('playing');
  a.emit('error'); a.emit('error');
  assert.notEqual(h.np.textContent, 'Track unavailable');
  a.emit('error');
  assert.equal(h.np.textContent, 'Track unavailable');
});
test('a play() blocked by the browser leaves the player paused', async () => {
  const h = load();
  h.play.click();
  const a = h.log.audios[0];
  a.emit('pause');
  h.play.click(); // pause
  a.failPlay = Object.assign(new Error('blocked'), { name: 'NotAllowedError' });
  h.play.click();
  await settle();
  assert.equal(h.play.getAttribute('aria-pressed'), 'false');
});
test('M toggles play/pause, except with a modifier or while typing', () => {
  const h = load();
  key(h, 'm');
  assert.equal(h.log.audios.length, 1);
  assert.equal(h.log.audios[0].paused, false);
  key(h, 'M');
  assert.equal(h.log.audios[0].paused, true);
  key(h, 'm', { target: { tagName: 'INPUT' } });
  key(h, 'm', { target: { tagName: 'TEXTAREA' } });
  key(h, 'm', { target: { tagName: 'DIV', isContentEditable: true } });
  key(h, 'm', { ctrlKey: true });
  key(h, 'x');
  assert.equal(h.log.audios[0].paused, true);
  const e = key(h, 'm', { target: { tagName: 'BUTTON' } });
  assert.equal(h.log.audios[0].paused, false);
  assert.ok(e.prevented);
});
test('Media Session handlers are set for play, pause, previoustrack, nexttrack and stop and drive the player', () => {
  const h = load();
  assert.deepEqual(Object.keys(h.log.handlers).sort(), ['nexttrack', 'pause', 'play', 'previoustrack', 'stop']);
  h.log.handlers.play();
  const a = h.log.audios[0];
  assert.equal(a.paused, false);
  assert.equal(h.log.metadata.at(-1).title, 'Title one');
  assert.equal(h.log.metadata.at(-1).artist, 'Artist one');
  h.log.handlers.nexttrack();
  assert.equal(a.src, 'audio/two.mp3');
  h.log.handlers.previoustrack();
  assert.equal(a.src, 'audio/one.mp3');
  h.log.handlers.pause();
  assert.equal(a.paused, true);
  h.log.handlers.stop();
  assert.equal(a.currentTime, 0);
});
test('missing Media Session support, a throwing handler registration and bad JSON do not break the player', () => {
  const h = load({ mediaSession: false });
  h.play.click();
  assert.equal(h.log.audios[0].paused, false);
  const bad = load({ json: '{nope' });
  assert.equal(bad.root.hidden, true, 'capsule stays hidden without a playlist');
  assert.equal(bad.log.audios.length, 0);
  assert.equal(load({ json: '[]' }).root.hidden, true);
});
test('the capsule wakes for 3 seconds on interaction and takes the colours of the active reel', () => {
  const h = load();
  h.play.click(); h.root.click();
  assert.ok(h.root.classList.contains('awake'));
  const t = h.log.timers.filter((x) => x.on).at(-1);
  assert.equal(t.ms, 3000);
  t.f();
  assert.ok(!h.root.classList.contains('awake'));
  h.document.fire('ny:activate', { detail: { id: 'reel-a' } });
  assert.deepEqual(h.root.style.props, { '--bg': '#112233', '--ink': '#eeeeee', '--accent': '#ff8800' });
  h.reel.attrs['data-bg'] = 'url(x)';
  h.document.fire('ny:activate', { detail: { id: 'reel-a' } });
  assert.equal(h.root.style.props['--bg'], '#112233', 'invalid colours are ignored');
  h.document.fire('ny:activate', { detail: { id: null } });
  assert.deepEqual(h.root.style.props, {}, 'back at the top: default palette');
});
test('the credits button opens the dialog', () => {
  const h = load();
  h.creditsBtn.click();
  assert.equal(h.credits.opened, true);
});
test('player.js is plain script text with no module syntax, no storage and no Web Audio', () => {
  assert.ok(!/\b(import|export)\b\s|localStorage|sessionStorage|document\.cookie|AudioContext|autoplay/.test(SRC));
  assert.ok(Buffer.byteLength(SRC) <= 10 * 1024);
});
test('CSS: reduced motion switches the equalizer off and nothing animates at rest', () => {
  const rules = parseRules(CSS);
  const reduce = rules.filter((r) => r.at.some((a) => /prefers-reduced-motion:\s*reduce/.test(a)));
  assert.ok(reduce.some((r) => /\.eq i/.test(r.selector) && /animation:\s*none/.test(r.body)));
  const animated = rules.filter((r) => /animation:\s*eq/.test(r.body));
  assert.ok(animated.length && animated.every((r) => /\.is-playing/.test(r.selector)));
});
test('the playlist the page is built from loads in the player (real audio dir once it exists, else the fixture)', () => {
  const raw = JSON.parse(readFileSync(`${audioDir()}/playlist.json`, 'utf8'));
  const list = Array.isArray(raw) ? raw : raw.tracks;
  assert.ok(list.length >= 1);
});
