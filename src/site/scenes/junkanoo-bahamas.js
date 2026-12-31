(function () {
  var TAU = Math.PI * 2, P = 8, COL = ['#ffc93c', '#19c3b1', '#ff7a1a'];
  function H(n) { var s = Math.sin(n * 53.9 + 2.2) * 43758.5453; return s - Math.floor(s); }
  function feather(c, len, wd) {
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(wd, -len * 0.5, 0, -len); c.quadraticCurveTo(-wd, -len * 0.5, 0, 0); c.fill();
  }
  (window.NYScenes = window.NYScenes || {})['junkanoo-bahamas'] = {
    stillT: 3.0,
    draw: function (c, w, h, t, inp) {
      var pal = inp.pal || {}, ink = pal.ink || '#fff4cf', acc = pal.accent || '#ff2d95';
      var u = Math.min(w, h), taps = inp.taps | 0, i, L, beat = (t * 2) % 1;
      var pulse = Math.exp(-beat * 5) * (inp.down ? 1.6 : 1), sw = Math.sin(t / P * TAU);
      var cx = w * 0.7, cy = h * 0.58, R = Math.min(u * 0.62, h * 0.52), tilt = ((inp.x == null ? 0.5 : inp.x) - 0.5) * 0.5;
      // background cut-paper diagonal bands
      c.fillStyle = ink;
      for (i = 0; i < 4; i++) {
        c.globalAlpha = 0.04 + 0.01 * i; c.beginPath();
        var o = w * (0.1 + i * 0.28) + sw * 10;
        c.moveTo(o, 0); c.lineTo(o + w * 0.12, 0); c.lineTo(o - w * 0.25, h * 0.7); c.lineTo(o - w * 0.37, h * 0.7); c.fill();
      }
      // big ring behind the headdress
      c.globalAlpha = 0.9 + 0; c.fillStyle = acc; c.globalAlpha = 0.2;
      c.beginPath(); c.arc(cx, cy, R * (0.95 + 0.04 * pulse), 0, TAU); c.fill();
      // three feather layers, large to small, counter-swaying
      for (L = 0; L < 3; L++) {
        var n = 11 - L * 2, len = R * (1 - L * 0.28) * (1 + 0.06 * pulse), wd = len * 0.17;
        for (i = 0; i < n; i++) {
          var a = -Math.PI / 2 + (i / (n - 1) - 0.5) * Math.PI * (1.05 - L * 0.1) + tilt + sw * 0.05 * (L % 2 ? -1 : 1);
          c.save(); c.translate(cx, cy); c.rotate(a + Math.PI / 2);
          c.fillStyle = L === 0 ? acc : L === 1 ? (i % 2 ? COL[1] : COL[0]) : (i % 2 ? ink : COL[2]);
          c.globalAlpha = L === 0 ? 0.95 : 0.92; feather(c, len, wd);
          c.globalAlpha = 0.28; c.fillStyle = '#000'; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -len * 0.9); c.lineTo(wd * 0.25, -len * 0.5); c.fill();
          c.restore();
        }
      }
      // hub disc
      c.globalAlpha = 1; c.fillStyle = ink; c.beginPath(); c.arc(cx, cy, R * 0.12 * (1 + 0.15 * pulse), 0, TAU); c.fill();
      c.fillStyle = acc; c.beginPath(); c.arc(cx, cy, R * 0.06, 0, TAU); c.fill();
      // confetti drift, falls through loop
      for (i = 0; i < 70; i++) {
        var q = (H(i) + t / P * (1 + i % 2)) % 1, s = u * (0.008 + 0.012 * H(i + 8));
        c.save(); c.translate(H(i + 40) * w + 20 * Math.sin(q * TAU), q * h * 0.62); c.rotate(q * TAU * (1 + i % 3));
        c.fillStyle = i % 3 ? COL[i % 3] : ink; c.globalAlpha = 0.55; c.fillRect(-s, -s * 0.5, s * 2, s); c.restore();
      }
      // shard bursts, one per tap (last 12 kept), placed by index
      var first = Math.max(0, taps - 12);
      for (var k = first; k < taps; k++) {
        var bx = w * (0.1 + 0.85 * H(k * 3 + 1)), by = h * (0.08 + 0.45 * H(k * 3 + 2));
        for (i = 0; i < 10; i++) {
          var ang = i / 10 * TAU + H(k + i), d = u * (0.05 + 0.09 * H(k * 11 + i)) * (1 + 0.15 * Math.sin(t / P * TAU * 2 + i));
          c.save(); c.translate(bx + Math.cos(ang) * d, by + Math.sin(ang) * d); c.rotate(ang + t / P * TAU);
          c.fillStyle = COL[(k + i) % 3]; c.globalAlpha = 0.9;
          c.beginPath(); c.moveTo(0, -u * 0.016); c.lineTo(u * 0.01, u * 0.012); c.lineTo(-u * 0.01, u * 0.012); c.fill(); c.restore();
        }
      }
      c.globalAlpha = 1;
    }
  };
})();
