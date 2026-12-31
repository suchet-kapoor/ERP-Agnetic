(function () {
  var TAU = Math.PI * 2, P = 8;
  function H(n) { var s = Math.sin(n * 63.1 + 4.1) * 43758.5453; return s - Math.floor(s); }
  function poly(c, pts, ox, oy, s, fill) {
    c.beginPath();
    for (var i = 0; i < pts.length; i += 2) c[i ? 'lineTo' : 'moveTo'](ox + pts[i] * s, oy + pts[i + 1] * s);
    c.closePath(); c.fillStyle = fill; c.fill();
  }
  function fish(c, x, y, L, ang, ink, acc) {
    c.save(); c.translate(x, y); c.rotate(ang);
    poly(c, [-0.5, 0, -0.2, -0.13, 0.25, -0.1, 0.5, 0, 0.25, 0.1, -0.2, 0.13], 0, 0, L, ink);
    poly(c, [-0.5, 0, -0.72, -0.14, -0.66, 0, -0.72, 0.14], 0, 0, L, ink);
    poly(c, [-0.2, 0.01, 0.25, -0.01, 0.25, 0.1, -0.2, 0.13], 0, 0, L, acc);
    c.fillStyle = '#000'; c.beginPath(); c.arc(0.33 * L, -0.02 * L, L * 0.02, 0, TAU); c.fill();
    c.restore();
  }
  (window.NYScenes = window.NYScenes || {})['sardine-drop-eastport-maine'] = {
    stillT: 3.0,
    draw: function (c, w, h, t, inp) {
      var pal = inp.pal || {}, ink = pal.ink || '#eef3f5', acc = pal.accent || '#c9d6dc';
      var u = Math.min(w, h), taps = inp.taps | 0, held = !!inp.down, dropped = taps > 0 && !held, i;
      var p = (t % P) / P, px = w * 0.72, top = h * 0.1, wl = h * 0.62, hang = h * 0.3;
      // countdown: idle sweeps over the loop; holding charges it; release fires fast drops
      var ring = held ? 0.92 + 0.03 * Math.sin(t * 30) : dropped ? ((t % 3) / 3) : p;
      var fall = dropped ? Math.min(1, Math.max(0, ((t % 3) / 3 - 0.5) / 0.3)) : (p > 0.88 ? (p - 0.88) / 0.1 : 0);
      fall = Math.min(1, fall);
      var fy = hang + fall * fall * (wl - hang - u * 0.04) - (held ? u * 0.04 : 0);
      var fvis = dropped ? ((t % 3) / 3 < 0.8 ? 1 : 0) : (p < 0.99 ? 1 : 0);
      // far fog bands drifting (background)
      c.fillStyle = ink;
      for (i = 0; i < 4; i++) { c.globalAlpha = 0.05; var fx = ((t / P * (1 + (i & 1)) * w * 1.6 + i * w * 0.37) % (w * 1.6)) - w * 0.3; c.fillRect(fx - w * 0.3, h * (0.18 + i * 0.1), w * 0.6, h * 0.05); }
      c.globalAlpha = 1;
      // harbour: distant island and pier posts (midground)
      c.fillStyle = '#000'; c.globalAlpha = 0.45;
      c.beginPath(); c.moveTo(0, wl); c.lineTo(w * 0.1, h * 0.5); c.lineTo(w * 0.25, h * 0.55); c.lineTo(w * 0.4, h * 0.48); c.lineTo(w * 0.5, wl); c.fill();
      for (i = 0; i < 6; i++) c.fillRect(w * (0.05 + i * 0.07), h * 0.56, 3, h * 0.07);
      c.globalAlpha = 1;
      // countdown ring around fish
      c.lineWidth = 3; c.strokeStyle = ink; c.globalAlpha = 0.18; c.beginPath(); c.arc(px, hang, u * 0.2, 0, TAU); c.stroke();
      c.globalAlpha = held ? 1 : 0.7; c.strokeStyle = acc; c.lineWidth = held ? 5 : 3;
      c.beginPath(); c.arc(px, hang, u * 0.2, -Math.PI / 2, -Math.PI / 2 + TAU * ring); c.stroke(); c.globalAlpha = 1;
      for (i = 0; i < 12; i++) { var a = i / 12 * TAU; c.fillStyle = ink; c.globalAlpha = 0.4; c.fillRect(px + Math.cos(a) * u * 0.23, hang + Math.sin(a) * u * 0.23, 3, 3); }
      c.globalAlpha = 1;
      // pole and crossbar
      c.fillStyle = '#000'; c.fillRect(px - 4, top, 8, wl - top); c.fillRect(px - u * 0.12, top, u * 0.24, 6);
      c.fillStyle = ink; c.globalAlpha = 0.5; c.fillRect(px - 4, top, 2, wl - top); c.globalAlpha = 1;
      // string and sardine
      if (fvis) {
        var sway = Math.sin(t / P * TAU * 2) * (held ? 0.05 : 0.12);
        c.strokeStyle = ink; c.lineWidth = 1; c.globalAlpha = fall > 0 ? 0 : 0.7; c.beginPath(); c.moveTo(px, top + 6); c.lineTo(px, fy - u * 0.02); c.stroke(); c.globalAlpha = 1;
        fish(c, px, fy, u * 0.26, Math.PI / 2 + sway + fall * 0.6, ink, acc);
      }
      // landing ripples and glints
      var rp = dropped ? Math.max(0, ((t % 3) / 3 - 0.8) / 0.2) : (p > 0.98 ? (p - 0.98) / 0.02 : p < 0.18 ? 0.5 + p / 0.18 * 0.5 : 0);
      c.lineWidth = 2; c.strokeStyle = ink;
      for (i = 0; i < 3; i++) { var rr = Math.max(0, rp - i * 0.15); if (rr > 0 && rr < 1) { c.globalAlpha = (1 - rr) * 0.6; c.beginPath(); c.ellipse(px, wl + 4, u * (0.05 + rr * 0.3), u * 0.015 * (1 + rr), 0, 0, TAU); c.stroke(); } }
      c.globalAlpha = 1;
      // calm water, flat
      c.fillStyle = '#000'; c.globalAlpha = 0.35; c.fillRect(0, wl, w, h - wl); c.globalAlpha = 0.12; c.fillStyle = ink;
      for (i = 0; i < 5; i++) c.fillRect(w * (0.1 + 0.17 * i) + Math.sin(t / P * TAU + i) * 8, wl + h * (0.05 + 0.06 * i), w * 0.12, 2);
      c.globalAlpha = 1;
      // snow-like mist specks
      c.fillStyle = ink;
      for (i = 0; i < 40; i++) { c.globalAlpha = 0.25; c.fillRect(((H(i) + t / P * (1 + (i % 3))) % 1) * w, H(i + 30) * h * 0.55, 2, 2); }
      c.globalAlpha = 1;
    }
  };
})();
