(function () {
  var TAU = Math.PI * 2, P = 8;
  function H(i, k) { var x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); }
  function rgb(h) { return [parseInt(h.substr(1, 2), 16), parseInt(h.substr(3, 2), 16), parseInt(h.substr(5, 2), 16)]; }
  function mix(a, b, f) { a = rgb(a); b = rgb(b); return 'rgb(' + [0, 1, 2].map(function (i) { return Math.round(a[i] + (b[i] - a[i]) * f); }).join(',') + ')'; }
  function daisy(c, x, y, r, rot, n, col, mid, a) {
    c.globalAlpha = a; c.fillStyle = col;
    for (var j = 0; j < n; j++) {
      var an = rot + TAU * j / n;
      c.beginPath(); c.ellipse(x + Math.cos(an) * r * 0.62, y + Math.sin(an) * r * 0.62, r * 0.4, r * 0.17, an, 0, TAU); c.fill();
    }
    c.fillStyle = mid; c.beginPath(); c.arc(x, y, r * 0.24, 0, TAU); c.fill();
  }
  function sm(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }
  (window.NYScenes = window.NYScenes || {})['enkutatash-entoto-raguel-ethiopia'] = {
    stillT: 3.0,
    draw: function (c, w, h, t, input) {
      input = input || {};
      var pal = input.pal || {}, bg = pal.bg || '#0d2a14', ac = pal.accent || '#ffd21f', ink = pal.ink || '#f6f1dc';
      var px = input.x == null ? 0.5 : input.x, py = input.y == null ? 0.5 : input.y;
      var taps = Math.min(input.taps || 0, 40), u = Math.min(w, h), s = u / 700, ph = (t % P) / P, i, j;
      var sx = w * 0.72, sy = h * 0.3, SR = 0.1 * u;
      // sun and wide soft rays
      c.fillStyle = ac; c.globalAlpha = 0.08;
      for (i = 0; i < 12; i++) {
        var ra = TAU * (i / 12 + ph / 12);
        c.beginPath(); c.moveTo(sx, sy); c.arc(sx, sy, 0.9 * u, ra, ra + TAU / 40); c.closePath(); c.fill();
      }
      c.globalAlpha = 0.18; c.beginPath(); c.arc(sx, sy, SR * 1.5, 0, TAU); c.fill();
      c.globalAlpha = 1; c.beginPath(); c.arc(sx, sy, SR, 0, TAU); c.fill();
      // hills: three layers, lighter and cooler toward the back
      var L = [[0.52, 0.34, '#2f7a3a', 0.5], [0.58, 0.5, '#1f6030', 0.7], [0.66, 0.7, '#14451f', 1]];
      for (i = 0; i < 3; i++) {
        c.fillStyle = mix(bg, L[i][2], L[i][3]); c.globalAlpha = 1; c.beginPath(); c.moveTo(0, h);
        for (j = 0; j <= 24; j++) { var x = w * j / 24; c.lineTo(x, h * L[i][0] + Math.sin(j * 0.45 + i * 2.1) * h * 0.035 + Math.sin(j * 0.17 + i) * h * 0.03); }
        c.lineTo(w, h); c.fill();
      }
      // rings of daisies around the sun, blooming outward in a wave
      var rings = [[8, 0.19, 0.04], [14, 0.31, 0.034], [20, 0.43, 0.027]];
      for (i = 0; i < 3; i++) {
        var n = rings[i][0];
        for (j = 0; j < n; j++) {
          var an = TAU * (j / n) + (i % 2 ? 0.2 : 0) + TAU * ph * (i % 2 ? -1 : 1) / n;
          var x2 = sx + Math.cos(an) * rings[i][1] * u, y2 = sy + Math.sin(an) * rings[i][1] * u * 0.8;
          var b = sm(0.5 + 0.9 * Math.sin(TAU * (ph - i * 0.12 - H(j, i) * 0.08)));
          if (b < 0.02) continue;
          daisy(c, x2, y2, rings[i][2] * u * b * 1.5, an + ph * TAU, 8, ink, ac, 0.55 + 0.4 * b);
        }
      }
      // meadow daisies in rows on the hills (kept above the bottom third)
      for (i = 0; i < 26; i++) {
        var fx = H(i, 1) * w, fy = h * (0.5 + 0.17 * H(i, 2)), sc = 0.4 + (fy / h - 0.5) * 3;
        var sw = Math.sin(TAU * ph * 2 + i) * 0.015;
        c.strokeStyle = mix(bg, '#2f7a3a', 0.8); c.lineWidth = 1.5 * s; c.globalAlpha = 0.8;
        c.beginPath(); c.moveTo(fx, fy + 0.04 * u * sc); c.lineTo(fx + sw * u, fy); c.stroke();
        daisy(c, fx + sw * u, fy, 0.018 * u * sc * (0.8 + 0.2 * Math.sin(TAU * ph + i)), sw * 8, 8, ink, ac, 0.9);
      }
      // planted daisies: tap j sits at a seeded spot, the newest at the pointer
      for (j = 0; j < taps; j++) {
        var last = j == taps - 1, qx = last ? px * w : (0.3 + 0.7 * H(j, 31)) * w, qy = last ? Math.min(py, 0.66) * h : h * (0.15 + 0.5 * H(j, 32));
        var pop = last ? 1 + 0.25 * Math.sin(TAU * 4 * ph) : 1;
        daisy(c, qx, qy, 0.035 * u * (0.8 + 0.4 * H(j, 33)) * pop, H(j, 34) * 3 + ph * TAU * 0.5, 10, ac, ink, 1);
      }
      c.globalAlpha = 1; c.lineWidth = 1;
    }
  };
})();
