(function () {
  var TAU = Math.PI * 2, P = 8;
  function H(n) { var s = Math.sin(n * 77.3 + 0.7) * 43758.5453; return s - Math.floor(s); }
  function poly(c, pts, ox, oy, s, fill) {
    c.beginPath();
    for (var i = 0; i < pts.length; i += 2) c[i ? 'lineTo' : 'moveTo'](ox + pts[i] * s, oy + pts[i + 1] * s);
    c.closePath(); c.fillStyle = fill; c.fill();
  }
  function halo(c, x, y, r, col, a) {
    c.fillStyle = col;
    for (var i = 5; i > 0; i--) { c.globalAlpha = a * (6 - i) / 15; c.beginPath(); c.arc(x, y, r * i / 5, 0, TAU); c.fill(); }
    c.globalAlpha = 1;
  }
  (window.NYScenes = window.NYScenes || {})['ogoh-ogoh-kesiman-denpasar-bali'] = {
    stillT: 1.0,
    draw: function (c, w, h, t, inp) {
      var pal = inp.pal || {}, ink = pal.ink || '#f4ead2', acc = pal.accent || '#f2a900';
      var u = Math.min(w, h), i, v = (inp.dx || 0) + (inp.dy || 0) + (inp.down ? 1.2 : 0);
      var act = Math.min(1, v * 0.8), ph = t % P;
      // idle loop: a brief tremble at the start, then silence; poke overrides
      var amb = ph < 2 ? 0.35 * Math.sin(Math.PI * ph / 2) : 0, e = Math.max(act, amb);
      var calm = 1 - e;
      var tx = Math.sin(t * 31) * e * u * 0.008, rot = Math.sin(t * 23) * e * 0.035 + ((inp.x == null ? 0.5 : inp.x) - 0.5) * act * 0.15;
      var cx = w * 0.7, gy = h * 0.64, S = Math.min(h * 0.58, w * 0.5);
      // sky: faint stars (fewer in silence)
      c.fillStyle = ink;
      for (i = 0; i < 40; i++) { c.globalAlpha = 0.1 + 0.25 * H(i + 5) * (0.5 + 0.5 * Math.sin(t / P * TAU + i)); c.fillRect(H(i) * w, H(i + 50) * h * 0.55, 1.5, 1.5); }
      c.globalAlpha = 1;
      // torch halos left and right of the monster
      var fl = 1 + 0.12 * Math.sin(t * 9) * e + 0.04 * Math.sin(t / P * TAU * 2);
      var hl = 0.35 + 0.55 * e, tl = [cx - S * 0.62, gy - S * 0.62, cx + S * 0.62, gy - S * 0.7];
      halo(c, cx, gy - S * 0.55, S * 0.95 * fl, acc, 0.18 + 0.2 * e);
      halo(c, tl[0], tl[1], S * 0.45 * fl, acc, hl);
      halo(c, tl[2], tl[3], S * 0.45 * fl, acc, hl);
      // distant parade bearers, tiny, low-contrast (scale contrast)
      c.fillStyle = '#000'; c.globalAlpha = 0.55;
      for (i = 0; i < 7; i++) { var bx = w * (0.04 + i * 0.1) + Math.sin(t / P * TAU) * 0; poly(c, [0, 0, 0.02, -0.07, 0.04, 0], bx, gy, u, '#000'); c.beginPath(); c.arc(bx + u * 0.02, gy - u * 0.085, u * 0.012, 0, TAU); c.fill(); }
      c.globalAlpha = 1;
      // monster silhouette, jittered by activity
      c.save(); c.translate(cx + tx, gy); c.rotate(rot);
      var k = '#000';
      poly(c, [-0.3, 0, -0.38, -0.5, -0.55, -0.62, -0.6, -0.9, -0.45, -0.75, -0.25, -0.85, -0.3, -1.05, -0.12, -1.0, -0.1, -1.15, 0, -1.0, 0.1, -1.15, 0.12, -1.0, 0.3, -1.05, 0.25, -0.85, 0.45, -0.75, 0.6, -0.9, 0.55, -0.62, 0.38, -0.5, 0.3, 0], 0, 0, S, k);
      // horns and raised claws
      poly(c, [-0.2, -1.0, -0.3, -1.3, -0.08, -1.05], 0, 0, S, k);
      poly(c, [0.2, -1.0, 0.3, -1.3, 0.08, -1.05], 0, 0, S, k);
      poly(c, [-0.6, -0.9, -0.85, -1.1, -0.78, -0.7], 0, 0, S, k);
      poly(c, [0.6, -0.9, 0.85, -1.1, 0.78, -0.7], 0, 0, S, k);
      // fangs lit by rim
      poly(c, [-0.1, -0.78, -0.06, -0.68, -0.02, -0.78], 0, 0, S, ink);
      poly(c, [0.1, -0.78, 0.06, -0.68, 0.02, -0.78], 0, 0, S, ink);
      // eyes glow only when stirred
      c.fillStyle = acc; c.globalAlpha = Math.min(1, e * 1.4);
      c.beginPath(); c.arc(-0.07 * S, -0.9 * S, S * 0.018, 0, TAU); c.arc(0.07 * S, -0.9 * S, S * 0.018, 0, TAU); c.fill();
      c.globalAlpha = 1; c.restore();
      // torch poles
      c.strokeStyle = '#000'; c.lineWidth = 3;
      c.beginPath(); c.moveTo(tl[0], tl[1]); c.lineTo(cx - S * 0.35, gy - S * 0.45); c.moveTo(tl[2], tl[3]); c.lineTo(cx + S * 0.35, gy - S * 0.45); c.stroke();
      c.fillStyle = acc; c.beginPath(); c.arc(tl[0], tl[1], S * 0.03 * fl, 0, TAU); c.arc(tl[2], tl[3], S * 0.03 * fl, 0, TAU); c.fill();
      // embers only while stirred
      c.fillStyle = acc;
      for (i = 0; i < 50; i++) {
        var q = (t * 0.25 + H(i)) % 1, ex = tl[(i & 1) * 2] + Math.sin(q * 6 + i) * S * 0.08, ey = tl[(i & 1) * 2 + 1] - q * S * 0.6;
        c.globalAlpha = (1 - q) * Math.min(1, e * 1.5); c.fillRect(ex, ey, 2, 2);
      }
      c.globalAlpha = 1;
      // quiet ground
      c.fillStyle = '#000'; c.globalAlpha = 0.6; c.fillRect(0, gy, w, h - gy); c.globalAlpha = 1;
      // silence veil
      c.fillStyle = pal.bg || '#0b0614'; c.globalAlpha = 0.25 * calm; c.fillRect(0, 0, w, h); c.globalAlpha = 1;
    }
  };
})();
