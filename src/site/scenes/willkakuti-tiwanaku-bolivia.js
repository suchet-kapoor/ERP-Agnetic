(function () {
  var TAU = Math.PI * 2, P = 8;
  function H(n) { var s = Math.sin(n * 91.7 + 17.3) * 43758.5453; return s - Math.floor(s); }
  function disc(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  function poly(c, p) { c.beginPath(); c.moveTo(p[0], p[1]); for (var i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); }
  (window.NYScenes = window.NYScenes || {})['willkakuti-tiwanaku-bolivia'] = {
    stillT: 3.0,
    draw: function (c, w, h, t, inp) {
      var pal = inp.pal || {}, ink = pal.ink || '#f6efe0', acc = pal.accent || '#ffcf5a', bg = pal.bg || '#150d24';
      var ph = (t % P) / P, i, W = Math.min(w * 0.6, h * 0.62), cx = w * 0.62, base = h * 0.62, G = h * 0.46;
      var top = base - G, L = cx - W / 2, R = cx + W / 2, jw = W * 0.27, lb = top + G * 0.38, ow = W - 2 * jw;
      var oy = (inp.y == null ? 0.5 : inp.y);
      // sun lift 0..1: slow idle breathing plus pointer y (up = higher)
      var lift = 0.42 + 0.14 * Math.sin(ph * TAU) + (0.5 - oy) * 0.9;
      lift = Math.max(0, Math.min(1, lift));
      var sr = ow * 0.36, sy = base + sr * 0.6 - lift * (base - lb + sr * 0.6 - sr * 0.1);
      var sx = cx;
      // dawn glow behind the gate
      c.fillStyle = acc;
      for (i = 4; i >= 1; i--) { c.globalAlpha = 0.04 + 0.02 * lift; disc(c, sx, sy, sr * (1.2 + i * 0.9)); }
      c.globalAlpha = 0.25 + 0.7 * lift; disc(c, sx, sy, sr);
      c.globalAlpha = 0.5 + 0.5 * lift; c.fillStyle = ink; disc(c, sx, sy, sr * 0.55);
      // rays through the opening
      c.fillStyle = acc; c.globalAlpha = 0.07 + 0.1 * lift;
      c.beginPath(); c.moveTo(sx - sr * 0.4, sy); c.lineTo(sx - ow * 1.3, base + 4); c.lineTo(sx + ow * 1.3, base + 4); c.lineTo(sx + sr * 0.4, sy); c.fill();
      // ground hides the sun below the horizon
      c.globalAlpha = 1; c.fillStyle = bg; c.fillRect(0, base, w, h - base);
      c.fillStyle = ink; c.globalAlpha = 0.18; c.fillRect(0, base, w, 1.5);
      // gate silhouette: two jambs and a stepped lintel
      var s = G * 0.07, out = [L, lb, L, top + s * 1.6, L + W * 0.12, top + s * 1.6, L + W * 0.12, top + s * 0.8, L + W * 0.24, top + s * 0.8, L + W * 0.24, top,
        R - W * 0.24, top, R - W * 0.24, top + s * 0.8, R - W * 0.12, top + s * 0.8, R - W * 0.12, top + s * 1.6, R, top + s * 1.6, R, lb];
      c.globalAlpha = 1; c.fillStyle = bg;
      c.fillRect(L, lb - 1, jw, base - lb + 1); c.fillRect(R - jw, lb - 1, jw, base - lb + 1);
      poly(c, out); c.fill();
      c.strokeStyle = ink; c.globalAlpha = 0.35; c.lineWidth = 1.5;
      c.beginPath(); c.moveTo(L + jw, base); c.lineTo(L + jw, lb); c.lineTo(R - jw, lb); c.lineTo(R - jw, base);
      c.moveTo(L, base); c.lineTo(out[0], out[1]); for (i = 2; i < out.length; i += 2) c.lineTo(out[i], out[i + 1]); c.lineTo(R, base); c.stroke();
      // light beam crawling over the outline of the lintel
      var pts = [L, lb].concat(out.slice(2, out.length - 2)).concat([R, lb]), len = [0], tot = 0;
      for (i = 2; i < pts.length; i += 2) { tot += Math.hypot(pts[i] - pts[i - 2], pts[i + 1] - pts[i - 1]); len.push(tot); }
      var head = ph * (tot * 1.3) - tot * 0.15, N = 18, bl = tot * 0.22 * (inp.down ? 1.6 : 1);
      c.strokeStyle = acc; c.lineWidth = inp.down ? 4.5 : 3; c.lineCap = 'round';
      for (i = 0; i < N; i++) {
        var d0 = head - bl * i / N, d1 = head - bl * (i + 1) / N;
        if (d0 < 0 || d1 > tot) continue;
        var a = sample(pts, len, Math.max(0, d1)), b = sample(pts, len, Math.min(tot, d0));
        c.globalAlpha = 0.95 * (1 - i / N); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke();
      }
      var hp = sample(pts, len, Math.max(0, Math.min(tot, head)));
      if (head > 0 && head < tot) { c.fillStyle = acc; for (i = 3; i >= 1; i--) { c.globalAlpha = 0.1; disc(c, hp[0], hp[1], 6 * i); } }
      // drifting dust motes high in the air
      c.fillStyle = ink;
      for (i = 0; i < 40; i++) {
        var q = (ph + H(i)) % 1;
        c.globalAlpha = 0.5 * Math.sin(q * Math.PI) * (0.3 + H(i + 5));
        disc(c, w * (0.3 + 0.7 * H(i + 9)) + Math.sin(q * TAU + i) * 12, h * 0.52 - q * h * 0.45, 0.8 + H(i + 3) * 1.4);
      }
      c.globalAlpha = 1;
    }
  };
  function sample(p, len, d) {
    var k = 1; while (k < len.length - 1 && len[k] < d) k++;
    var u = (d - len[k - 1]) / ((len[k] - len[k - 1]) || 1);
    return [p[2 * k - 2] + (p[2 * k] - p[2 * k - 2]) * u, p[2 * k - 1] + (p[2 * k + 1] - p[2 * k - 1]) * u];
  }
})();
