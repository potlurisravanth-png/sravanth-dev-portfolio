/* home-flow.js: the animated background. Soft points of light, drawn as dots
   and never as lines, that rest in a different arrangement behind each part of
   the story. They drift slowly in place. Between two parts, one arrangement
   sinks away upward and fades while the next rises and takes its place, at the
   camera's own pace. window.homeFlow(s, dt) is called by home.js. */
(function () {
  'use strict';
  var cv = document.querySelector('.flow'); if (!cv) return;
  var cx = cv.getContext('2d'), reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var W = 0, H = 0, N = 0, P = [], T = 0, TAU = Math.PI * 2, last = -1, glow, slow = 0, dpr = Math.min(1.5, devicePixelRatio || 1);
  function r(i, k) { var v = Math.sin(i * k + k) * 43758.5453; return v - Math.floor(v); }
  // one soft dot in each of three tints, drawn once and stamped
  var dots = ['#4F7FF0', '#8DB4FF', '#E4EDFF'].map(function (col) {
    var c = document.createElement('canvas'); c.width = c.height = 32; var x = c.getContext('2d'), g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, col); g.addColorStop(0.28, col); g.addColorStop(0.5, col + '40'); g.addColorStop(1, col + '00'); x.fillStyle = g; x.fillRect(0, 0, 32, 32); return c;
  });
  function fit() { cv.width = W * dpr; cv.height = H * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0); last = -1; }
  function size() {
    W = innerWidth; H = innerHeight; fit();
    glow = cx.createRadialGradient(W * 0.62, H * 0.42, 0, W * 0.62, H * 0.42, Math.max(W, H) * 0.75); glow.addColorStop(0, '#12264A'); glow.addColorStop(0.55, '#0B1730'); glow.addColorStop(1, '#070D19');
    N = W < 861 ? 520 : 1300; P = [];
    for (var i = 0; i < N; i++) P.push({ a: r(i, 12.9898), b: r(i, 78.233), c: r(i, 37.719), v: 0.7 + r(i, 93.17) * 0.6 });
  }
  function frac(v) { return v - Math.floor(v); }
  function sm(t) { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }
  // the light never crosses words: it dims out around whatever copy is showing
  var copies = [].slice.call(document.querySelectorAll('.copy')), quiet = [], beat = 0;
  function readCopy() {
    quiet = [];
    copies.forEach(function (c) {
      var o = parseFloat(getComputedStyle(c).opacity); if (!(o > 0.02)) return;
      var q = c.getBoundingClientRect(); if (q.width && q.bottom > 0 && q.top < H) quiet.push([q.left, q.top, q.right, q.bottom, Math.min(1, o * 1.6)]);
    });
  }
  function hush(x, y) {
    var m = 1, edge = W < 861 ? 26 : 90;
    for (var i = 0; i < quiet.length; i++) {
      var q = quiet[i], dx = Math.max(q[0] - x, x - q[2], 0), dy = Math.max(q[1] - y, y - q[3], 0), d = Math.sqrt(dx * dx + dy * dy) - 10;
      m = Math.min(m, 1 - q[4] * (1 - sm(d / edge)) * 0.96);
    }
    return m;
  }
  // points fade in and out at the ends of a path, so nothing pops
  function ends(u) { return sm(u / 0.12) * sm((1 - u) / 0.12); }
  // each returns [x, y, brightness 0..1] in screen fractions
  var SCENE = [
    function (p, i, t) {                                        // everything, gathering
      var u = frac(p.a + t * 0.008 * p.v), k = 1 - sm(u * 0.9), l = p.b - 0.5;
      return [u * 1.1 - 0.05, 0.52 + l * (0.16 + k * 0.95) + Math.sin(u * 4 + p.c * 6 + t * 0.12) * 0.03 * k, (0.3 + 0.55 * u) * ends(u)];
    },
    function (p, i, t) {                                        // a signal, breathing
      var n = 9, row = i % n, u = (Math.floor(i / n) + 0.5) / Math.ceil(N / n), y = row / (n - 1) - 0.5;
      return [u, 0.5 + y * 0.72 + (Math.sin(u * TAU * 1.6 - t * 0.25 + row * 0.35) * 0.075 + Math.sin(u * TAU * 3.7 - t * 0.33) * 0.02), row === 4 ? 0.95 : 0.42 - Math.abs(y) * 0.35];
    },
    function (p, i, t) {                                        // records in their lanes
      var lane = i % 12, u = frac(p.a + t * 0.007 * (0.8 + (lane % 3) * 0.2));
      return [u * 1.1 - 0.05, (lane + 0.5) / 12, (lane % 5 === 2 ? 0.8 : 0.3) * ends(u)];
    },
    function (p, i, t) {                                        // layers, listening to each other
      var c = i % 6, n = 7 + (c % 2) * 2, row = Math.floor(i / 6) % n, q = p.a * TAU + t * 0.12 * p.v, d = 0.012 + p.b * 0.03;
      return [0.08 + c * 0.168 + Math.cos(q) * d * H / W, (row + 0.5) / n + Math.sin(q) * d, 0.28 + 0.5 * Math.max(0, Math.sin(t * 0.5 - c * 0.9 + row * 0.4))];
    },
    function (p, i, t) {                                        // rows and columns, all accounted for
      var c = W < 861 ? 14 : 36, n = Math.ceil(N / c), x = i % c, y = Math.floor(i / c), z = Math.sin(t * 0.45 + x * 0.3 + y * 0.5);
      return [(x + 0.5) / c, (y + 0.5) / n, 0.26 + 0.45 * Math.max(0, z)];
    },
    function (p, i, t) {                                        // a great many, settling into a few
      var u = frac(p.a + t * 0.009 * p.v), w = Math.pow(1 - sm(u * 1.1), 1.5);
      return [0.24 + (p.b - 0.5) * (0.02 + w * 1.1), u, (0.28 + 0.6 * sm(u)) * ends(u)];
    },
    function (p, i, t) {                                        // land
      var c = W < 861 ? 20 : 44, n = Math.ceil(N / c), x = (i % c + 0.5) / c - 0.5, d = (Math.floor(i / c) + 0.5) / n, z = 0.35 + d * d * 1.5;
      var hill = Math.sin(x * 7 + d * 3) * Math.cos(d * 6 - x * 2) * 0.05 + Math.sin(x * 15 + 2) * 0.012;
      return [0.5 + x * (0.95 + z * 0.5), 0.34 + d * 0.72 - hill * (0.6 + z * 0.6) + Math.sin(t * 0.25 + x * 9) * 0.002, (0.2 + d * 0.4) + (hill > 0.03 ? 0.25 : 0)];
    },
    function (p, i, t) {                                        // one way in, many ways out
      var u = frac(p.a + t * 0.008 * p.v), y = 0.5, h = p.b, w = 0.3;
      for (var k = 0; k < 3; k++) { var b = frac(h * Math.pow(2, k)) < 0.5 ? -1 : 1; y += b * w * sm((u - 0.12 - k * 0.24) / 0.24) * 0.78; w *= 0.52; }
      return [u * 1.08 - 0.04, y, 0.6 * ends(u)];
    },
    function (p, i, t) {                                        // three, alike
      var u = frac(p.a + t * 0.008 * p.v), k = i % 3 - 1, s = sm((u - 0.15) / 0.55);
      return [u * 1.08 - 0.04, 0.5 + k * s * 0.33 + (p.c - 0.5) * 0.02, 0.6 * ends(u)];
    },
    function (p, i, t) {                                        // at rest: a horizon
      var x = frac(p.a + t * 0.0015 * p.v), d = Math.pow(p.b, 3), y = 0.7 + Math.pow(x - 0.62, 2) * 0.45;
      return [x, y - d * 0.42 + Math.sin(t * 0.25 + p.c * 9) * 0.004 * (1 + d * 6), (0.8 - d * 0.6) * ends(x)];
    }
  ];
  function put(scene, lift, alpha) {
    for (var i = 0; i < N; i++) {
      var p = P[i], a = scene(p, i, T), x = a[0] * W, y = (a[1] + lift * (0.6 + p.c * 0.8)) * H; if (y < -20 || y > H + 20) continue;
      var l = Math.min(1, a[2] * 1.5) * alpha; if (l < 0.02) continue; l *= hush(x, y); if (l < 0.02) continue;
      var d = (6 + p.c * 7) * (a[2] > 0.7 ? 1.25 : 1);
      cx.globalAlpha = Math.min(1, l); cx.drawImage(dots[a[2] > 0.7 ? 2 : p.c > 0.5 ? 1 : 0], x - d / 2, y - d / 2, d, d);
    }
  }
  window.homeFlow = function (s, dt) {
    if (reduce) { if (Math.abs(s - last) < 0.02) return; T = 8; } else T += Math.min(50, dt) / 1000;
    // a slow machine gets fewer lights instead of a slow page
    slow += dt > 26 ? 1 : slow > 0 ? -1 : 0;
    if (slow > 24 && N > 620) { N = Math.round(N * 0.72); slow = 0; if (dpr > 1) { dpr = 1; fit(); } }
    last = s;
    if (reduce || beat++ % 3 === 0) readCopy();
    var n = SCENE.length - 1, k = Math.max(0, Math.min(n, Math.floor(s))), f = reduce ? Math.round(s - k) : s - k, e = sm(f);
    cx.globalCompositeOperation = 'source-over'; cx.globalAlpha = 1; cx.fillStyle = glow; cx.fillRect(0, 0, W, H);
    cx.globalCompositeOperation = 'lighter';
    var out = 1 - sm(f / 0.8), into = sm((f - 0.2) / 0.8);
    if (out > 0) put(SCENE[k], -e * 0.34, out);
    if (into > 0 && k < n) put(SCENE[k + 1], (1 - e) * 0.34, into);
    cx.globalAlpha = 1;
  };
  size(); addEventListener('resize', size);
})();
