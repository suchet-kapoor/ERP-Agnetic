(function () {
  var TAU = Math.PI * 2, P = 8;
  (window.NYScenes = window.NYScenes || {})['kiritimati-first-new-year-kiribati'] = {
    stillT: 3.0,
    draw: function (c, w, h, t, inp) {
      var pal = inp.pal || {}, ink = pal.ink || '#eaf4f8', acc = pal.accent || '#ffe27a';
      var ph = (t % P) / P, i, hy = h * 0.4, sx = w * 0.7, rows = 46, step = h * 0.0058 + 2.2;
      var ix = inp.x == null ? 0.5 : inp.x;
      // date line: slow idle sway plus pointer x
      var dl = w * Math.max(0.03, Math.min(0.97, 0.5 + (ix - 0.5) * 1.0 + 0.07 * Math.sin(ph * TAU)));
      var flip = dl > sx; // sun now lies on the far (earlier) side of the line
      var A = flip ? ink : acc, B = flip ? acc : ink;
      function row(y, th, a, x0, x1, left) {
        var ex = Math.max(0, Math.min(w, dl));
        c.fillStyle = left ? A : B;
        if (left) { var l0 = x0, l1 = Math.min(x1, ex); if (l1 > l0) { c.globalAlpha = a; c.fillRect(l0, y, l1 - l0, th); } }
        else { var r0 = Math.max(x0, ex); if (x1 > r0) { c.globalAlpha = a; c.fillRect(r0, y, x1 - r0, th); } }
      }
      function both(y, th, a, x0, x1) { row(y, th, a, x0, x1, true); row(y, th, a, x0, x1, false); }
      // faint sky scan-lines
      for (i = 0; i < 16; i++) both(hy - 10 - i * step * 1.9, 1, 0.1 * (1 - i / 16), 0, w);
      // thin sun line on the horizon
      var pulse = 1 + 0.06 * Math.sin(ph * TAU * 2);
      both(hy - 3, 3, 0.95, sx - w * 0.16 * pulse, sx + w * 0.16 * pulse);
      both(hy - 7, 2, 0.5, sx - w * 0.09 * pulse, sx + w * 0.09 * pulse);
      // sea scan-lines: shimmer of the reflection, fading before the calm bottom
      var maxY = h * 0.65;
      for (i = 0; i < rows; i++) {
        var y = hy + 4 + i * step; if (y > maxY) break;
        var f = 1 - (y - hy) / (maxY - hy), wob = Math.sin(ph * TAU * 2 + i * 0.9) * (4 + i * 0.8);
        var rw = w * (0.14 * f + 0.02) * (0.7 + 0.3 * Math.sin(ph * TAU + i * 1.7));
        both(y, 1.4, 0.16 * f, 0, w);
        both(y, 1.8, 0.85 * f, sx - rw + wob, sx + rw + wob);
      }
      // date line
      c.fillStyle = flip ? acc : ink; c.globalAlpha = 0.9; c.fillRect(dl - 1, h * 0.06, 2, maxY - h * 0.06);
      c.globalAlpha = 0.5;
      for (i = 0; i < 12; i++) c.fillRect(dl - (i % 3 ? 4 : 9), h * 0.06 + i * (maxY - h * 0.06) / 11, (i % 3 ? 8 : 18), 1);
      // down: bright pulse travels along the line
      if (inp.down) { c.globalAlpha = 0.6; c.fillRect(dl - 3, hy - 40 + 80 * Math.sin(ph * TAU), 6, 30); }
      c.globalAlpha = 1;
    }
  };
})();
