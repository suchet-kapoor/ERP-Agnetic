(function () {
  var TAU = Math.PI * 2, P = 8;
  function H(n) { var s = Math.sin(n * 91.7 + 1.3) * 43758.5453; return s - Math.floor(s); }
  function poly(c, pts, ox, oy, s, fill) {
    c.beginPath();
    for (var i = 0; i < pts.length; i += 2) c[i ? 'lineTo' : 'moveTo'](ox + pts[i] * s, oy + pts[i + 1] * s);
    c.closePath(); c.fillStyle = fill; c.fill();
  }
  function flakes(c, w, h, t, n, size, spd, ink, a, seed) {
    c.fillStyle = ink; c.globalAlpha = a;
    for (var i = 0; i < n; i++) {
      var ph = (t / P * spd + H(i + seed)) % 1, x = (H(i * 3 + seed) + Math.sin(t / P * TAU + i) * 0.015) * w, y = ph * h * 0.7;
      c.beginPath(); c.arc(x, y, size * (0.6 + H(i + 9 + seed)), 0, TAU); c.fill();
    }
    c.globalAlpha = 1;
  }
  (window.NYScenes = window.NYScenes || {})['namahage-oga-japan'] = {
    stillT: 4.0,
    draw: function (c, w, h, t, inp) {
      var pal = inp.pal || {}, ink = pal.ink || '#eef0f2', acc = pal.accent || '#c8201a', bg = pal.bg || '#0a0f18';
      var u = Math.min(w, h), taps = inp.taps | 0, k = Math.min(taps, 5), roar = taps >= 5;
      var p = (t % P) / P, fade = Math.min(1, p / 0.12, (1 - p) / 0.12);
      var ease = 0.5 - 0.5 * Math.cos(Math.PI * p), i;
      // background: far snow, hills
      flakes(c, w, h, t, 70, 1.3, 1, ink, 0.35, 0);
      c.fillStyle = ink; c.globalAlpha = 0.07;
      c.beginPath(); c.moveTo(0, h * 0.62); c.lineTo(w * 0.25, h * 0.5); c.lineTo(w * 0.5, h * 0.58); c.lineTo(w * 0.8, h * 0.44); c.lineTo(w, h * 0.55); c.lineTo(w, h * 0.7); c.lineTo(0, h * 0.7); c.fill();
      c.globalAlpha = 1;
      // door: wall with a warm slit (midground, right)
      var dx0 = w * 0.6, dw = w * 0.34, dy0 = h * 0.04, dh = h * 0.6;
      c.fillStyle = '#000'; c.globalAlpha = 0.5; c.fillRect(dx0, dy0, dw, dh); c.globalAlpha = 1;
      c.fillStyle = acc; c.globalAlpha = 0.12 + (roar ? 0.25 : 0.05 * Math.sin(t / P * TAU)); c.fillRect(dx0 + dw * 0.46, dy0, dw * 0.08, dh); c.globalAlpha = 1;
      c.fillStyle = ink; c.globalAlpha = 0.55; c.fillRect(dx0 + dw * 0.49, dy0, dw * 0.02, dh); c.globalAlpha = 1;
      // ogre mask approaching the door
      var s = u * (0.2 + 0.2 * ease) * (1 + (roar ? 0.12 : 0)), cx = w * 0.74, cy = h * 0.34 + (1 - ease) * h * 0.05;
      var sh = roar ? Math.sin(t * 60) * 3 : 0; cx += sh; cy += roar ? Math.cos(t * 47) * 2 : 0;
      c.globalAlpha = fade;
      // glow behind
      for (i = 3; i > 0; i--) { c.globalAlpha = fade * (0.05 + (roar ? 0.05 : 0)) * (4 - i); c.fillStyle = acc; c.beginPath(); c.arc(cx, cy, s * (0.9 + i * 0.35), 0, TAU); c.fill(); }
      c.globalAlpha = fade;
      // hair spikes
      for (i = 0; i < 9; i++) { var a = -Math.PI * (0.05 + 0.9 * i / 8), r0 = s * 0.8, r1 = s * (1.15 + 0.2 * H(i)); poly(c, [Math.cos(a - 0.12) * r0, Math.sin(a - 0.12) * r0, Math.cos(a) * r1, Math.sin(a) * r1, Math.cos(a + 0.12) * r0, Math.sin(a + 0.12) * r0], cx, cy, 1, '#000'); }
      // horns
      poly(c, [-0.55, -0.55, -0.85, -1.25, -0.25, -0.8], cx, cy, s, ink);
      poly(c, [0.55, -0.55, 0.85, -1.25, 0.25, -0.8], cx, cy, s, ink);
      // face
      poly(c, [-0.8, -0.55, 0.8, -0.55, 0.95, 0.1, 0.55, 0.85, -0.55, 0.85, -0.95, 0.1], cx, cy, s, acc);
      // cheek shadow
      poly(c, [-0.95, 0.1, -0.55, 0.85, -0.3, 0.2], cx, cy, s, 'rgba(0,0,0,0.3)');
      poly(c, [0.95, 0.1, 0.55, 0.85, 0.3, 0.2], cx, cy, s, 'rgba(0,0,0,0.3)');
      // brow
      poly(c, [-0.85, -0.4, 0, -0.18, 0.85, -0.4, 0.85, -0.2, 0, 0.0, -0.85, -0.2], cx, cy, s, '#000');
      // eyes widen per knock
      var ew = 0.2 + 0.05 * k, eh = 0.06 + 0.045 * k;
      poly(c, [-0.62, -0.1, -0.12, -0.1 - eh * 0.5, -0.12, -0.1 + eh, -0.62, -0.1 + eh * 0.2], cx, cy, s, ink);
      poly(c, [0.62, -0.1, 0.12, -0.1 - eh * 0.5, 0.12, -0.1 + eh, 0.62, -0.1 + eh * 0.2], cx, cy, s, ink);
      c.fillStyle = '#000';
      c.beginPath(); c.arc(cx - s * 0.3, cy - s * 0.06, s * ew * 0.35, 0, TAU); c.fill();
      c.beginPath(); c.arc(cx + s * 0.3, cy - s * 0.06, s * ew * 0.35, 0, TAU); c.fill();
      // nose
      poly(c, [0, -0.05, 0.14, 0.3, -0.14, 0.3], cx, cy, s, 'rgba(0,0,0,0.35)');
      // mouth and teeth; roar opens wide
      var mo = roar ? 0.38 : 0.08 + 0.015 * k;
      poly(c, [-0.5, 0.42, 0.5, 0.42, 0.4, 0.42 + mo, 0, 0.5 + mo, -0.4, 0.42 + mo], cx, cy, s, '#000');
      for (i = 0; i < 5; i++) {
        var tx = -0.4 + i * 0.2; poly(c, [tx, 0.42, tx + 0.1, 0.42, tx + 0.05, 0.42 + 0.14 + mo * 0.3], cx, cy, s, ink);
        if (roar) poly(c, [tx + 0.02, 0.42 + mo + 0.05, tx + 0.12, 0.42 + mo + 0.05, tx + 0.07, 0.42 + mo - 0.1], cx, cy, s, ink);
      }
      c.globalAlpha = 1;
      // roar shock lines
      if (roar) {
        c.strokeStyle = ink; c.lineWidth = 2; c.globalAlpha = 0.5 * fade;
        for (i = 0; i < 12; i++) { var ra = i / 12 * TAU + 0.2, r = s * (1.5 + 0.3 * Math.sin(t * 12 + i)); c.beginPath(); c.moveTo(cx + Math.cos(ra) * r, cy + Math.sin(ra) * r); c.lineTo(cx + Math.cos(ra) * (r + s * 0.35), cy + Math.sin(ra) * (r + s * 0.35)); c.stroke(); }
        c.globalAlpha = 1;
      }
      // foreground big soft flakes, upper region only
      flakes(c, w, h, t, 18, 6, 2, ink, 0.55, 40);
      // calm ground
      c.fillStyle = ink; c.globalAlpha = 0.08; c.fillRect(0, h * 0.7, w, h * 0.3); c.globalAlpha = 1;
    }
  };
})();
