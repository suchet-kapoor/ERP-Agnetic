(function () {
  var TAU = Math.PI * 2, P = 8;
  function H(i, k) { var x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); }
  function circ(c, x, y, r, col, a) { c.globalAlpha = a; c.fillStyle = col; c.beginPath(); c.arc(x, y, Math.max(0.1, r), 0, TAU); c.fill(); }
  (window.NYScenes = window.NYScenes || {})['stonehaven-fireballs-scotland'] = {
    stillT: 3.0,
    draw: function (c, w, h, t, input) {
      input = input || {};
      var pal = input.pal || {}, bg = pal.bg || '#06080d', ac = pal.accent || '#ff7a1a', ink = pal.ink || '#f3ece0';
      var px = input.x == null ? 0.5 : input.x, py = input.y == null ? 0.5 : input.y;
      var sp = Math.min(3, Math.hypot(input.dx || 0, input.dy || 0));
      var down = input.down ? 1 : 0, taps = input.taps || 0, q = input.quality || 1;
      var u = Math.min(w, h), s = u / 700;
      // stars
      for (var i = 0; i < 46; i++) {
        var tw = 0.5 + 0.5 * Math.sin(TAU * (t / P) * (1 + (i % 3)) + i * 5);
        circ(c, H(i, 1) * w, H(i, 2) * h * 0.55, (0.6 + H(i, 3)) * s * 1.2, ink, 0.12 + 0.3 * tw * H(i, 4));
      }
      // pivot (the swinger) in upper right, nudged by pointer
      var cx = w * 0.7 + (px - 0.5) * w * 0.06, cy = h * 0.4 + (py - 0.5) * h * 0.05;
      var R = (0.19 + 0.04 * Math.min(1, sp / 2) + 0.02 * down) * u;
      var rev = 2, ang0 = TAU * rev * t / P + taps * 0.9;
      // far shore: harbour wall and roofs, dark and low
      c.globalAlpha = 1; c.fillStyle = ink; c.globalAlpha = 0.07;
      c.fillRect(0, h * 0.7, w, h * 0.04);
      c.globalAlpha = 0.1;
      for (i = 0; i < 9; i++) { var bx = w * (0.02 + i * 0.115 + 0.02 * H(i, 7)), bw = w * 0.07, bh = h * (0.03 + 0.03 * H(i, 8)); c.beginPath(); c.moveTo(bx, h * 0.7); c.lineTo(bx, h * 0.7 - bh); c.lineTo(bx + bw / 2, h * 0.7 - bh - bw * 0.3); c.lineTo(bx + bw, h * 0.7 - bh); c.lineTo(bx + bw, h * 0.7); c.fill(); }
      // water glints under the fireball
      var bxp = cx + Math.cos(ang0) * R, byp = Math.min(cy + Math.sin(ang0) * R, h * 0.66);
      c.globalCompositeOperation = 'lighter';
      for (i = 0; i < 7; i++) { var wy = h * (0.72 + i * 0.012); c.globalAlpha = 0.07 * (1 - i / 8) * (0.6 + 0.4 * Math.sin(TAU * t / P * 2 + i)); c.fillStyle = ac; c.fillRect(bxp - u * (0.12 - i * 0.012) , wy, u * (0.24 - i * 0.024), 2 * s); }
      c.globalCompositeOperation = 'source-over';
      // swinger silhouette
      c.globalAlpha = 0.95; c.fillStyle = '#000';
      circ(c, cx, cy - 0.1 * u, 0.026 * u, '#000', 0.95);
      c.fillStyle = '#000'; c.globalAlpha = 0.95;
      c.beginPath(); c.moveTo(cx - 0.03 * u, h * 0.7); c.lineTo(cx - 0.022 * u, cy - 0.07 * u); c.lineTo(cx + 0.022 * u, cy - 0.07 * u); c.lineTo(cx + 0.03 * u, h * 0.7); c.fill();
      c.strokeStyle = '#000'; c.lineWidth = 0.02 * u; c.lineCap = 'round';
      c.beginPath(); c.moveTo(cx, cy - 0.05 * u); c.lineTo(cx, cy); c.stroke();
      // chain
      c.strokeStyle = ink; c.lineWidth = 1.5 * s; c.globalAlpha = 0.35; c.setLineDash([4 * s, 5 * s]);
      c.beginPath(); c.moveTo(cx, cy); c.lineTo(bxp - 0, cy + Math.sin(ang0) * R); c.stroke(); c.setLineDash([]);
      bxp = cx + Math.cos(ang0) * R; byp = cy + Math.sin(ang0) * R;
      // orbit ghost trail (arc segments of earlier positions)
      c.globalCompositeOperation = 'lighter';
      for (i = 1; i < 26; i++) {
        var a2 = ang0 - i * 0.07, f = 1 - i / 26;
        circ(c, cx + Math.cos(a2) * R, cy + Math.sin(a2) * R, (13 * f + 2) * s, ac, 0.28 * f);
      }
      // sparks: each born on the orbit, thrown along the tangent
      var N = Math.round((130 + 80 * Math.min(1, sp / 1.5) + 50 * down) * q), L = 1.8;
      for (i = 0; i < N; i++) {
        var tb = H(i, 11) * P, age = (((t - tb) % P) + P) % P;
        if (age > L * (0.6 + H(i, 12))) continue;
        var ab = TAU * rev * tb / P + taps * 0.9, k = age / L, sd = 0.55 + H(i, 13) * 0.9, sa = ab + Math.PI / 2 + (H(i, 14) - 0.5) * 1.1;
        var vx = Math.cos(sa) * R * 1.5 * sd, vy = Math.sin(sa) * R * 1.5 * sd;
        var x = cx + Math.cos(ab) * R + vx * age * 0.5, y = cy + Math.sin(ab) * R + vy * age * 0.5 + 180 * s * age * age;
        circ(c, x, y, (1 + 2 * H(i, 15)) * s * (1 - k * 0.6), H(i, 16) > 0.7 ? ink : ac, 0.9 * (1 - k));
      }
      // fireball: halo, body, white core
      var pul = 1 + 0.06 * Math.sin(TAU * 8 * t / P);
      circ(c, bxp, byp, 62 * s * pul, ac, 0.07); circ(c, bxp, byp, 40 * s * pul, ac, 0.16);
      circ(c, bxp, byp, 24 * s * pul, ac, 0.55); circ(c, bxp, byp, 11 * s, ink, 0.9);
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.lineWidth = 1;
    }
  };
})();
