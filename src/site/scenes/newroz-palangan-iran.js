(function () {
  var TAU = Math.PI * 2, P = 10, GREEN = '#2bb35a', NF = 9;
  function H(n) { var s = Math.sin(n * 91.7 + 17.3) * 43758.5453; return s - Math.floor(s); }
  function disc(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  function ridge(w, h, x, L) {
    var v = x / w;
    return h * (L.y + L.a * Math.sin(v * L.f + L.p) + L.a * 0.5 * Math.sin(v * L.f * 2.3 + L.p * 2));
  }
  var BACK = { y: 0.4, a: 0.07, f: 5, p: 1 }, MID = { y: 0.57, a: 0.05, f: 6.5, p: 3 };
  function flame(c, x, y, s, wob) {
    c.beginPath(); c.moveTo(x - s * 0.5, y);
    c.quadraticCurveTo(x - s * 0.55 + wob, y - s * 0.9, x + wob * 1.5, y - s * 1.8);
    c.quadraticCurveTo(x + s * 0.55 + wob, y - s * 0.9, x + s * 0.5, y); c.fill();
  }
  function fire(c, x, y, s, ph, i, acc, ink) {
    var wob = s * 0.12 * Math.sin(ph * TAU * 3 + i * 2);
    c.fillStyle = acc; c.globalAlpha = 0.07;
    for (var g = 1; g < 4; g++) disc(c, x, y - s * 0.7, s * g * 0.9);
    c.globalAlpha = 1; flame(c, x, y, s, wob);
    c.fillStyle = ink; c.globalAlpha = 0.9; flame(c, x, y, s * 0.45, wob * 0.6);
    c.globalAlpha = 1;
  }
  (window.NYScenes = window.NYScenes || {})['newroz-palangan-iran'] = {
    stillT: 3.0,
    draw: function (c, w, h, t, inp) {
      var pal = inp.pal || {}, ink = pal.ink || '#f7e9e4', acc = pal.accent || '#ff3d2e', bg = pal.bg || '#14070a';
      var u = Math.min(w, h), ph = (t % P) / P, i, k;
      var used = !!(inp.down || inp.taps > 0 || (inp.dx || 0) + (inp.dy || 0) > 0.02);
      // spring sun
      c.fillStyle = acc;
      for (i = 3; i >= 0; i--) { c.globalAlpha = 0.05 + 0.04 * (3 - i); disc(c, w * 0.76, h * 0.27, u * (0.17 + i * 0.05)); }
      c.globalAlpha = 0.9; disc(c, w * 0.76, h * 0.27, u * 0.13);
      // stars
      c.fillStyle = ink;
      for (i = 0; i < 40; i++) { c.globalAlpha = 0.2 + 0.4 * (0.5 + 0.5 * Math.sin(ph * TAU * (1 + i % 3) + i)); disc(c, H(i) * w, H(i + 70) * h * 0.4, 0.8 + H(i + 9)); }
      // back ridge
      c.globalAlpha = 0.16; c.fillStyle = ink; c.beginPath(); c.moveTo(0, h);
      for (k = 0; k <= 40; k++) c.lineTo(w * k / 40, ridge(w, h, w * k / 40, BACK));
      c.lineTo(w, h); c.fill();
      // mid ridge, green rim
      c.globalAlpha = 1; c.fillStyle = bg; c.beginPath(); c.moveTo(0, h);
      for (k = 0; k <= 60; k++) c.lineTo(w * k / 60, ridge(w, h, w * k / 60, MID));
      c.lineTo(w, h); c.fill();
      c.strokeStyle = GREEN; c.globalAlpha = 0.85; c.lineWidth = 2; c.beginPath();
      for (k = 0; k <= 60; k++) { var rx = w * k / 60; k ? c.lineTo(rx, ridge(w, h, rx, MID)) : c.moveTo(rx, ridge(w, h, rx, MID)); }
      c.stroke();
      c.fillStyle = GREEN; c.globalAlpha = 0.25; c.fillRect(0, h * 0.8, w, h * 0.2);
      c.globalAlpha = 1; c.fillStyle = bg; c.fillRect(0, h * 0.84, w, h * 0.16);
      // auto torch (idle) and user torch
      var autoV = 0.08 + 0.84 * ph;
      var tv = used ? (inp.x == null ? 0.5 : inp.x) : autoV;
      var fs = u * 0.045;
      for (i = 0; i < NF; i++) {
        var v = 0.08 + 0.84 * i / (NF - 1), fx = v * w, fy = ridge(w, h, fx, MID) + 2, s = fs * 0.6;
        if (used) { if (v <= tv) s = fs * (1.15 + (inp.down ? 0.35 : 0)); }
        else { var age = (ph - (v - 0.08) / 0.84 + 1) % 1; s = fs * (0.6 + 0.8 * Math.exp(-age * 5)); }
        fire(c, fx, fy, s, ph, i, acc, ink);
      }
      var tx = tv * w, ty = ridge(w, h, tx, MID), bs = fs * (used ? 1.6 : 1.1) * (inp.down ? 1.3 : 1);
      c.strokeStyle = ink; c.lineWidth = 3; c.globalAlpha = 1; c.beginPath(); c.moveTo(tx, ty + 2); c.lineTo(tx, ty - bs * 1.2); c.stroke();
      fire(c, tx, ty - bs * 1.2, bs, ph, 99, acc, ink);
      // sparks
      c.fillStyle = acc; var NS = inp.quality === 0.5 ? 40 : 90;
      for (i = 0; i < NS; i++) {
        var fi = i % NF, sv = 0.08 + 0.84 * fi / (NF - 1), q = (H(i) + ph * (1 + i % 2)) % 1;
        if (used && sv > tv + 0.001) continue;
        var sx = sv * w + 14 * Math.sin(q * TAU + i) * q + (H(i + 4) - 0.5) * 20, sy = ridge(w, h, sv * w, MID) - fs * 1.5 - q * u * 0.22;
        c.globalAlpha = (1 - q) * 0.9; disc(c, sx, sy, 1 + 1.4 * (1 - q));
      }
      c.globalAlpha = 1;
    }
  };
})();
