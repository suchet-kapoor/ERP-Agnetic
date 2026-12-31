(function () {
  var TAU = Math.PI * 2, P = 8;
  function H(i, k) { var x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); }
  function dot(c, x, y, r, col, a) { c.globalAlpha = a; c.fillStyle = col; c.beginPath(); c.arc(x, y, Math.max(0.1, r), 0, TAU); c.fill(); }
  (window.NYScenes = window.NYScenes || {})['songkran-luang-prabang-laos'] = {
    stillT: 3.0,
    draw: function (c, w, h, t, input) {
      input = input || {};
      var pal = input.pal || {}, bg = pal.bg || '#06303a', ac = pal.accent || '#7fe3d6', ink = pal.ink || '#eefaf7';
      var px = input.x == null ? 0.5 : input.x, down = input.down ? 1 : 0, taps = input.taps || 0, q = input.quality || 1;
      var u = Math.min(w, h), s = u / 700, ph = (t % P) / P, i, k;
      // far bank: layered hills and a stupa spire
      c.fillStyle = '#000'; c.globalAlpha = 0.28; c.beginPath(); c.moveTo(0, h * 0.34);
      for (i = 0; i <= 20; i++) c.lineTo(w * i / 20, h * (0.3 + 0.05 * Math.sin(i * 0.7) + 0.03 * Math.sin(i * 1.9)));
      c.lineTo(w, h * 0.38); c.lineTo(0, h * 0.38); c.fill();
      c.globalAlpha = 0.4; c.beginPath(); c.moveTo(w * 0.86, h * 0.34); c.lineTo(w * 0.875, h * 0.2); c.lineTo(w * 0.89, h * 0.34); c.fill();
      // water lines sliding sideways, one lane each
      c.fillStyle = ink;
      for (i = 0; i < 18; i++) {
        var y = h * (0.4 + 0.017 * i * (1 + i * 0.03)), ln = (0.04 + 0.1 * H(i, 1)) * w, x = ((H(i, 2) + ph * (i % 2 ? 1 : -1)) % 1 + 1) % 1;
        c.globalAlpha = 0.05 + 0.04 * H(i, 3); c.fillRect(x * (w + ln) - ln, y, ln, (1 + i * 0.1) * s);
      }
      // bowl, tipped by pointer x
      var tilt = 0.55 + (px - 0.5) * 1.1 + down * 0.15;
      var bx = w * 0.78, by = h * 0.17, br = 0.07 * u;
      var lx = bx - Math.cos(tilt) * br, ly = by + Math.sin(tilt) * br;
      var v0 = 0.5 * u, vx = -v0 * Math.cos(tilt * 0.6), vy = -v0 * 0.15 * Math.sin(tilt) , g = 0.9 * u * 1.4;
      var T = Math.max(0.2, (-vy + Math.sqrt(vy * vy + 2 * g * (h * 0.52 - ly))) / g);
      var tx = lx + vx * T, ty = h * 0.52;
      // ripples at landing point
      c.strokeStyle = ac;
      for (i = 0; i < 4; i++) {
        var k0 = (ph * 2 + i / 4) % 1;
        c.lineWidth = (2.5 - 1.5 * k0) * s; c.globalAlpha = 0.8 * (1 - k0);
        c.beginPath(); c.ellipse(tx, ty, (0.03 + (0.16 + 0.06 * down) * k0) * u, (0.008 + 0.04 * k0) * u, 0, 0, TAU); c.stroke();
      }
      var nr = Math.min(10, 4 + taps);
      for (i = 0; i < nr; i++) {
        var k1 = (ph + H(i, 5)) % 1, rx = tx + (H(i, 6) - 0.5) * 0.4 * u, ry = h * (0.45 + 0.17 * H(i, 7));
        c.lineWidth = 1.5 * s; c.globalAlpha = 0.55 * (1 - k1); c.beginPath(); c.ellipse(rx, ry, (0.01 + 0.07 * k1) * u, (0.003 + 0.02 * k1) * u, 0, 0, TAU); c.stroke();
      }
      // water stream and droplets along the parabola
      c.globalCompositeOperation = 'source-over';
      var N = Math.round((60 + 50 * down) * q);
      for (i = 0; i < N; i++) {
        var f = ((ph * 4 + i / N) % 1) * T, jit = H(i, 8) - 0.5, spread = i % 3 ? 0 : 1;
        var x2 = lx + vx * f + spread * jit * 0.02 * u * f, y2 = ly + vy * f + 0.5 * g * f * f + spread * jit * 0.01 * u;
        dot(c, x2, y2, (2.5 + 1.5 * (1 - f / T)) * s * (spread ? 0.6 : 1), i % 5 ? ac : ink, 0.85);
      }
      // splash drops leaping from the landing point
      for (i = 0; i < 18 + down * 12; i++) {
        var kk = (ph * 2 + H(i, 9)) % 1, aa = -Math.PI / 2 + (H(i, 10) - 0.5) * 2;
        dot(c, tx + Math.cos(aa) * 0.1 * u * kk, ty + Math.sin(aa) * 0.1 * u * kk + 0.12 * u * kk * kk, (1 + 1.5 * H(i, 11)) * s, ink, 0.8 * (1 - kk));
      }
      // bowl: half disc, rim line, rotated around its centre
      c.save(); c.translate(bx, by); c.rotate(-tilt);
      c.fillStyle = ink; c.globalAlpha = 0.92; c.beginPath(); c.arc(0, 0, br, 0, Math.PI); c.fill();
      c.fillStyle = ac; c.globalAlpha = 0.9; c.fillRect(-br, -2 * s, br * 2, 4 * s);
      c.restore();
      c.globalAlpha = 1; c.lineWidth = 1;
    }
  };
})();
