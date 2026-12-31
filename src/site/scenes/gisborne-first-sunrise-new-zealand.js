(function () {
  var TAU = Math.PI * 2, P = 9;
  function disc(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  (window.NYScenes = window.NYScenes || {})['gisborne-first-sunrise-new-zealand'] = {
    stillT: 3.0,
    draw: function (c, w, h, t, inp) {
      var pal = inp.pal || {}, ink = pal.ink || '#fbeee6', acc = pal.accent || '#ff9966', bg = pal.bg || '#2a0f1a';
      var ph = (t % P) / P, i, hy = h * 0.5, u = Math.min(w, h), iy = inp.y == null ? 0.5 : inp.y;
      var lift = 0.5 + 0.22 * Math.sin(ph * TAU - 1.2) + (0.5 - iy) * 0.9;
      lift = Math.max(0, Math.min(1, lift));
      var r = u * 0.13, sx = w * 0.72, sy = hy + r * 0.9 - lift * (r * 0.9 + h * 0.3);
      var hue = Math.round(325 + 50 * (1 - iy)); // sea colour follows pointer y
      var pink = 'hsl(' + hue + ',85%,62%)', sea = 'hsl(' + (hue + 25) + ',70%,55%)';
      // halo
      c.fillStyle = acc;
      for (i = 4; i >= 1; i--) { c.globalAlpha = 0.05; c.save(); c.beginPath(); c.rect(0, 0, w, hy); c.clip(); disc(c, sx, sy, r * (1 + i * 0.7)); c.restore(); }
      // sky bands and their mirror in the sea
      for (i = 0; i < 9; i++) {
        var d = (0.02 + i * i * 0.0042 + i * 0.012) * h * (1 + 0.04 * Math.sin(ph * TAU + i)), th = h * (0.006 + 0.003 * i % 5 * 0.4 + 0.004);
        var a = 0.5 - i * 0.045, drift = Math.sin(ph * TAU + i * 0.7) * w * 0.01;
        c.fillStyle = pink; c.globalAlpha = a; c.fillRect(drift, hy - d - th, w, th);
        if (hy + d + th < h * 0.65) { c.fillStyle = sea; c.globalAlpha = a * (1 - d / (h * 0.15)) * 0.9; c.fillRect(-drift, hy + d, w, th); }
      }
      // sun, clipped at the horizon
      c.save(); c.beginPath(); c.rect(0, 0, w, hy); c.clip();
      c.fillStyle = acc; c.globalAlpha = 1; disc(c, sx, sy, r);
      c.fillStyle = ink; c.globalAlpha = 0.4; disc(c, sx, sy, r * 0.6); c.restore();
      // reflection: broken strokes under the sun
      c.fillStyle = acc;
      for (i = 0; i < 10; i++) {
        var yy = hy + 6 + i * h * 0.014; if (yy > h * 0.65) break;
        var vis = Math.max(0, 1 - Math.max(0, hy - sy - r) / (r * 4)) * (sy - r < hy ? 1 : 0.2);
        c.globalAlpha = (0.7 - i * 0.06) * vis;
        var ww = r * (1.6 - i * 0.1) * (0.6 + 0.4 * Math.sin(ph * TAU * 2 + i * 1.3));
        c.fillRect(sx - ww / 2, yy, ww, 2.2);
      }
      c.globalAlpha = 1; c.fillStyle = ink; c.fillRect(0, hy, w, 1);
      // cliff silhouette on a diagonal
      var cp = [0, h * 0.1, w * 0.16, h * 0.17, w * 0.3, h * 0.3, w * 0.42, h * 0.42, w * 0.5, h * 0.47, w * 0.54, hy, w * 0.5, h * 0.62, 0, h * 0.7];
      c.fillStyle = bg; c.globalAlpha = 1; c.beginPath(); c.moveTo(cp[0], cp[1]);
      for (i = 2; i < cp.length; i += 2) c.lineTo(cp[i], cp[i + 1]);
      c.fill();
      c.strokeStyle = ink; c.globalAlpha = 0.35; c.lineWidth = 1.5; c.beginPath(); c.moveTo(cp[0], cp[1]);
      for (i = 2; i < 12; i += 2) c.lineTo(cp[i], cp[i + 1]);
      c.stroke();
      // gulls riding the light
      c.strokeStyle = ink; c.lineWidth = 1.5;
      for (i = 0; i < 5; i++) {
        var q = (ph + i * 0.2) % 1, gx = w * (0.55 + 0.4 * q), gy = h * (0.2 + 0.05 * i) + Math.sin(q * TAU * 2 + i) * 6, f = Math.sin(q * TAU * 6 + i) * 3;
        c.globalAlpha = 0.6 * Math.sin(q * Math.PI);
        c.beginPath(); c.moveTo(gx - 7, gy - f); c.lineTo(gx, gy); c.lineTo(gx + 7, gy - f); c.stroke();
      }
      c.globalAlpha = 1;
    }
  };
})();
