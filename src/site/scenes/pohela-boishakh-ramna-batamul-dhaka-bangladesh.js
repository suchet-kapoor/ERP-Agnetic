(function () {
  var TAU = Math.PI * 2, P = 8;
  function H(n) { var s = Math.sin(n * 47.9 + 3.3) * 43758.5453; return s - Math.floor(s); }
  // one alpona petal: teardrop pointing outward along +x from origin
  function petal(c, l, wd) {
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(l * 0.5, -wd, l, 0); c.quadraticCurveTo(l * 0.5, wd, 0, 0); c.fill();
  }
  (window.NYScenes = window.NYScenes || {})['pohela-boishakh-ramna-batamul-dhaka-bangladesh'] = {
    stillT: 3.0,
    draw: function (c, w, h, t, inp) {
      var pal = inp.pal || {}, ink = pal.ink || '#2a0a0c', acc = pal.accent || '#d1121c', bg = pal.bg || '#f3ead7';
      var u = Math.min(w, h), taps = inp.taps | 0, i, j, s = Math.sin(t / P * TAU);
      var px = inp.x == null ? 0.5 : inp.x, py = inp.y == null ? 0.5 : inp.y, down = !!inp.down;
      var cx = w * 0.7, cy = h * 0.33, R = Math.min(u * 0.3, h * 0.28);
      // banyan canopy silhouette hanging from top (background)
      c.fillStyle = ink; c.globalAlpha = 0.12;
      for (i = 0; i < 9; i++) { var bx = w * (0.38 + i * 0.075); c.beginPath(); c.arc(bx, h * 0.02, u * (0.1 + 0.05 * H(i)), 0, Math.PI); c.fill(); c.fillRect(bx - 1, h * 0.04, 2, h * (0.08 + 0.1 * H(i + 4)) + s * 3); }
      c.globalAlpha = 1;
      // red sun disc with a pale halo ring
      c.fillStyle = acc; c.globalAlpha = 0.12; c.beginPath(); c.arc(cx, cy, R * (1.35 + 0.03 * s), 0, TAU); c.fill();
      c.globalAlpha = 1; c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.fill();
      // alpona base: rotating-free white ring and petals drawn in bg colour on the sun (idle, breathes)
      c.fillStyle = bg;
      for (i = 0; i < 12; i++) { c.save(); c.translate(cx, cy); c.rotate(i / 12 * TAU); c.translate(R * 0.3, 0); c.globalAlpha = 0.9; petal(c, R * (0.55 + 0.04 * s), R * 0.12); c.restore(); }
      c.globalAlpha = 1; c.beginPath(); c.arc(cx, cy, R * 0.18, 0, TAU); c.fill();
      c.fillStyle = acc; c.beginPath(); c.arc(cx, cy, R * 0.08, 0, TAU); c.fill();
      // mirrored pointer stroke: 8-fold symmetric, drawn from taps and pointer
      var ox = (px - 0.5) * w * 0.9, oy = (py - 0.5) * h * 0.9, mx = ox / w * 2, my = oy / h * 2;
      var vx = (px - 0.5) * R * 3.2, vy = (py - 0.5) * R * 3.2;
      c.lineCap = 'round'; c.strokeStyle = ink; c.fillStyle = ink;
      var folds = 8;
      for (i = 0; i < folds; i++) {
        c.save(); c.translate(cx, cy); c.rotate(i / folds * TAU); if (i & 1) c.scale(1, -1);
        c.lineWidth = down ? 4 : 2.5; c.globalAlpha = 0.9;
        c.beginPath(); c.moveTo(R * 1.35, 0); c.quadraticCurveTo(R * 1.35 + vx * 0.5, vy * 0.9, R * 1.35 + vx, vy); c.stroke();
        c.beginPath(); c.arc(R * 1.35 + vx, vy, down ? 6 : 3.5, 0, TAU); c.fill();
        // tap stamps: each tap adds a ring of petals at a deterministic spot, mirrored with the rest
        for (j = 0; j < Math.min(taps, 24); j++) {
          var a = H(j) * 1.2 - 0.6, d = R * (1.5 + 0.9 * H(j + 20));
          c.save(); c.translate(Math.cos(a) * d, Math.sin(a) * d); c.rotate(a + 0.4 * Math.sin(t / P * TAU + j));
          c.globalAlpha = 0.9; c.fillStyle = j % 2 ? acc : ink; petal(c, R * 0.3, R * 0.07);
          c.beginPath(); c.arc(R * 0.34, 0, 3, 0, TAU); c.fill(); c.restore();
        }
        c.restore();
      }
      c.globalAlpha = 1;
      // white sari stripes: layered wave bands, red border (midground to foreground)
      var base = h * 0.6;
      for (i = 0; i < 5; i++) {
        var y0 = base + i * h * 0.012, amp = h * (0.03 + 0.008 * i), ph = i * 0.9;
        c.beginPath(); c.moveTo(0, y0);
        for (j = 0; j <= 24; j++) { var x = w * j / 24; c.lineTo(x, y0 + Math.sin(j / 24 * TAU * 2 + ph + t / P * TAU) * amp); }
        c.lineTo(w, h * 0.65); c.lineTo(0, h * 0.65); c.closePath();
        c.fillStyle = i % 2 ? acc : '#fffaf0'; c.globalAlpha = i % 2 ? 0.9 : 1; c.fill();
      }
      c.globalAlpha = 1;
      // calm quiet foot: pale cloth with a dark thin hem
      c.fillStyle = '#fffaf0'; c.fillRect(0, h * 0.67, w, h * 0.33);
      c.fillStyle = ink; c.globalAlpha = 0.85; c.fillRect(0, h * 0.67, w, 3); c.globalAlpha = 1;
    }
  };
})();
