/* home.js: the pipe down the page.
   - the hero's skills fall into order, then pour into the pipe
   - each leg of pipe is measured from the machines it joins, and the packet
     rides it with the scroll
   - a machine switches on when the packet reaches it */
(function () {
  'use strict';
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var clamp = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
  var NS = 'http://www.w3.org/2000/svg';

  function press(list, on) { list.forEach(function (b) { b.setAttribute('aria-pressed', String(on(b))); }); }
  $$('[data-ask]').forEach(function (b, i) {
    b.addEventListener('click', function () { press($$('[data-ask]'), function (o) { return o === b; }); $$('[data-answer]').forEach(function (a, k) { a.hidden = k !== i; }); });
  });
  $$('[data-tag]').forEach(function (b) {
    b.addEventListener('click', function () {
      var t = b.dataset.tag, c = 0;
      press($$('[data-tag]'), function (o) { return o === b; });
      $$('.brief').forEach(function (p) { p.hidden = !!t && p.dataset.tags.split(' ').indexOf(t) < 0; if (!p.hidden) c++; });
      $('[data-shown]').textContent = c + (c === 1 ? ' project shown' : ' projects shown');
      place();
    });
  });

  // ---- hero: loose skills fall into order, then pour into the pipe -----------------
  var hero = $('.hero'), stage = $('.hero__stage'), mouth = $('.hero__mouth'), mx = 0, born = null;
  var words = $$('.w').map(function (el, i) { var r = function (k) { var v = Math.sin((i + 1) * k) * 9999; return v - Math.floor(v); }; return { el: el, a: r(12.9), b: r(78.2), c: r(37.7) }; });
  function drawHero(settle) {
    var p = reduce ? 0 : clamp(scrollY / Math.max(1, hero.offsetHeight - innerHeight)), a = settle === undefined ? 1 : settle, e = Math.pow(1 - a, 3);
    var H = stage.clientHeight, n = words.length;
    words.forEach(function (w, i) {
      var t = clamp((p - (1 - i / n) * 0.5 - w.a * 0.08) / 0.38), x = (w.b - 0.5) * 420 * e, y = (w.c - 0.5) * 460 * e;
      x += (mx - w.x) * Math.pow(t, 0.8); y += (H - 40 - w.y) * t * t;
      var s = 1 - 0.75 * t, f = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) rotate(' + ((w.a - 0.5) * 70 * e).toFixed(1) + 'deg) scale(' + s.toFixed(3) + ')', o = t > 0.88 ? ((1 - t) / 0.12).toFixed(2) : '1';
      if (w.f !== f) { w.el.style.transform = f; w.f = f; } if (w.o !== o) { w.el.style.opacity = o; w.o = o; }
    });
    $$('.hero__words h2').forEach(function (h, i) { var o = String(1 - clamp((p - 0.42 + i * 0.12) / 0.2)); if (h._o !== o) { h.style.opacity = o; h._o = o; } });
  }

  // ---- the pipe ------------------------------------------------------------------
  var machines = $$('[data-machine]'), legs = $$('[data-leg]').map(function (el) {
    var svg = $('svg', el), base = document.createElementNS(NS, 'path'), flow = document.createElementNS(NS, 'path');
    flow.setAttribute('class', 'flow'); svg.appendChild(base); svg.appendChild(flow);
    return { el: el, base: base, flow: flow, pk: $('.packet', el), p: -1 };
  });
  function mid(el) { var b = el.getBoundingClientRect(); return b.left + b.width / 2; }
  function measure() {
    if (!legs) return;
    legs.forEach(function (L, i) {
      var h = L.el.offsetHeight, last = !machines[i], a = i ? mid(machines[i - 1]) : mid(machines[0]), b = last ? a : mid(machines[i]), m = h / 2, r = Math.min(48, Math.abs(b - a) / 2, m - 10), d;
      if (Math.abs(b - a) < 2) d = 'M' + a + ' 0V' + h;
      else { var s = b > a ? 1 : -1; d = 'M' + a + ' 0V' + (m - r) + 'Q' + a + ' ' + m + ' ' + (a + s * r) + ' ' + m + 'H' + (b - s * r) + 'Q' + b + ' ' + m + ' ' + b + ' ' + (m + r) + 'V' + h; }
      L.base.setAttribute('d', d); L.flow.setAttribute('d', d); L.len = L.flow.getTotalLength(); L.flow.style.strokeDasharray = L.len + ' ' + (L.len + 20); L.w = L.pk.offsetWidth; L.p = -1;
    });
    place();
  }
  var links = $$('.bar__nav a'), targets = links.map(function (a) { return $(a.hash); });
  function place() {
    var line = innerHeight * 0.62;
    legs.forEach(function (L, i) {
      var b = L.el.getBoundingClientRect(), p = clamp((line - b.top) / b.height);
      if (machines[i]) machines[i].classList.toggle('is-on', p > 0.96);
      if (p === L.p) return; L.p = p;
      L.flow.style.strokeDashoffset = L.len * (1 - p); L.flow.style.opacity = p > 0 ? 1 : 0;
      var q = L.flow.getPointAtLength(L.len * p), x = Math.max(12, Math.min(innerWidth - L.w - 12, q.x - L.w / 2));
      L.pk.style.transform = 'translate(' + x + 'px,' + (q.y - 16) + 'px)'; L.pk.style.opacity = p > 0.03 && p < 0.97 ? 1 : 0;
    });
    var cur = -1; targets.forEach(function (t, i) { if (t.getBoundingClientRect().top < innerHeight * 0.5) cur = i; });
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) cur = targets.length - 1;
    links.forEach(function (a, i) { a.classList.toggle('is-past', i <= cur); if (i === cur) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
  }
  function layout() {
    mx = mid(machines[0]); mouth.style.left = mx + 'px';
    var top = stage.getBoundingClientRect();
    words.forEach(function (w) { w.el.style.transform = 'none'; w.f = ''; });
    words.forEach(function (w) { var b = w.el.getBoundingClientRect(); w.x = b.left + b.width / 2 - top.left; w.y = b.top + b.height / 2 - top.top; });
    measure(); drawHero(born || reduce ? undefined : 0);
  }
  var due = false;
  addEventListener('scroll', function () {
    if (due) return; due = true;
    requestAnimationFrame(function () { due = false; place(); if (born === true && scrollY < hero.offsetHeight) drawHero(); });
  }, { passive: true });
  if (window.ResizeObserver) new ResizeObserver(function () { layout(); }).observe($('main'));
  addEventListener('resize', layout);
  layout();
  if (reduce) born = true;
  else requestAnimationFrame(function go(t) { if (!born) born = t; var a = clamp((t - born) / 1300); if (a < 1 && scrollY < innerHeight) { drawHero(a); requestAnimationFrame(go); } else { born = true; drawHero(); } });
  if (document.fonts) document.fonts.ready.then(layout);
})();
