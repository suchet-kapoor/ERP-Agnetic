(function () {
  var TAU = Math.PI * 2, P = 8;
  function H(n) { var s = Math.sin(n * 78.3 + 5.1) * 43758.5453; return s - Math.floor(s); }
  function disc(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  function poly(c, a) { c.beginPath(); c.moveTo(a[0], a[1]); for (var i = 2; i < a.length; i += 2) c.lineTo(a[i], a[i + 1]); c.closePath(); c.fill(); }
  (window.NYScenes = window.NYScenes || {})['ano-viejo-sangolqui-ecuador'] = {
    stillT: 3.0,
    draw: function (c, w, h, t, inp) {
      var pal = inp.pal || {}, ink = pal.ink || '#f6ead9', acc = pal.accent || '#ffb347', bg = pal.bg || '#150a05';
      var u = Math.min(w, h), ph = (t % P) / P, i, taps = inp.taps | 0;
      var b = Math.min(1, ((taps * 0.2) % 1.2) + (inp.down ? 0.07 : 0));
      var gy = h * 0.64, fh = Math.min(h * 0.5, u * 0.78), cx = w * 0.7, fw = fh * 0.42;
      var top = gy - fh, fireY = gy - b * fh;
      // night glow behind figure
      c.fillStyle = acc;
      for (i = 5; i >= 1; i--) { c.globalAlpha = 0.03 * (6 - i) * (0.4 + b); disc(c, cx, gy - fh * (0.2 + b * 0.5), fh * 0.28 * i); }
      // crowd silhouettes, small, behind
      c.fillStyle = ink; c.globalAlpha = 0.1;
      for (i = 0; i < 26; i++) { var px = w * (i + H(i) * 0.6) / 26, ph2 = u * (0.03 + 0.03 * H(i + 3)); c.fillRect(px, gy - ph2, u * 0.02, ph2); disc(c, px + u * 0.01, gy - ph2 - u * 0.012, u * 0.012); }
      c.globalAlpha = 1;
      // puppet: hat, head, torso, arms, legs, clipped above the flame line
      c.save(); c.beginPath(); c.rect(0, 0, w, fireY); c.clip();
      c.fillStyle = ink; c.globalAlpha = 0.95;
      poly(c, [cx - fw * 0.28, top + fh * 0.1, cx - fw * 0.2, top, cx + fw * 0.2, top, cx + fw * 0.28, top + fh * 0.1]);
      c.fillRect(cx - fw * 0.42, top + fh * 0.1, fw * 0.84, fh * 0.03);
      disc(c, cx, top + fh * 0.2, fh * 0.07);
      poly(c, [cx - fw * 0.34, top + fh * 0.3, cx + fw * 0.34, top + fh * 0.3, cx + fw * 0.26, top + fh * 0.62, cx - fw * 0.26, top + fh * 0.62]);
      poly(c, [cx - fw * 0.34, top + fh * 0.33, cx - fw * 0.95, top + fh * 0.5, cx - fw * 0.88, top + fh * 0.56, cx - fw * 0.28, top + fh * 0.42]);
      poly(c, [cx + fw * 0.34, top + fh * 0.33, cx + fw * 0.95, top + fh * 0.22, cx + fw * 1.0, top + fh * 0.28, cx + fw * 0.28, top + fh * 0.42]);
      poly(c, [cx - fw * 0.26, top + fh * 0.62, cx - fw * 0.02, top + fh * 0.62, cx - fw * 0.06, gy, cx - fw * 0.3, gy]);
      poly(c, [cx + fw * 0.02, top + fh * 0.62, cx + fw * 0.26, top + fh * 0.62, cx + fw * 0.3, gy, cx + fw * 0.06, gy]);
      c.fillStyle = acc; c.globalAlpha = 0.9; poly(c, [cx - fw * 0.04, top + fh * 0.32, cx + fw * 0.04, top + fh * 0.32, cx, top + fh * 0.5]);
      c.fillStyle = bg; c.globalAlpha = 0.5;
      for (i = 0; i < 5; i++) c.fillRect(cx - fw * 0.3, top + fh * (0.34 + i * 0.05), fw * 0.6, 2);
      c.restore();
      // charred remains below flame
      c.fillStyle = acc; c.globalAlpha = 0.18 * (b > 0 ? 1 : 0);
      c.fillRect(cx - fw * 0.3, fireY, fw * 0.6, gy - fireY);
      // flame band
      if (b > 0) {
        var nf = 14, fs = (u * 0.05) * (1 + (inp.down ? 0.6 : 0));
        for (i = 0; i < nf; i++) {
          var fx = cx + (i / (nf - 1) - 0.5) * fw * 1.5, hh = fs * (1 + 1.4 * H(i)) * (0.8 + 0.3 * Math.sin(ph * TAU * 3 + i * 1.7));
          c.fillStyle = acc; c.globalAlpha = 0.95;
          c.beginPath(); c.moveTo(fx - fs * 0.35, fireY + fs * 0.3); c.quadraticCurveTo(fx, fireY - hh * 0.6, fx + 3 * Math.sin(ph * TAU * 2 + i), fireY - hh);
          c.quadraticCurveTo(fx + fs * 0.1, fireY - hh * 0.5, fx + fs * 0.35, fireY + fs * 0.3); c.fill();
          c.fillStyle = ink; c.globalAlpha = 0.8; disc(c, fx, fireY, fs * 0.2);
        }
      }
      // fuse trail on ground, travelling spark
      c.strokeStyle = ink; c.globalAlpha = 0.35; c.lineWidth = 2; c.setLineDash && c.setLineDash([6, 5]);
      c.beginPath(); c.moveTo(w * 0.22, gy + u * 0.015); c.lineTo(cx - fw * 0.18, gy + u * 0.015); c.stroke();
      c.setLineDash && c.setLineDash([]);
      if (b === 0) {
        var sx = w * 0.22 + (cx - fw * 0.18 - w * 0.22) * ph;
        c.fillStyle = acc; c.globalAlpha = 0.15; disc(c, sx, gy + u * 0.015, 18);
        c.globalAlpha = 1; disc(c, sx, gy + u * 0.015, 4);
      }
      // rising sparks and ash
      var ns = inp.quality === 0.5 ? 50 : 110, base = b > 0 ? fireY : gy - fh * 0.3;
      for (i = 0; i < ns; i++) {
        var q = (H(i + 20) + ph * (1 + i % 3)) % 1, ox = (H(i) - 0.5) * fw * 1.6 + Math.sin(q * 6 + i) * 14;
        var live = b > 0 ? 1 : (i % 6 === 0 ? 0.35 : 0);
        c.fillStyle = i % 4 ? acc : ink; c.globalAlpha = (1 - q) * 0.9 * live;
        disc(c, cx + ox + ((inp.x == null ? 0.5 : inp.x) - 0.5) * q * 60, base - q * u * (0.3 + (inp.down ? 0.2 : 0)), 1 + 1.6 * (1 - q) * H(i + 2));
      }
      c.globalAlpha = 1;
    }
  };
})();
