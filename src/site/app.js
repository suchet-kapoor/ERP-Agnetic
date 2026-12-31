(function () {
  'use strict';
  var VERSION = '1.0.0';
  var doc = document, root = doc.documentElement, win = window;
  root.classList.add('js');
  var debug = !!(root.hasAttribute && root.hasAttribute('data-debug'));
  function warn() { if (debug && win.console) win.console.warn.apply(win.console, arguments); }

  function hash(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function mulberry32(a) {
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

  // self-check: silent unless <html data-debug>
  (function selfCheck() {
    var bad = [], a = mulberry32(hash('x')), b = mulberry32(hash('x')), i, v;
    for (i = 0; i < 8; i++) {
      v = a();
      if (v !== b()) bad.push('prng not deterministic');
      if (!(v >= 0 && v < 1)) bad.push('prng out of range');
    }
    if (bad.length) warn('NYEngine self-check:', bad.join(', '));
  })();

  var scenes = win.NYScenes || {};
  var mq = win.matchMedia ? win.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var reduced = !!(mq && mq.matches);
  var reels = [], byId = {}, dots = [];
  var active = null, cur = 0, raf = 0, last = null, slowMs = 0, quality = 1;
  var sheetOpen = null, sheetModal = false, opener = null;
  function now() { return win.performance.now(); }

  function toArr(l) { return Array.prototype.slice.call(l || []); }
  function makeInput(pal) { return { x: 0.5, y: 0.5, down: false, taps: 0, dx: 0, dy: 0, pal: pal, quality: quality }; }

  function build(el, index) {
    var id = el.id || '';
    var canvas = el.querySelector('canvas.scene');
    var ctx = null;
    try { ctx = canvas && canvas.getContext ? canvas.getContext('2d') : null; } catch (e) { ctx = null; }
    var scene = scenes[id];
    var pal = {
      bg: el.getAttribute('data-bg') || '#000',
      accent: el.getAttribute('data-accent') || '#fff',
      ink: el.getAttribute('data-ink') || '#fff'
    };
    if (canvas) {
      canvas.setAttribute('data-bg', pal.bg);
      canvas.setAttribute('data-accent', pal.accent);
      canvas.setAttribute('data-ink', pal.ink);
    }
    var s = {
      el: el, id: id, index: index, canvas: canvas, ctx: ctx, scene: scene, pal: pal,
      input: makeInput(pal), t: 0, rand: null, w: 0, h: 0, dead: false,
      more: el.querySelector('.more'), sheet: el.querySelector('dialog.sheet'), px: 0, py: 0, pt: 0
    };
    if (!canvas || !ctx || !scene || typeof scene.draw !== 'function') s.dead = true;
    reseed(s);
    return s;
  }
  function reseed(s) {
    s.rand = mulberry32(hash(s.id || 'reel' + s.index));
    s.t = 0;
    s.input = makeInput(s.pal);
  }

  function size(s) {
    if (s.dead) return;
    var c = s.canvas;
    var w = c.clientWidth || s.el.clientWidth || win.innerWidth || 640;
    var h = c.clientHeight || s.el.clientHeight || win.innerHeight || 360;
    var sc = Math.min(win.devicePixelRatio || 1, 2, 1280 / Math.max(w, h)) * quality;
    s.w = w; s.h = h;
    c.width = Math.max(1, Math.round(w * sc));
    c.height = Math.max(1, Math.round(h * sc));
    s.sc = sc;
  }

  function drawFrame(s, t) {
    if (s.dead) return;
    var ctx = s.ctx;
    try {
      ctx.setTransform(s.sc, 0, 0, s.sc, 0, 0);
      ctx.fillStyle = s.pal.bg;
      ctx.fillRect(0, 0, s.w, s.h);
      s.input.quality = quality;
      ctx.save();
      s.scene.draw(ctx, s.w, s.h, t, s.input, s.rand);
      ctx.restore();
    } catch (err) {
      s.dead = true; // isolate this scene
      warn('NYEngine: scene "' + s.id + '" disabled:', err);
      if (s === active) stopLoop();
    }
  }
  function drawStill(s) {
    if (s.dead) return;
    reseed(s);
    size(s);
    drawFrame(s, typeof s.scene.stillT === 'number' ? s.scene.stillT : 0);
  }

  function stopLoop() {
    if (raf) { win.cancelAnimationFrame(raf); raf = 0; }
    last = null;
  }
  function startLoop() {
    if (raf || !active || active.dead || reduced || doc.hidden) return;
    last = null;
    raf = win.requestAnimationFrame(frame);
  }
  function frame(ts) {
    raf = 0;
    var s = active;
    if (!s || s.dead || reduced || doc.hidden) return;
    raf = win.requestAnimationFrame(frame);
    if (last === null) last = ts;
    var dt = ts - last;
    if (dt > 0 && dt < 30) return; // 30fps cap
    last = ts;
    var d = Math.min(dt, 100) / 1000;
    s.t += d;
    var inp = s.input, k = Math.pow(0.9, dt / 16.7 || 0);
    inp.dx *= k; inp.dy *= k;
    var t0 = now();
    drawFrame(s, s.t);
    if (now() - t0 > 24) slowMs += dt; else slowMs = 0;
    if (slowMs >= 1000 && quality === 1) {
      quality = 0.5; slowMs = 0;
      size(s);
    }
  }

  function setHash(s) {
    var h = s.id ? '#' + s.id : '';
    if ((win.location.hash || '') === h) return;
    try { win.history.replaceState(null, '', win.location.pathname + win.location.search + h); } catch (e) { /* ignore */ }
  }
  function markDots(id) {
    dots.forEach(function (b) {
      if (b.getAttribute('data-target') === id) b.setAttribute('aria-current', 'true');
      else b.removeAttribute('aria-current');
    });
  }
  function activate(s) {
    if (active === s) return;
    stopLoop();
    if (active && active.el && active.el.classList) active.el.classList.remove('is-active');
    active = s; cur = s.index;
    if (s.el && s.el.classList) s.el.classList.add('is-active');
    if (!reduced) { reseed(s); size(s); }
    setHash(s);
    markDots(s.id);
    if (typeof CustomEvent === 'function' && document.dispatchEvent) document.dispatchEvent(new CustomEvent('ny:activate', { detail: { id: s.id } }));
    if (!reduced) startLoop();
  }
  function deactivate(s) {
    if (active !== s) return;
    stopLoop();
    active = null;
    if (typeof CustomEvent === 'function' && document.dispatchEvent) document.dispatchEvent(new CustomEvent('ny:activate', { detail: { id: null } }));
  }

  function go(i) {
    var s = reels[clamp(i, 0, reels.length - 1)];
    if (s && s.el.scrollIntoView) s.el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  }

  function onClosed() {
    var s = sheetOpen;
    if (!s) return;
    sheetOpen = null;
    if (s.more) s.more.setAttribute('aria-expanded', 'false');
    if (opener && opener.focus) opener.focus();
    opener = null;
  }
  function openSheet(s) {
    var d = s.sheet;
    if (!d || sheetOpen) return;
    sheetOpen = s; opener = s.more;
    sheetModal = typeof d.showModal === 'function';
    if (sheetModal) {
      try { d.showModal(); } catch (e) { sheetModal = false; d.setAttribute('open', ''); }
    } else d.setAttribute('open', '');
    s.more.setAttribute('aria-expanded', 'true');
    var f = d.querySelector('button, a[href]');
    if (!sheetModal && f) f.focus();
  }
  function closeSheet() {
    var s = sheetOpen;
    if (!s) return;
    var d = s.sheet;
    if (typeof d.close === 'function') { try { d.close(); } catch (e) { d.removeAttribute('open'); } }
    else d.removeAttribute('open');
    onClosed(); // idempotent with the native close event
  }

  function interactive(el) {
    var tag = el && el.tagName;
    return tag === 'BUTTON' || tag === 'A' || tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'SUMMARY';
  }
  function inEl(e) { var t = e.target; return !!(t && t.closest && t.closest('button,a,dialog')); }
  function pointerPos(s, e) {
    var r = s.canvas.getBoundingClientRect(), w = r.width || 1, h = r.height || 1;
    var x = clamp((e.clientX - r.left) / w, 0, 1), y = clamp((e.clientY - r.top) / h, 0, 1);
    var t = e.timeStamp || now(), dt = (t - s.pt) / 1000;
    if (s.pt && dt > 0 && dt < 0.5) {
      s.input.dx = clamp(Math.abs(x - s.px) / dt, 0, 3);
      s.input.dy = clamp(Math.abs(y - s.py) / dt, 0, 3);
    }
    s.px = x; s.py = y; s.pt = t;
    s.input.x = x; s.input.y = y;
  }
  function wireReel(s) {
    var el = s.el;
    if (!s.dead) {
      el.addEventListener('pointermove', function (e) { if (active === s) pointerPos(s, e); });
      el.addEventListener('pointerdown', function (e) {
        if (active !== s || inEl(e)) return;
        pointerPos(s, e);
        s.input.down = true; s.input.taps++;
      });
    }
    if (s.more && s.sheet) {
      s.more.addEventListener('click', function () { if (sheetOpen === s) closeSheet(); else openSheet(s); });
      s.sheet.addEventListener('close', onClosed);
      s.sheet.addEventListener('click', function (e) {
        if (e.target && e.target.closest && e.target.closest('[data-close], .close')) closeSheet();
      });
    }
  }

  function onKeyDown(e) {
    var k = e.key, s = active, tgt = e.target;
    if (k === 'Escape') {
      if (sheetOpen) { closeSheet(); e.preventDefault(); }
      return;
    }
    if (sheetOpen) {
      if (k === 'Tab' && !sheetModal) trapTab(e);
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (tgt && tgt.closest && tgt.closest('dialog')) return; // the credits dialog handles its own keys
    var tag = tgt && tgt.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    var base = active ? cur : ((win.pageYOffset || 0) < 8 ? -1 : cur);
    if (k === 'PageDown') { go(base + 1); e.preventDefault(); }
    else if (k === 'PageUp') { if (base >= 0) go(base - 1); e.preventDefault(); }
    else if (k === 'Home') { go(0); e.preventDefault(); }
    else if (k === 'End') { go(reels.length - 1); e.preventDefault(); }
    else if (s && !s.dead) {
      var inp = s.input;
      if (k === 'ArrowLeft') inp.x = clamp(inp.x - 0.05, 0, 1);
      else if (k === 'ArrowRight') inp.x = clamp(inp.x + 0.05, 0, 1);
      else if (k === 'ArrowUp') inp.y = clamp(inp.y - 0.05, 0, 1);
      else if (k === 'ArrowDown') inp.y = clamp(inp.y + 0.05, 0, 1);
      else if ((k === ' ') && !interactive(tgt)) inp.down = true;
      else if (k === 'Enter' && !interactive(tgt)) inp.taps++;
      else return;
      e.preventDefault();
    }
  }
  function onKeyUp(e) {
    if ((e.key === ' ') && active) active.input.down = false;
  }
  function trapTab(e) {
    var f = toArr(sheetOpen.sheet.querySelectorAll('a[href],button,summary')), n = f.length;
    if (!n) return;
    var a = doc.activeElement;
    if (e.shiftKey && a === f[0]) { f[n - 1].focus(); e.preventDefault(); }
    else if (!e.shiftKey && a === f[n - 1]) { f[0].focus(); e.preventDefault(); }
  }

  function init() {
    toArr(doc.querySelectorAll('[data-js-only]')).forEach(function (n) { n.hidden = false; n.removeAttribute('hidden'); });
    toArr(doc.querySelectorAll('.reel')).forEach(function (el, i) {
      var s = build(el, i);
      reels.push(s);
      if (s.id) byId[s.id] = s;
      wireReel(s);
    });
    if (!reels.length) return;
    dots = toArr(doc.querySelectorAll('nav[aria-label=Places] button[data-target]'));
    dots.forEach(function (b) {
      b.addEventListener('click', function () {
        var t = byId[b.getAttribute('data-target')];
        if (t) go(t.index);
      });
    });

    // jump to hash before the observer reports
    var initial = byId[decodeURIComponent((win.location.hash || '').slice(1))];
    if (initial && initial.el.scrollIntoView) initial.el.scrollIntoView({ behavior: 'auto', block: 'start' });

    if (reduced) reels.forEach(drawStill);

    if (win.IntersectionObserver) {
      var io = new win.IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          var s = byId[en.target.id] || reels.filter(function (r) { return r.el === en.target; })[0];
          if (!s) return;
          if (en.isIntersecting && en.intersectionRatio >= 0.6) activate(s);
          else deactivate(s);
        });
      }, { threshold: [0, 0.6, 1] });
      reels.forEach(function (s) { io.observe(s.el); });
    }

    doc.addEventListener('keydown', onKeyDown);
    doc.addEventListener('keyup', onKeyUp);
    ['pointerup', 'pointercancel'].forEach(function (n) {
      doc.addEventListener(n, function () { if (active) active.input.down = false; });
    });
    doc.addEventListener('visibilitychange', function () {
      if (doc.hidden) stopLoop(); else startLoop();
    });
    win.addEventListener('resize', function () {
      if (reduced) reels.forEach(drawStill);
      else if (active) size(active);
    });
    if (mq) {
      var onMq = function () {
        reduced = !!mq.matches;
        if (reduced) { stopLoop(); reels.forEach(drawStill); } else startLoop();
      };
      if (mq.addEventListener) mq.addEventListener('change', onMq);
    }
  }

  try { init(); } catch (err) { warn('NYEngine init failed:', err); }
  win.NYEngine = { version: VERSION };
})();
