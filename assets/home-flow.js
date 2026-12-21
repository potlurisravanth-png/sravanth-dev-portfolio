/* home-flow.js: the animated background. Nothing here is a picture: about a
   thousand points of light are always moving, and each chapter of the story
   gives them somewhere new to go. They stream, become a wave, run on belts,
   stand in rows, fire between layers, branch, pick a route, and come to rest.
   window.homeFlow(s, dt) is called by home.js with the camera's position. */
(function () {
  'use strict';
  var cv = document.querySelector('.flow'); if (!cv) return;
  var cx = cv.getContext('2d'), reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var W = 0, H = 0, N = 0, P = [], T = 0, TAU = Math.PI * 2, last = -1, glow, slow = 0, dpr = Math.min(1.5, devicePixelRatio || 1);
  function r(i, k) { var v = Math.sin(i * k + k) * 43758.5453; return v - Math.floor(v); }
  function fit() { cv.width = W * dpr; cv.height = H * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0); last = -1; }
  function size() {
    W = innerWidth; H = innerHeight; fit();
    glow = cx.createRadialGradient(W * 0.62, H * 0.42, 0, W * 0.62, H * 0.42, Math.max(W, H) * 0.75); glow.addColorStop(0, '#12264A'); glow.addColorStop(0.55, '#0B1730'); glow.addColorStop(1, '#070D19');
    N = W < 861 ? 700 : 1700; P = [];
    for (var i = 0; i < N; i++) P.push({ a: r(i, 12.9898), b: r(i, 78.233), c: r(i, 37.719), v: 0.6 + r(i, 93.17) * 0.8, x: null, y: 0 });
    last = -1;
  }
  function frac(v) { return v - Math.floor(v); }
  function sm(t) { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }
  // the light never crosses words: it dims out around whatever copy is showing
  var copies = [].slice.call(document.querySelectorAll('.copy')), quiet = [], beat = 0;
  function readCopy() {
    quiet = [];
    copies.forEach(function (c) {
      var o = parseFloat(getComputedStyle(c).opacity); if (!(o > 0.02)) return;
      var q = c.getBoundingClientRect(); if (q.width && q.bottom > 0 && q.top < H) quiet.push([q.left, q.top, q.right, q.bottom, Math.min(1, o * 2.5)]);
    });
  }
  function hush(x, y) {
    var m = 1, edge = W < 861 ? 26 : 80;
    for (var i = 0; i < quiet.length; i++) {
      var q = quiet[i], dx = Math.max(q[0] - x, x - q[2], 0), dy = Math.max(q[1] - y, y - q[3], 0), d = Math.sqrt(dx * dx + dy * dy) - 10;
      m = Math.min(m, 1 - q[4] * (1 - sm(d / edge)) * 0.95);
    }
    return m;
  }
  // each returns [x, y, brightness 0..1] in screen fractions
  var SCENE = [
    function (p, i, t) {                                        // a current, gathering into a stream
      var u = frac(p.a + t * 0.035 * p.v), k = 1 - sm(u * 0.9), l = (p.b - 0.5);
      return [u * 1.16 - 0.08, 0.52 + l * (0.12 + k * 0.95) + Math.sin(u * 5 + p.c * 6 + t * 0.35) * 0.05 * k, 0.35 + 0.5 * u];
    },
    function (p, i, t) {                                        // a signal
      var u = frac(p.a + t * 0.02 * p.v), row = Math.floor(p.b * 9) / 9 - 0.44;
      var w = Math.sin(u * TAU * 2 - t * 0.7 + row * 1.5) * 0.17 + Math.sin(u * TAU * 5 - t * 1.1) * 0.05;
      return [u * 1.1 - 0.05, 0.47 + row * 0.42 + w * (1 - Math.abs(row)), row > -0.02 && row < 0.1 ? 1 : 0.3];
    },
    function (p, i, t) {                                        // belts and turns
      var lane = Math.floor(p.b * 11), u = frac(p.a + t * 0.05 * (0.8 + (lane % 3) * 0.2)), y = (lane + 0.5) / 11, turn = 0.3 + (lane % 4) * 0.13;
      var step = (lane % 2 ? 1 : -1) / 11, q = sm((u - turn) / 0.05);
      return [u * 1.1 - 0.05, y + step * q, 0.35 + (lane % 5 === 2 ? 0.6 : 0)];
    },
    function (p, i, t) {                                        // rows and columns, all accounted for
      var c = 34, n = Math.ceil(N / c), x = i % c, y = Math.floor(i / c), z = Math.sin(t * 0.9 + x * 0.35 + y * 0.6);
      return [(x + 0.5) / c, (y + 0.5) / n * 0.7 + z * 0.004, 0.28 + 0.55 * Math.max(0, z)];
    },
    function (p, i, t) {                                        // layers firing into the next
      var L = 6, e = frac(p.a + t * 0.045 * p.v) * (L - 1), l = Math.floor(e), f = sm(e - l), nd = function (l, h) { var m = [9, 7, 6, 5, 3, 1][l]; return 0.5 + ((Math.floor(h * m) + 0.5) / m - 0.5) * 0.86; };
      return [0.05 + (l + (e - l)) / (L - 1) * 0.9, nd(l, frac(p.b * 7.3 + l * 0.37)) * (1 - f) + nd(l + 1, frac(p.b * 7.3 + (l + 1) * 0.37)) * f, 0.3 + 0.6 * (1 - Math.abs(f - 0.5) * 2 < 0.25 ? 1 : 0.2)];
    },
    function (p, i, t) {                                        // one line becomes many
      var u = frac(p.a + t * 0.04 * p.v), y = 0.5, k, h = p.b, w = 0.3;
      for (k = 0; k < 4; k++) { var b = frac(h * Math.pow(2, k)) < 0.5 ? -1 : 1; y += b * w * sm((u - 0.12 - k * 0.2) / 0.2) * 0.78; w *= 0.52; }
      return [u * 1.08 - 0.04, y, 0.4 + 0.4 * (1 - u)];
    },
    function (p, i, t) {                                        // three routes, one lit
      var u = frac(p.a + t * 0.045 * p.v), k = p.b < 0.6 ? 0 : p.b < 0.8 ? -1 : 1, s = sm((u - 0.2) / 0.55);
      return [u * 1.08 - 0.04, 0.5 + k * s * 0.34 + (p.c - 0.5) * (k ? 0.012 : 0.03), k ? 0.32 : 0.95];
    },
    function (p, i, t) {                                        // at rest: a horizon
      var x = frac(p.a + t * 0.004 * p.v), d = Math.pow(p.b, 3), y = 0.7 + Math.pow(x - 0.62, 2) * 0.45;
      return [x, y - d * 0.42 + Math.sin(t * 0.5 + p.c * 9) * 0.006 * (1 + d * 6), 0.85 - d * 0.6];
    }
  ];
  window.homeFlow = function (s, dt) {
    if (cv.offsetParent === null && getComputedStyle(cv).display === 'none') return;
    if (reduce) { if (Math.abs(s - last) < 0.02) return; T = 8; } else T += Math.min(50, dt) / 1000;
    // a slow machine gets fewer lights instead of a slow page
    slow += dt > 26 ? 1 : slow > 0 ? -1 : 0;
    if (slow > 24 && N > 450) { N = Math.round(N * 0.72); slow = 0; if (N < 1000 && dpr > 1) { dpr = 1; fit(); } }
    var jump = Math.abs(s - last) > 0.5 || reduce; last = s;
    if (jump || beat++ % 4 === 0) readCopy();
    var k = Math.max(0, Math.min(7, Math.floor(s))), f = sm((s - k - 0.18) / 0.64), A = SCENE[k], B = SCENE[Math.min(7, k + 1)];
    // wiped clean every frame, so no haze builds up; each light draws its own tail
    var tail = 16 / Math.max(8, Math.min(50, dt || 16));
    cx.globalCompositeOperation = 'source-over'; cx.globalAlpha = 1; cx.fillStyle = glow; cx.fillRect(0, 0, W, H);
    cx.globalCompositeOperation = 'lighter'; cx.lineCap = 'round';
    for (var i = 0; i < N; i++) {
      var p = P[i], a = A(p, i, T), x = a[0], y = a[1], l = a[2];
      if (f > 0) { var b = B(p, i, T); x += (b[0] - x) * f; y += (b[1] - y) * f; l += (b[2] - l) * f; }
      x *= W; y *= H; var dx = p.x === null ? 0 : x - p.x, dy = p.x === null ? 0 : y - p.y;
      if (Math.abs(dx) > W * 0.3 || jump) dx = dy = 0;
      var m = hush(x, y); if (m < 0.06) { p.x = x; p.y = y; continue; }
      cx.globalAlpha = Math.min(1, l * (0.75 + p.c * 0.7)) * m; cx.strokeStyle = l > 0.7 ? '#DCE8FF' : p.c > 0.5 ? '#8DB4FF' : '#4F7FF0'; cx.lineWidth = 1.2 + p.c * 1.9 + (l > 0.7 ? 0.9 : 0);
      var g = cx.globalAlpha, w = cx.lineWidth; dx *= tail; dy *= tail;
      cx.globalAlpha = g * 0.3; cx.lineWidth = w * 0.7; cx.beginPath(); cx.moveTo(x - dx * 13 - 0.1, y - dy * 13); cx.lineTo(x - dx * 4, y - dy * 4); cx.stroke();
      cx.globalAlpha = g; cx.lineWidth = w; cx.beginPath(); cx.moveTo(x - dx * 4 - 0.1, y - dy * 4); cx.lineTo(x, y); cx.stroke();
      p.x = x; p.y = y;
    }
    cx.globalAlpha = 1;
  };
  size(); addEventListener('resize', size);
})();
