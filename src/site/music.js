/* Synthesized ambient music (Web Audio). AudioContext is created only in a .play click. */
(function () {
 'use strict';
 var root = typeof window !== 'undefined' ? window : globalThis;
 var MAX_MASTER = 0.45;

 function mulberry32(a) {
  return function () {
   a |= 0; a = (a + 0x6d2b79f5) | 0;
   var t = Math.imul(a ^ (a >>> 15), 1 | a);
   t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
   return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
 }
 function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; }
 // rand(key): keyed, so any time window yields the same notes
 function makeRand(seed) { return function (key) { return mulberry32((seed ^ Math.imul(key + 1, 2654435761)) >>> 0)(); }; }

 var recipes = {};
 function R(id, from, o) {
  o.id = id; o.seed = hash(id); o.octaves = o.octaves || 2;
 if (o.pad) o.pad.type = o.pad.type || 'sine';
 o.pluck.type = o.pluck.type || 'sine';
  o.credit = 'Synthesized ambient, inspired by ' + from + '; not a recording';
  recipes[id] = o;
 }
 var NO = { notes: [] };
 R('stonehaven-fireballs-scotland', 'Scottish mixolydian tunes', { scale: [0, 2, 4, 5, 7, 9, 10], root: 146.8, bpm: 56, mood: 'ember',
 pad: { type: 'triangle', gain: 0.035, notes: [0, 2, 4] }, pluck: { decay: 2, density: 0.35 }, drone: { gain: 0.05, fifth: 1 } });
 R('burning-of-the-clavie-burghead-scotland', 'Scottish dorian drones', { scale: [0, 2, 3, 5, 7, 9, 10], root: 130.8, bpm: 48, mood: 'smoke',
 pad: { gain: 0.04, notes: [0, 2, 4] }, pluck: { type: 'triangle', decay: 2.2, density: 0.25 }, drone: { gain: 0.05, fifth: 1 } });
 R('enkutatash-entoto-raguel-ethiopia', 'Ethiopian qenet (tizita-like)', { scale: [0, 2, 3, 7, 8], root: 196, bpm: 60, mood: 'sunrise',
 pad: { gain: 0.035, notes: [0, 1, 3] }, pluck: { type: 'triangle', decay: 1.8, density: 0.3 } });
 R('songkran-luang-prabang-laos', 'Lao and Thai bell music', { scale: [0, 2, 5, 7, 9], root: 261.6, bpm: 60, mood: 'water',
 pad: { gain: 0.03, notes: [0, 1, 2] }, pluck: { decay: 2.5, density: 0.4, bell: 1 } });
 R('tsagaan-sar-mongolia', 'Mongolian long-song drones', { scale: [0, 2, 4, 7, 9], root: 98, bpm: 42, octaves: 3, mood: 'steppe',
 pad: { gain: 0.06, notes: [0, 2, 4] }, pluck: { type: 'triangle', decay: 3, density: 0.15 }, drone: { gain: 0.07 } });
 R('newroz-palangan-iran', 'Kurdish and Persian modes', { scale: [0, 2, 3, 5, 7, 8, 10], cents: [0, -50, 0, 0, -30, 0, 0], root: 164.8, bpm: 52, mood: 'fire',
 pad: { gain: 0.035, notes: [0, 2, 4] }, pluck: { type: 'triangle', decay: 2, density: 0.3 }, drone: { gain: 0.04, fifth: 1 } });
 R('ano-viejo-sangolqui-ecuador', 'Andean pentatonic melodies', { scale: [0, 3, 5, 7, 10], root: 220, bpm: 62, mood: 'andes',
 pad: { type: 'triangle', gain: 0.03, notes: [0, 1, 2] }, pluck: { decay: 1.6, density: 0.35 } });
 R('junkanoo-bahamas', 'Caribbean shaker rhythms', { scale: [0, 2, 4, 7, 9], root: 196, bpm: 70, mood: 'sway',
 pad: { gain: 0.03, notes: [0, 1, 2] }, pluck: { decay: 1.2, density: 0.45 }, extra: { kind: 'rattle', gain: 0.012 } });
 R('namahage-oga-japan', 'Japanese in-scale koto music', { scale: [0, 1, 5, 7, 8], root: 110, bpm: 44, mood: 'hearth',
 pad: { gain: 0.03, notes: [0, 2] }, pluck: { type: 'triangle', decay: 2.8, density: 0.15 }, drone: { gain: 0.055, fifth: 1 } });
 R('ogoh-ogoh-kesiman-denpasar-bali', 'Balinese pelog bells (Nyepi, day of silence)', { scale: [0, 1, 3, 7, 8], root: 293.7, bpm: 40, mood: 'hush',
 pad: NO, pluck: { decay: 4, density: 1, every: 8, jit: 1, gain: 0.035 } });
 R('pohela-boishakh-ramna-batamul-dhaka-bangladesh', 'Bengali raga and tanpura', { scale: [0, 1, 3, 5, 7, 8, 10], root: 138.6, bpm: 52, mood: 'dawn',
 pad: { gain: 0.025, notes: [0, 2, 4] }, pluck: { decay: 2, density: 0.2 }, drone: { tanpura: 1, gain: 0.03 } });
 R('sardine-drop-eastport-maine', 'foggy harbours', { scale: [0, 4, 7, 11, 14], root: 130.8, bpm: 40, mood: 'fog',
 pad: { gain: 0.035, notes: [0, 1, 2, 3] }, pluck: { decay: 3, density: 0.08 }, extra: { kind: 'horn', gain: 0.035, every: 12, f: 55 } });
 R('willkakuti-tiwanaku-bolivia', 'Andean panpipes', { scale: [0, 3, 5, 7, 10], root: 196, bpm: 44, mood: 'dawn',
 pad: { gain: 0.03, notes: [0, 1, 2], a: 4 }, pluck: { decay: 1.8, density: 0.2, breath: 1 } });
 R('kiritimati-first-new-year-kiribati', 'Pacific ocean swells', { scale: [0, 2, 4, 7, 9], root: 174.6, bpm: 46, mood: 'ocean',
 pad: { gain: 0.02, notes: [0, 2] }, pluck: { decay: 3, density: 0.1 }, extra: { kind: 'sea', gain: 0.05, every: 9 } });
 R('gisborne-first-sunrise-new-zealand', 'bright morning pads', { scale: [0, 2, 4, 5, 7, 9, 11], root: 196, bpm: 58, mood: 'sunrise',
 pad: { type: 'triangle', gain: 0.04, notes: [0, 2, 4], a: 4 }, pluck: { decay: 2, density: 0.2 } });
 R('bisket-jatra-bhaktapur-nepal', 'Nepali folk music', { scale: [0, 2, 4, 5, 7, 9], root: 164.8, bpm: 64, mood: 'festival',
 pad: { gain: 0.03, notes: [0, 2] }, pluck: { type: 'triangle', decay: 1.6, density: 0.3 }, drone: { gain: 0.04 }, extra: { kind: 'tick', gain: 0.05 } });

 function freqOf(rc, d) {
  var n = rc.scale.length, o = Math.floor(d / n), i = d - o * n;
  return { f: rc.root * Math.pow(2, (rc.scale[i] + 12 * o) / 12), c: rc.cents ? rc.cents[i] || 0 : 0 };
 }

 function noiseBuf(ctx) {
  if (ctx.nyNoise) return ctx.nyNoise;
  var sr = ctx.sampleRate || 44100, rnd = mulberry32(12345), b = ctx.createBuffer(1, sr * 2, sr), d = b.getChannelData(0);
  for (var i = 0; i < d.length; i++) d[i] = rnd() * 2 - 1;
  return (ctx.nyNoise = b);
 }

 function env(g, peak, t, a, d, r) {
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(peak, t + a);
  g.gain.linearRampToValueAtTime(peak, t + a + d);
  g.gain.linearRampToValueAtTime(0, t + a + d + r);
  return t + a + d + r + 0.05;
 }
 function voice(ctx, dest, type, f, cents, peak, t, a, d, r) {
  var o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = f;
  if (cents) o.detune.value = cents;
  var end = env(g, peak, t, a, d, r);
  o.connect(g); g.connect(dest); o.start(t); o.stop(end);
 }
 function noise(ctx, dest, ftype, f, q, peak, t, a, d, r) {
  var s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noiseBuf(ctx); s.loop = true;
  fl.type = ftype; fl.frequency.value = f; fl.Q.value = q;
  var end = env(g, peak, t, a, d, r);
  s.connect(fl); fl.connect(g); g.connect(dest); s.start(t); s.stop(end);
 }
 function each(rand, layer, t0, t1, period, off, jit, fn) {
  var k0 = Math.max(0, Math.floor((t0 - off - jit) / period)), k1 = Math.ceil((t1 - off + jit) / period);
  for (var k = k0; k <= k1; k++) {
   var s = off + k * period + (jit ? (rand(layer * 1e7 + k * 8 + 7) - 0.5) * 2 * jit : 0);
   if (s >= t0 && s < t1) fn(k, s);
  }
 }

 function schedule(ctx, dest, rc, t0, t1, rand) {
  rand = rand || makeRand(rc.seed);
  var beat = 60 / rc.bpm, n = rc.scale.length, span = n * rc.octaves;
  var pad = rc.pad, pl = rc.pluck, dr = rc.drone, ex = rc.extra, L = beat * 8;
  var r = function (layer, k, j) { return rand(layer * 1e7 + k * 8 + j); };

  if (pad && pad.notes.length) {
   each(rand, 1, t0, t1, L, 0, 0, function (k, s) {
    var walk = [0, 0, 2, 3], sh = walk[Math.floor(r(1, k, 0) * walk.length)], a = pad.a || 1.5;
    pad.notes.forEach(function (nt, i) {
     var p = freqOf(rc, nt + sh);
     voice(ctx, dest, pad.type, p.f, p.c + (r(1, k, i + 1) - 0.5) * 8, pad.gain, s, a, L - a, 3);
    });
   });
  }
  if (dr) {
   if (dr.tanpura) {
    var ratios = [0.75, 1, 1, 0.5], tp = beat * 1.5;
    each(rand, 3, t0, t1, tp, 0, 0, function (k, s) {
     voice(ctx, dest, 'triangle', rc.root * ratios[k % 4], 0, dr.gain, s, 0.04, 0.1, 3.2);
    });
   } else {
    each(rand, 3, t0, t1, L, 0, 0, function (k, s) {
     voice(ctx, dest, 'sine', rc.root / 2, 0, dr.gain, s, 2.5, L - 2.5, 3.5);
     if (dr.fifth) voice(ctx, dest, 'sine', rc.root * 0.75, 0, dr.gain * 0.5, s, 2.5, L - 2.5, 3.5);
    });
   }
  }
  if (pl) {
   var every = pl.every, period = every || beat / 2;
   each(rand, 2, t0, t1, period, every ? 1 : 0, pl.jit || 0, function (k, s) {
    if (!every && r(2, k, 0) >= pl.density) return;
    var d = Math.floor(Math.pow(r(2, k, 1), 1.4) * span), p = freqOf(rc, d), g = pl.gain || 0.05;
    voice(ctx, dest, pl.type, p.f, p.c, g, s, 0.02, 0.03, pl.decay);
    if (pl.bell && p.f * 2.76 < 3900) voice(ctx, dest, 'sine', p.f * 2.76, p.c, g * 0.25, s, 0.02, 0.02, pl.decay * 0.4);
    if (pl.breath) noise(ctx, dest, 'bandpass', Math.min(p.f * 2, 3500), 8, g * 0.5, s, 0.12, 0.2, 0.6);
   });
  }
  if (ex) {
   if (ex.kind === 'rattle') {
    each(rand, 4, t0, t1, beat / 2, 0, 0, function (k, s) {
     if (r(4, k, 0) < 0.6) noise(ctx, dest, 'bandpass', 3000, 1, ex.gain, s, 0.02, 0.01, 0.2);
    });
   } else if (ex.kind === 'tick') {
    each(rand, 4, t0, t1, beat * 2, 0, 0, function (k, s) {
     voice(ctx, dest, 'sine', k % 2 ? 110 : 90, 0, ex.gain, s, 0.02, 0.01, 0.35);
    });
   } else if (ex.kind === 'sea') {
    each(rand, 4, t0, t1, ex.every, 0, 1.5, function (k, s) {
     noise(ctx, dest, 'lowpass', 400 + r(4, k, 0) * 300, 0.7, ex.gain, s, 3, 1.5, 4);
    });
   } else if (ex.kind === 'horn') {
    each(rand, 4, t0, t1, ex.every, 3, 1.5, function (k, s) {
     voice(ctx, dest, 'sine', ex.f, 0, ex.gain, s, 1.5, 2, 2.5);
    });
   }
  }
 }

 function AUDIO() { return root.AudioContext || root.webkitAudioContext; }
 var doc = typeof document !== 'undefined' ? document : null;
 var ctx = null, master = null, sum = null, reverb = null, track = null, timer = null;
 var on = false, activeId = null;

 function ramp(param, v, dur) {
  var now = ctx.currentTime;
  param.cancelScheduledValues(now);
  param.setValueAtTime(param.value, now);
  param.linearRampToValueAtTime(v, now + dur);
 }
 function buildGraph() {
  var AC = AUDIO();
  if (!AC) return false;
  ctx = new AC();
  sum = ctx.createGain();
  var lp = ctx.createBiquadFilter(), comp = ctx.createDynamicsCompressor(), wet = ctx.createGain();
  lp.type = 'lowpass'; lp.frequency.value = 3200; lp.Q.value = 0.5;
  comp.threshold.value = -20; comp.ratio.value = 6; comp.attack.value = 0.01; comp.release.value = 0.3;
  master = ctx.createGain(); master.gain.value = 0;
  reverb = ctx.createConvolver();
  var sr = ctx.sampleRate || 44100, len = Math.floor(sr * 1.8), ir = ctx.createBuffer(2, len, sr), rnd = mulberry32(777);
  for (var c = 0; c < 2; c++) {
   var d = ir.getChannelData(c);
   for (var i = 0; i < len; i++) d[i] = (rnd() * 2 - 1) * Math.pow(1 - i / len, 2.5);
  }
  reverb.buffer = ir; wet.gain.value = 0.4;
  sum.connect(lp); sum.connect(reverb); reverb.connect(wet); wet.connect(lp);
  lp.connect(comp); comp.connect(master); master.connect(ctx.destination);
  return true;
 }
 function drop(t, ms) { setTimeout(function () { t.bus.disconnect(); }, ms); }
 function stopTimer() { if (timer !== null) { clearInterval(timer); timer = null; } }
 function pump() {
  if (!track || !ctx) return;
  var t1 = ctx.currentTime + 1.5;
  schedule(ctx, track.bus, track.rc, track.next, t1, track.rand);
  track.next = t1;
 }
 function startTrack(id) {
  var rc = recipes[id];
  if (!ctx || !rc || (track && track.id === id)) return;
  stopTimer();
  var now = ctx.currentTime, old = track;
  if (old) {
   ramp(old.bus.gain, 0, 2);
   drop(old, 2100);
  }
  var bus = ctx.createGain();
  bus.gain.value = 0; bus.connect(sum);
  track = { id: id, rc: rc, bus: bus, next: now, rand: makeRand(rc.seed) };
  ramp(bus.gain, 1, 2);
  pump();
  timer = setInterval(pump, 250);
 }
 function silence() {
  stopTimer();
  if (track) {
   var old = track; track = null;
   drop(old, 500);
  }
 }
 function fadeOutSuspend() {
  if (!ctx) return;
  ramp(master.gain, 0, 0.4);
  stopTimer();
  setTimeout(function () {
   if (!on || doc.hidden) { var p = ctx.suspend(); if (p && p.catch) p.catch(function () {}); }
  }, 450);
 }
 function fadeIn() {
  var p = ctx.resume(); if (p && p.catch) p.catch(function () {});
  ramp(master.gain, MAX_MASTER, 1.5);
 }
 function labels() {
  if (!doc) return;
  var bs = doc.querySelectorAll('.play');
  for (var i = 0; i < bs.length; i++) {
   var b = bs[i], reel = b.closest('.reel'), h = reel && reel.querySelector('h2'), name = h ? h.textContent.trim() : '';
   b.textContent = on ? 'Stop music' : 'Play music';
   b.setAttribute('aria-pressed', on ? 'true' : 'false');
   b.setAttribute('aria-label', (on ? 'Stop' : 'Play') + ' music' + (name ? ' for ' + name : ''));
  }
 }
 function toggle(id) {
  if (on) {
   on = false; silence(); fadeOutSuspend();
  } else {
   if (!ctx && !buildGraph()) return false;
   on = true;
   if (id) activeId = id;
   fadeIn();
   if (activeId) startTrack(activeId);
  }
  labels();
  return on;
 }
 function stopAll() { on = false; silence(); if (ctx) fadeOutSuspend(); labels(); }
 function isOn() { return on; }

 if (doc) {
  var reelId = function (b) { var r = b.closest('.reel'); return r && r.id; };
  doc.addEventListener('click', function (e) {
   var t = e.target, b = t && t.closest && t.closest('.play');
   if (!b) return;
   toggle(reelId(b) || activeId);
  });
  doc.addEventListener('ny:activate', function (e) {
   activeId = e.detail && e.detail.id;
   if (on && ctx) startTrack(activeId);
  });
  doc.addEventListener('visibilitychange', function () {
   if (!ctx || !on) return;
   if (doc.hidden) fadeOutSuspend();
   else { fadeIn(); if (track) { track.next = ctx.currentTime; timer = timer || setInterval(pump, 250); } else if (activeId) startTrack(activeId); }
  });
  var init = function () {
   if (!AUDIO()) return;
   var bs = doc.querySelectorAll('.play');
   for (var i = 0; i < bs.length; i++) bs[i].removeAttribute('hidden');
   labels();
  };
  if (doc.readyState === 'loading') doc.addEventListener('readystatechange', init); else init();
 }

 var api = { recipes: recipes, schedule: schedule, toggle: toggle, isOn: isOn, stopAll: stopAll };
 root.NYMusic = api;
 if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
