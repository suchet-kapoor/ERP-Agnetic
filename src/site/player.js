// One global music player. Plain script, no dependencies.
// The playlist is embedded by the build in <script type="application/json" id="playlist">.
// Nothing is created or played at load: the Audio element is built on the first Play (click or M key).
(function () {
  'use strict';
  var doc = document, win = window;
  var root = doc.querySelector('.player');
  if (!root) return;

  var tracks = [];
  try { tracks = JSON.parse(doc.getElementById('playlist').textContent); } catch (err) { tracks = []; }
  if (!Array.isArray(tracks) || !tracks.length) { root.hidden = true; return; }
  root.hidden = false; root.removeAttribute('hidden');

  var VOLUME = 0.8;
  var btnPrev = root.querySelector('.p-prev'), btnPlay = root.querySelector('.p-play');
  var btnNext = root.querySelector('.p-next'), btnStop = root.querySelector('.p-stop');
  var label = root.querySelector('.np');
  var audio = null, idx = 0, loaded = -1, playing = false, failures = 0, timer = 0;

  function text(t) { return t.title + ' - ' + t.artist; }
  function say(msg) { if (label) label.textContent = msg; wake(); }
  // Full opacity for 3 seconds after any interaction or track change.
  function wake() {
    root.classList.add('awake');
    if (timer) win.clearTimeout(timer);
    timer = win.setTimeout(function () { root.classList.remove('awake'); timer = 0; }, 3000);
  }

  function setPlaying(v) {
    playing = !!v;
    btnPlay.setAttribute('aria-pressed', playing ? 'true' : 'false');
    btnPlay.setAttribute('aria-label', playing ? 'Pause' : 'Play');
    root.classList[playing ? 'add' : 'remove']('is-playing');
    try { if (win.navigator.mediaSession) win.navigator.mediaSession.playbackState = playing ? 'playing' : 'paused'; } catch (err) { /* ignore */ }
  }

  function meta() {
    var t = tracks[idx];
    try {
      if (win.navigator.mediaSession && win.MediaMetadata) win.navigator.mediaSession.metadata = new win.MediaMetadata({ title: t.title, artist: t.artist });
    } catch (err) { /* ignore */ }
  }

  function ensure() {
    if (audio) return;
    audio = new Audio();
    audio.preload = 'none';
    audio.volume = VOLUME;
    audio.addEventListener('ended', function () { move(1, true); });
    audio.addEventListener('error', onError);
    audio.addEventListener('playing', function () { failures = 0; setPlaying(true); });
    audio.addEventListener('pause', function () { if (audio.paused && !audio.ended && playing) setPlaying(false); });
  }

  function load() {
    ensure();
    audio.src = tracks[idx].src;
    loaded = idx;
  }

  function start() {
    ensure();
    if (loaded !== idx) load();
    setPlaying(true);
    var p;
    try { p = audio.play(); } catch (err) { p = null; }
    if (p && p.catch) p.catch(function (err) {
      // Blocked by the browser: stay paused. Other failures arrive as an 'error' event.
      if (err && err.name === 'NotAllowedError') setPlaying(false);
    });
    say(text(tracks[idx]));
    meta();
  }

  function pause() {
    if (audio) audio.pause();
    setPlaying(false);
    wake();
  }

  function toggle() { if (playing) pause(); else start(); }

  // Move to another track (wraps). While playing, the new track starts at once; otherwise only the selection changes.
  function move(step, keepGoing) {
    var n = tracks.length;
    idx = (idx + step % n + n) % n;
    if (playing || keepGoing) { loaded = -1; start(); }
    else { say(text(tracks[idx])); meta(); }
  }

  function stop() {
    if (audio) {
      audio.pause();
      try { audio.currentTime = 0; } catch (err) { /* ignore */ }
    }
    idx = 0; failures = 0;
    setPlaying(false);
    say(text(tracks[0]));
    meta();
  }

  // A broken file skips to the next track; after one full loop of failures it gives up.
  function onError() {
    failures++;
    if (failures >= tracks.length) {
      failures = 0;
      if (audio) audio.pause();
      setPlaying(false);
      say('Track unavailable');
      return;
    }
    move(1, true);
  }

  btnPrev.addEventListener('click', function () { move(-1, false); });
  btnPlay.addEventListener('click', toggle);
  btnNext.addEventListener('click', function () { move(1, false); });
  btnStop.addEventListener('click', stop);
  ['click', 'keydown', 'focusin'].forEach(function (n) { root.addEventListener(n, wake); });

  // M toggles play/pause unless the user is typing.
  doc.addEventListener('keydown', function (e) {
    if (e.key !== 'm' && e.key !== 'M') return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var t = e.target, tag = t && t.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (t && t.isContentEditable)) return;
    toggle();
    e.preventDefault();
  });

  // Media Session: lock-screen and keyboard media keys.
  try {
    var ms = win.navigator.mediaSession;
    if (ms && ms.setActionHandler) {
      var acts = {
        play: start, pause: pause, stop: stop,
        previoustrack: function () { move(-1, false); },
        nexttrack: function () { move(1, false); }
      };
      Object.keys(acts).forEach(function (k) {
        try { ms.setActionHandler(k, acts[k]); } catch (err) { /* unsupported action */ }
      });
    }
  } catch (err) { /* ignore */ }

  // The capsule takes the colours of the reel in view.
  var HEX = /^#[0-9a-fA-F]{6}$/;
  doc.addEventListener('ny:activate', function (e) {
    var r = e.detail && e.detail.id ? doc.getElementById(e.detail.id) : null;
    if (!r) { if ((win.scrollY || 0) < (win.innerHeight || 0) / 2) ['--bg', '--ink', '--accent'].forEach(function (k) { root.style.removeProperty(k); }); return; }
    ['bg', 'ink', 'accent'].forEach(function (k) {
      var v = r.getAttribute('data-' + k);
      if (v && HEX.test(v)) root.style.setProperty('--' + k, v);
    });
  });

  // Music credits dialog (required attribution).
  var cb = doc.querySelector('.credits-btn'), dlg = doc.getElementById('credits');
  if (cb && dlg) {
    cb.addEventListener('click', function () {
      if (typeof dlg.showModal === 'function') { try { dlg.showModal(); return; } catch (err) { /* fall through */ } }
      dlg.setAttribute('open', '');
    });
    dlg.addEventListener('click', function (e) {
      if (e.target && e.target.closest && e.target.closest('.close')) {
        if (typeof dlg.close === 'function') dlg.close(); else dlg.removeAttribute('open');
        cb.focus();
      }
    });
  }
})();
