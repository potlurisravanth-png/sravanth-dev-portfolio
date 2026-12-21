/* pipe.js: the walkthrough on every project page.
   Pipe({ n, dot, aspect, tones, mark }) draws the project's own data as dots,
   pours them into the pipe as the reader scrolls, and runs a packet from one
   machine to the next. A machine switches on when the packet reaches it.
     n        how many dots
     dot(i)   [x, y, size, tone]; x runs 0 to 1000 * aspect, y 0 to 1000
     tones    colour and opacity for each tone
     mark()   optional: { x, y, label } for the one dot being followed */
(function () {
  'use strict';
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, NS = 'http://www.w3.org/2000/svg';
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var clamp = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };

  window.Pipe = function (o) {
    var hero = $('.hero'), stage = $('.hero__stage'), cv = $('.hero__dots'), cx = cv.getContext('2d'), mouth = $('.hero__mouth');
    var W = 0, H = 0, N = o.n, born = null, mx = 0, sunk = -1, P = [], rnd = new Float32Array(N * 2), seed = 7, i;
    for (i = 0; i < N * 2; i++) { seed = (seed * 16807) % 2147483647; rnd[i] = seed / 2147483647; }
    for (i = 0; i < N; i++) P.push(o.dot(i));
    function draw(settle) {
      if (!W) return;
      var p = reduce ? 0 : Math.max(0, sunk), a = settle === undefined ? 1 : settle, small = W < 861;
      var mh = small ? H * 0.38 : Math.min(H * 0.8, W * 0.42 / o.aspect), mw = mh * o.aspect;
      var ox = Math.min(small ? (W - mw) / 2 : mx - mw / 2, W - mw - 20), oy = small ? H - mh - 74 : 64 + (H - 64 - 70 - mh) / 2, ty = H - 58, k = mh / 1000, e = 1 - Math.pow(1 - a, 3);
      cx.clearRect(0, 0, W, H);
      function at(x, y, i) {
        var X = ox + x * k, Y = oy + y * k;
        if (a < 1) { X += (rnd[i * 2] * W - X) * (1 - e); Y += (rnd[i * 2 + 1] * H - Y) * (1 - e); }
        var t = clamp((p - (1 - y / 1000) * 0.45 - rnd[i * 2] * 0.12) / 0.36);
        if (t > 0) { X += (mx + (rnd[i * 2 + 1] - 0.5) * 16 - X) * Math.pow(t, 0.8); Y += (ty + 70 * t - Y) * t * t; }
        return [X, Y, t];
      }
      o.tones.forEach(function (tone, g) {
        cx.fillStyle = tone[0]; cx.globalAlpha = tone[1];
        for (var i = 0; i < N; i++) {
          if (P[i][3] !== g) continue;
          var q = at(P[i][0], P[i][1], i); if (q[2] >= 1) continue;
          var d = P[i][2] * k * 1.38; if (d < 0.9) d = 0.9; cx.fillRect(q[0] - d / 2, q[1] - d / 2, d, d);
        }
      });
      cx.globalAlpha = 1;
      var m = o.mark && a === 1 && o.mark(); if (!m) return;
      var z = at(m.x, m.y, 0); if (z[2] >= 1) return;
      cx.fillStyle = cx.strokeStyle = '#1F4FD8'; cx.lineWidth = 2;
      cx.beginPath(); cx.arc(z[0], z[1], 6, 0, 7); cx.fill(); cx.beginPath(); cx.arc(z[0], z[1], 13, 0, 7); cx.stroke();
      if (p < 0.12) {
        cx.font = '600 15px Geist, sans-serif'; var w = cx.measureText(m.label).width, lx = Math.min(z[0] + 20, W - w - 22);
        cx.fillRect(lx, z[1] - 15, w + 18, 30); cx.fillStyle = '#FFFFFF'; cx.fillText(m.label, lx + 9, z[1] + 5);
      }
    }

    // ---- the pipe
    var machines = $$('[data-machine]'), legs = $$('[data-leg]').map(function (el) {
      var svg = $('svg', el), base = document.createElementNS(NS, 'path'), flow = document.createElementNS(NS, 'path');
      flow.setAttribute('class', 'flow'); svg.appendChild(base); svg.appendChild(flow);
      return { el: el, base: base, flow: flow, pk: $('.packet', el), p: -1 };
    });
    function mid(el) { var b = el.getBoundingClientRect(); return b.left + b.width / 2; }
    function measure() {
      legs.forEach(function (L, i) {
        var h = L.el.offsetHeight, last = !machines[i], a = i ? mid(machines[i - 1]) : mid(machines[0]), b = last ? a : mid(machines[i]), m = h / 2, r = Math.min(48, Math.abs(b - a) / 2, m - 10), d;
        if (Math.abs(b - a) < 2) d = 'M' + a + ' 0V' + h;
        else { var s = b > a ? 1 : -1; d = 'M' + a + ' 0V' + (m - r) + 'Q' + a + ' ' + m + ' ' + (a + s * r) + ' ' + m + 'H' + (b - s * r) + 'Q' + b + ' ' + m + ' ' + b + ' ' + (m + r) + 'V' + h; }
        L.base.setAttribute('d', d); L.flow.setAttribute('d', d); L.len = L.flow.getTotalLength(); L.flow.style.strokeDasharray = L.len + ' ' + (L.len + 20); L.w = L.pk.offsetWidth; L.p = -1;
      });
      place();
    }
    var links = $$('.bar__nav a'), targets = links.map(function (a) { return $(a.hash); });
    // A packet and the pour both have a top speed, so a fast scroll never skips
    // them. Anything already off the screen just finishes.
    var lastT = 0, busy = false;
    function chase(v, goal, secs, dt, cut) {
      if (cut || reduce || v < 0) return goal;
      var top = dt / 1000 / secs, d = (goal - v) * (1 - Math.pow(0.86, dt / 16.7)); d = d > top ? top : d < -top ? -top : d;
      return Math.abs(goal - v) < 0.002 ? goal : (busy = true, v + d);
    }
    function place(now) {
      var dt = now && lastT ? Math.min(60, now - lastT) : 16, line = innerHeight * 0.62; lastT = now || 0; busy = false;
      var pour = clamp(scrollY / Math.max(1, hero.offsetHeight - innerHeight)), was = sunk;
      sunk = chase(sunk, pour, 1.8, dt, !now || scrollY > hero.offsetHeight);
      if (born === true && sunk !== was) draw();
      legs.forEach(function (L, i) {
        var b = L.el.getBoundingClientRect(), goal = clamp((line - b.top) / b.height), p = chase(L.p, goal, 1.3, dt, !now || b.bottom < 0 || b.top > innerHeight);
        if (machines[i]) machines[i].classList.toggle('is-on', p > 0.96);
        if (p === L.p) return; L.p = p;
        L.flow.style.strokeDashoffset = L.len * (1 - p); L.flow.style.opacity = p > 0 ? 1 : 0;
        var q = L.flow.getPointAtLength(L.len * p), x = Math.max(12, Math.min(innerWidth - L.w - 12, q.x - L.w / 2));
        L.pk.style.transform = 'translate(' + x + 'px,' + (q.y - 16) + 'px)'; L.pk.style.opacity = p > 0.03 && p < 0.97 ? 1 : 0;
      });
      var cur = -1; targets.forEach(function (t, i) { if (t.getBoundingClientRect().top < innerHeight * 0.5) cur = i; });
      links.forEach(function (a, i) { a.classList.toggle('is-past', i <= cur); if (i === cur) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    }
    function layout() {
      var dpr = Math.min(2, devicePixelRatio || 1); W = stage.clientWidth; H = stage.clientHeight;
      cv.width = W * dpr; cv.height = H * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0);
      mx = mid(machines[0]); mouth.style.left = mx + 'px';
      measure(); draw(born || reduce ? undefined : 0);
    }
    var due = false;
    function tick(t) { place(t); if (busy) requestAnimationFrame(tick); else { due = false; lastT = 0; } }
    addEventListener('scroll', function () { if (!due) { due = true; requestAnimationFrame(tick); } }, { passive: true });
    if (window.ResizeObserver) new ResizeObserver(layout).observe($('main'));
    addEventListener('resize', layout);
    layout();
    if (reduce) born = true;
    else requestAnimationFrame(function go(t) { if (!born) born = t; var a = clamp((t - born) / 1300); if (a < 1 && scrollY < innerHeight) { draw(a); requestAnimationFrame(go); } else { born = true; draw(); } });
    if (document.fonts) document.fonts.ready.then(layout);
    return { redraw: function () { if (born === true) draw(); measure(); } };
  };
  window.pressed = function (list, on) { list.forEach(function (b) { b.setAttribute('aria-pressed', String(on(b))); }); };
})();
