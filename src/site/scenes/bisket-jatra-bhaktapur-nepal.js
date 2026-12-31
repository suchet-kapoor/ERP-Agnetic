(function () {
  var TAU = Math.PI * 2, P = 8;
  function H(n) { var s = Math.sin(n * 91.7 + 17.3) * 43758.5453; return s - Math.floor(s); }
  function disc(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  // stepped lurch: stays, then jumps to the next integer
  function lurch(v) { var f = Math.floor(v), r = v - f, s = Math.max(0, Math.min(1, (r - 0.55) / 0.45)); return f + s * s * (3 - 2 * s); }
  function eave(c, x, y, wd, hh) { c.beginPath(); c.moveTo(x - wd, y); c.lineTo(x - wd * 0.6, y - hh); c.lineTo(x + wd * 0.6, y - hh); c.lineTo(x + wd, y); c.closePath(); c.fill(); }
  (window.NYScenes = window.NYScenes || {})['bisket-jatra-bhaktapur-nepal'] = {
    stillT: 3.0,
    draw: function (c, w, h, t, inp) {
      var pal = inp.pal || {}, ink = pal.ink || '#f6e8dc', acc = pal.accent || '#d4381e';
      var ph = (t % P) / P, i, gy = h * 0.62, u = Math.min(w, h), ix = inp.x == null ? 0.5 : inp.x, dark = '#080201';
      // pull steps: pointer x sweeps through lurch steps, idle adds a slow pull cycle
      var v = (ix - 0.5) * 9 + 1.5 + 1.5 * Math.sin(ph * TAU), off = lurch(v) * u * 0.022, sp = Math.min(3, inp.dx || 0);
      var cx = w * 0.6 + off, sway = Math.sin(ph * TAU * 3) * 0.004 * (1 + sp) + (lurch(v + 0.15) - lurch(v)) * 0.05;
      // dusk glow behind
      c.fillStyle = acc;
      for (i = 4; i >= 1; i--) { c.globalAlpha = 0.06; disc(c, w * 0.74, h * 0.3, u * (0.1 + i * 0.08)); }
      c.globalAlpha = 0.75; disc(c, w * 0.74, h * 0.3, u * 0.07);
      // distant roofs, slow parallax
      c.fillStyle = ink; c.globalAlpha = 0.12;
      for (i = 0; i < 6; i++) {
        var bx = ((i * w * 0.24 - off * 0.3) % (w * 1.44) + w * 1.44) % (w * 1.44) - w * 0.2, bh = h * (0.08 + 0.05 * H(i));
        c.fillRect(bx, gy - bh, w * 0.12, bh); eave(c, bx + w * 0.06, gy - bh, w * 0.09, h * 0.04);
      }
      c.globalAlpha = 1; c.fillStyle = dark; c.fillRect(0, gy, w, h - gy);
      c.fillStyle = ink; c.globalAlpha = 0.2; c.fillRect(0, gy, w, 1.5);
      // chariot, leaning with each lurch
      var S = u * 0.012, bw = S * 11;
      c.save(); c.translate(cx, gy); c.rotate(sway); c.translate(-cx, -gy);
      c.fillStyle = dark; c.globalAlpha = 1;
      c.fillRect(cx - bw, gy - S * 6, bw * 2, S * 5);
      c.fillRect(cx - bw * 0.8, gy - S * 12, bw * 1.6, S * 6); eave(c, cx, gy - S * 12, bw * 1.15, S * 3);
      c.fillRect(cx - bw * 0.55, gy - S * 18, bw * 1.1, S * 5); eave(c, cx, gy - S * 18, bw * 0.85, S * 3);
      c.fillRect(cx - bw * 0.3, gy - S * 23, bw * 0.6, S * 4); eave(c, cx, gy - S * 23, bw * 0.55, S * 2.5);
      // tall pole with banner
      var pt = gy - S * 23 - u * 0.27;
      c.fillRect(cx - 2, pt, 4, gy - pt - S * 23);
      c.fillStyle = acc; c.globalAlpha = 0.95;
      var fl = Math.sin(ph * TAU * 4) * S * 0.6;
      c.beginPath(); c.moveTo(cx + 2, pt); c.lineTo(cx + S * 7 + fl, pt + S * 1.2); c.lineTo(cx + 2, pt + S * 2.6); c.fill();
      c.globalAlpha = 0.5; c.strokeStyle = ink; c.lineWidth = 1.2;
      c.beginPath(); c.moveTo(cx - bw, gy - S * 6); c.lineTo(cx - bw, gy - S); c.moveTo(cx + bw, gy - S * 6); c.lineTo(cx + bw, gy - S);
      c.moveTo(cx - bw, gy - S * 6); c.lineTo(cx + bw, gy - S * 6); c.stroke();
      c.restore();
      // wheels
      var wr = S * 2.6, rot = lurch(v) * 1.6;
      for (var k = -1; k <= 1; k += 2) {
        var wx = cx + k * bw * 0.65, wy = gy - wr;
        c.fillStyle = dark; c.globalAlpha = 1; disc(c, wx, wy, wr);
        c.strokeStyle = ink; c.globalAlpha = 0.6; c.lineWidth = 1.2; c.beginPath(); c.arc(wx, wy, wr, 0, TAU);
        c.moveTo(wx, wy); c.lineTo(wx + Math.cos(rot) * wr, wy + Math.sin(rot) * wr);
        c.moveTo(wx, wy); c.lineTo(wx - Math.sin(rot) * wr, wy + Math.cos(rot) * wr); c.stroke();
      }
      // rope of dots to the pullers on the left, sagging between hands
      var n = 56, x0 = cx - bw, x1 = Math.max(w * 0.02, cx - w * 0.5), ty = gy - S * 4.2;
      c.fillStyle = acc;
      for (i = 0; i < n; i++) {
        var f = i / (n - 1), rx = x0 + (x1 - x0) * f, tens = Math.max(0, 1 - sp * 0.3);
        var ry = ty + Math.sin(f * Math.PI * 7 + ph * TAU) * S * 0.25 * tens + Math.sin(f * Math.PI * 7) * S * 0.5 * (1 - f * 0.3);
        c.globalAlpha = 0.9 - f * 0.5; disc(c, rx, ry, 2 + (i % 4 === 0 ? 1 : 0));
      }
      // pullers: heads and bodies as silhouettes
      c.fillStyle = dark;
      for (i = 0; i < 12; i++) {
        var px = x0 + (x1 - x0) * (0.12 + i * 0.075), lean = 0.2 + 0.1 * Math.sin(ph * TAU * 2 + i), bob = Math.abs(Math.sin(ph * TAU * 3 + i)) * 1.5;
        c.globalAlpha = 1;
        c.beginPath(); c.moveTo(px - S * 0.7, gy); c.lineTo(px - S * 0.7 - lean * S * 3, gy - S * 4 - bob); c.lineTo(px + S * 0.7 - lean * S * 3, gy - S * 4 - bob); c.lineTo(px + S * 0.7, gy); c.fill();
        disc(c, px - lean * S * 3.5, gy - S * 5.2 - bob, S * 0.9);
      }
      // dust kicked by the wheels after a lurch
      c.fillStyle = ink;
      for (i = 0; i < 24; i++) {
        var q = (ph * 3 + H(i)) % 1;
        c.globalAlpha = 0.25 * (1 - q) * Math.min(1, sp + 0.4);
        disc(c, cx - bw - q * S * 8 + H(i + 4) * S * 4, gy - 2 - q * S * 4 * H(i + 8), 1 + q * 2);
      }
      c.globalAlpha = 1;
    }
  };
})();
