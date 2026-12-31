(function () {
  var TAU = Math.PI * 2, P = 8;
  function H(i, k) { var x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); }
  function circ(c, x, y, r, col, a) { c.globalAlpha = a; c.fillStyle = col; c.beginPath(); c.arc(x, y, Math.max(0.1, r), 0, TAU); c.fill(); }
  (window.NYScenes = window.NYScenes || {})['burning-of-the-clavie-burghead-scotland'] = {
    stillT: 3.0,
    draw: function (c, w, h, t, input) {
      input = input || {};
      var pal = input.pal || {}, bg = pal.bg || '#0c0704', ac = pal.accent || '#e8431c', ink = pal.ink || '#f3ece0';
      var taps = Math.min(input.taps || 0, 12), q = input.quality || 1, down = input.down ? 1 : 0;
      var u = Math.min(w, h), s = u / 700, ph = (t % P) / P;
      var bx = w * 0.7, gy = h * 0.66, bw = 0.15 * u, bh = 0.2 * u, top = gy - bh - 0.04 * u;
      // glow on sky, flickering
      var fl = 0.8 + 0.2 * Math.sin(TAU * 5 * ph) * Math.sin(TAU * 3 * ph + 1);
      c.globalCompositeOperation = 'lighter';
      for (var i = 0; i < 5; i++) circ(c, bx, top - 0.08 * u, (0.55 - i * 0.09) * u * fl, ac, 0.035 + 0.01 * i);
      c.globalCompositeOperation = 'source-over';
      // roofs: dark gabled row, lit from the right by the barrel
      for (i = 0; i < 10; i++) {
        var rx = w * (-0.02 + i * 0.1), rw = w * (0.07 + 0.03 * H(i, 2)), rh = h * (0.05 + 0.05 * H(i, 3));
        var lit = Math.max(0, 1 - Math.abs(rx - bx) / (w * 0.6));
        c.fillStyle = '#000'; c.globalAlpha = 0.5 + 0.3 * (1 - lit);
        c.beginPath(); c.moveTo(rx, gy); c.lineTo(rx, gy - rh); c.lineTo(rx + rw / 2, gy - rh - rw * 0.35); c.lineTo(rx + rw, gy - rh); c.lineTo(rx + rw, gy); c.fill();
        c.globalAlpha = 0.5 * lit; c.fillStyle = ac; c.fillRect(rx + rw * 0.4, gy - rh * 0.6, rw * 0.12, rw * 0.14);
      }
      c.fillStyle = '#000'; c.globalAlpha = 0.9; c.fillRect(0, gy, w, h);
      // barrel on a pole: staves rotate one stave-width per loop
      c.fillStyle = '#1a0d07'; c.globalAlpha = 1;
      c.beginPath(); c.moveTo(bx - bw * 0.46, gy - 0.04 * u); c.lineTo(bx - bw * 0.56, top + bh * 0.5); c.lineTo(bx - bw * 0.42, top); c.lineTo(bx + bw * 0.42, top); c.lineTo(bx + bw * 0.56, top + bh * 0.5); c.lineTo(bx + bw * 0.46, gy - 0.04 * u); c.fill();
      c.strokeStyle = ac; c.lineWidth = 1.5 * s;
      for (i = 0; i < 9; i++) {
        var phi = TAU * (i + ph) / 9, sx = Math.sin(phi);
        if (Math.cos(phi) < 0) continue;
        c.globalAlpha = 0.25 + 0.5 * Math.cos(phi);
        c.beginPath(); c.moveTo(bx + sx * bw * 0.44, gy - 0.04 * u); c.quadraticCurveTo(bx + sx * bw * 0.58, top + bh * 0.5, bx + sx * bw * 0.4, top); c.stroke();
      }
      c.lineWidth = 3 * s; c.globalAlpha = 0.8;
      for (i = 0; i < 3; i++) { var hy = top + bh * (0.15 + i * 0.36); c.beginPath(); c.moveTo(bx - bw * 0.52, hy); c.lineTo(bx + bw * 0.52, hy); c.stroke(); }
      c.fillStyle = '#000'; c.globalAlpha = 1; c.fillRect(bx - 0.008 * u, gy - 0.04 * u, 0.016 * u, 0.04 * u);
      // flames: leaning tongues
      c.globalCompositeOperation = 'lighter';
      for (i = 0; i < 9; i++) {
        var fx = bx + (i - 4) * bw * 0.1, fh = (0.17 + 0.09 * H(i, 4)) * u * (0.8 + 0.25 * Math.sin(TAU * (2 + i % 3) * ph + i * 2));
        var lean = Math.sin(TAU * 2 * ph + i) * 0.03 * u;
        c.fillStyle = i % 3 == 0 ? ink : ac; c.globalAlpha = i % 3 == 0 ? 0.35 : 0.45;
        c.beginPath(); c.moveTo(fx - bw * 0.1, top); c.quadraticCurveTo(fx - bw * 0.05 + lean, top - fh * 0.5, fx + lean * 2, top - fh); c.quadraticCurveTo(fx + bw * 0.12 + lean, top - fh * 0.4, fx + bw * 0.1, top); c.fill();
      }
      // embers: base columns plus thrown embers per tap
      var N = Math.round(90 * q);
      for (i = 0; i < N; i++) {
        var k = (ph * (1 + i % 2) + H(i, 5)) % 1, cx0 = bx + (H(i, 6) - 0.5) * bw * 0.7;
        var x = cx0 + Math.sin(TAU * k * 2 + i) * 0.03 * u + k * 0.05 * u, y = top - k * (0.45 + 0.4 * H(i, 7)) * u;
        circ(c, x, y, (1 + 2 * H(i, 8)) * s * (1 - k * 0.5), H(i, 9) > 0.8 ? ink : ac, 0.9 * (1 - k));
      }
      var M = taps * 12 + down * 16;
      for (i = 0; i < M; i++) {
        var k2 = (ph * 2 + H(i, 15)) % 1, a = -Math.PI / 2 + (H(i, 16) - 0.5) * 2.6, v = (0.35 + 0.5 * H(i, 17)) * u;
        circ(c, bx + Math.cos(a) * v * k2, top + Math.sin(a) * v * k2 + 0.6 * u * k2 * k2, (1.5 + 2 * H(i, 18)) * s, i % 4 ? ac : ink, 1 - k2);
      }
      // pile of coals at the foot, grows with taps
      var pr = (0.07 + 0.012 * taps) * u;
      c.globalCompositeOperation = 'source-over'; c.fillStyle = '#1a0d07'; c.globalAlpha = 1;
      c.beginPath(); c.ellipse(bx, gy, pr * 1.8, pr * 0.6, 0, Math.PI, TAU); c.fill();
      c.globalCompositeOperation = 'lighter';
      for (i = 0; i < 6 + taps * 2; i++) circ(c, bx + (H(i, 20) - 0.5) * pr * 3, gy - H(i, 21) * pr * 0.45, (2 + 2 * H(i, 22)) * s, ac, 0.5 + 0.4 * Math.sin(TAU * 3 * ph + i * 3) * 0.5);
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.lineWidth = 1;
    }
  };
})();
