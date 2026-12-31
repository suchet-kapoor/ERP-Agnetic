(function () {
  var TAU = Math.PI * 2, P = 8;
  function H(n) { var s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
  function disc(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  (window.NYScenes = window.NYScenes || {})['tsagaan-sar-mongolia'] = {
    stillT: 3.0,
    draw: function (c, w, h, t, inp) {
      var pal = inp.pal || {}, ink = pal.ink || '#f4f1e8', acc = pal.accent || ink;
      var x = inp.x == null ? 0.5 : inp.x, taps = inp.taps | 0, ph = (t % P) / P;
      var hz = h * 0.6, u = Math.min(w, h), q = inp.quality === 0.5 ? 0.5 : 1;
      // moon with halo rings
      var mx = w * 0.7, my = h * 0.24, mr = u * 0.17;
      c.fillStyle = ink;
      for (var i = 4; i >= 1; i--) { c.globalAlpha = 0.025 * (5 - i); disc(c, mx, my, mr * (1 + i * 0.35)); }
      c.globalAlpha = 0.9; disc(c, mx, my, mr);
      c.globalAlpha = 1; c.fillStyle = pal.bg || '#0b1220'; disc(c, mx + mr * 0.38, my - mr * 0.12, mr * 0.86);
      // far hills and steppe
      c.fillStyle = ink; c.globalAlpha = 0.07;
      c.beginPath(); c.moveTo(0, h);
      for (var k = 0; k <= 24; k++) { var px = w * k / 24; c.lineTo(px, hz - u * 0.05 * (0.5 + 0.5 * Math.sin(k * 0.7 + 1)) - u * 0.03 * Math.sin(k * 1.9)); }
      c.lineTo(w, h); c.fill();
      c.globalAlpha = 0.1; c.fillRect(0, hz, w, h - hz);
      // ger: wall, cone roof, door glow
      var gx = w * 0.8, gw = u * 0.3, gh = u * 0.1;
      c.globalAlpha = 0.95; c.fillStyle = ink;
      c.beginPath(); c.moveTo(gx - gw / 2, hz); c.lineTo(gx - gw / 2, hz - gh);
      c.quadraticCurveTo(gx, hz - gh * 2.1, gx + gw / 2, hz - gh); c.lineTo(gx + gw / 2, hz); c.fill();
      c.globalAlpha = 1; c.fillStyle = acc;
      c.fillRect(gx - gw * 0.07, hz - gh * 0.8, gw * 0.14, gh * 0.8);
      var fl = (0.85 + 0.15 * Math.sin(ph * TAU * 4)) * (inp.down ? 2.2 : 1);
      for (var g = 4; g >= 1; g--) { c.globalAlpha = 0.05 * fl; disc(c, gx, hz - gh * 0.4, gw * 0.25 * g); }
      c.globalAlpha = 0.5; c.fillStyle = pal.bg || '#0b1220'; c.fillRect(gx - gw / 2, hz - gh * 0.12, gw, gh * 0.12);
      // white-food pyramid, one tier per tap
      var n = Math.min(taps, 8) + 2, bx = w * 0.52, th = u * 0.028, tw = u * 0.2;
      for (var j = 0; j < n; j++) {
        var ww = tw * (1 - j * 0.09), yy = hz - th * (j + 1);
        c.globalAlpha = 0.95; c.fillStyle = ink;
        c.fillRect(bx - ww / 2, yy, ww, th * 0.88);
        c.globalAlpha = 0.25; c.fillStyle = acc;
        c.fillRect(bx - ww / 2, yy + th * 0.62, ww, th * 0.26);
      }
      c.globalAlpha = 0.55 + 0.45 * Math.sin(ph * TAU * 2); c.fillStyle = ink;
      disc(c, bx, hz - th * (n + 1.6), u * 0.012);
      c.globalAlpha = 0.12; disc(c, bx, hz - th * (n + 1.6), u * (0.04 + 0.01 * Math.sin(ph * TAU * 2)));
      // snow drift, three depth layers, wraps around
      var N = Math.round(150 * q), wind = (x - 0.5) * u * 0.6;
      c.fillStyle = ink;
      for (var s = 0; s < N; s++) {
        var d = H(s), sp = 1 + (s % 3), r = (0.5 + d * 1.8) * (sp * 0.6);
        var fx = H(s + 500) * w + (ph * sp * 2 * w * 0.35) + wind * d + 12 * Math.sin(ph * TAU * sp + s);
        var fy = (H(s + 900) + ph * sp) % 1;
        if (fy * h > h * 0.62 && fy * h < h * 0.97 && s % 2) continue;
        c.globalAlpha = 0.25 + 0.5 * d * (sp / 3);
        disc(c, ((fx % w) + w) % w, fy * h, r);
      }
      c.globalAlpha = 1;
    }
  };
})();
