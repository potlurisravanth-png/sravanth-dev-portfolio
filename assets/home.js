/* home.js: one record, followed down the page.
   - the hero's dots settle into Alabama, then pour into the pipe
   - each leg of pipe is measured from the machines it joins, and the packet
     rides it with the scroll
   - a machine switches on when the packet reaches it
   Every figure comes from home-data.js; nothing is made up here. */
(function () {
  'use strict';
  var R = window.RECORDS, D = window.DOTS, reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var clamp = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; }, n = function (v) { return v.toLocaleString('en-US'); };
  var me = 0, broken = false, by = 'now', ask = 0;
  var NS = 'http://www.w3.org/2000/svg';

  // ---- what each machine shows ------------------------------------------------
  function put(k, v) { $$('[data-rec="' + k + '"]').forEach(function (e) { e.textContent = v; }); }
  function change(r) { var c = (r.v[2] / r.v[0] - 1) * 100; return (c < 0 ? '−' : '+') + Math.abs(c).toFixed(1) + '%'; }
  function press(list, on) { list.forEach(function (b) { b.setAttribute('aria-pressed', String(on(b))); }); }

  function fill() {
    var r = R[me], now = r.v[2], lat = broken ? 3.354599 : r.lat, val = broken ? -12 : now;
    put('now', n(now)); put('name', r.name); put('pid', r.station); put('ll', r.lat.toFixed(3) + ', ' + r.lng.toFixed(3));
    put('change', change(r)); put('rank', r.rank === 1 ? 'Busiest' : '#' + r.rank);
    var raw = $('[data-raw]'); raw.textContent = '';
    var parts = ['{"attributes":{"Station":"' + r.station + '","YearAADT":2025,', '"AADT":' + now, ',"TADT":' + r.truck + ',"Description":"' + r.road + '"},"geometry":{"x":' + r.lng + ',"y":' + r.lat + '}}'];
    parts.forEach(function (t, i) { var e = i === 1 ? document.createElement('mark') : document.createTextNode(t); if (i === 1) e.textContent = t; raw.appendChild(e); });

    var vals = { range: n(val), place: lat.toFixed(2) + ', ' + r.lng.toFixed(2), year: '2025', past: 'Yes' };
    $$('[data-check]').forEach(function (li) {
      var k = li.dataset.check, bad = broken && (k === 'range' || k === 'place');
      li.classList.toggle('is-bad', bad); $('b', li).textContent = vals[k];
    });
    var v = $('[data-verdict]'); v.classList.toggle('is-held', broken);
    v.textContent = broken ? 'Held back. Two checks failed, so the last good data stays in place.' : 'All four passed. ' + r.name + ' moves on.';
    var bb = $('[data-break]'); bb.setAttribute('aria-pressed', String(broken)); bb.textContent = broken ? 'Put the good one back' : 'Send a broken record';

    $('[data-rows]').innerHTML = r.v.map(function (c, i) { return '<tr><td>' + r.station + '</td><td>' + (2023 + i) + '</td><td>' + n(c) + '</td></tr>'; }).join('');

    var get = function (q) { return by === 'now' ? q.v[2] : q.truck; }, top = Math.max.apply(0, R.map(get));
    $$('.bar-row').forEach(function (row, i) {
      var q = R[i]; row.classList.toggle('is-me', i === me);
      row.style.setProperty('--v', get(q) / top); $('b', row).textContent = by === 'now' ? n(q.v[2]) : q.truck.toFixed(1) + '%';
    });
    press($$('[data-by]'), function (b) { return b.dataset.by === by; });

    var grew = r.v[2] - r.v[0];
    $('[data-call]').textContent = 'traffic_near(lat=' + r.lat + ', lng=' + r.lng + ')';
    $('[data-got]').textContent = ask === 0 ? 'vehicles_per_day: ' + now : ask === 1 ? 'vehicles_per_day: ' + now + ', two_years_before: ' + r.v[0] : 'vehicles_per_day: ' + now + ', truck_percent: ' + r.truck;
    $('[data-answer]').textContent = ask === 0 ? (r.rank === 1 ? 'Very. About ' + n(now) + ' vehicles a day pass this point in Birmingham, the highest count in Alabama.' : 'About ' + n(now) + ' vehicles a day pass this point in ' + r.name + '. It ranks ' + r.rank + ' among 22,054 counts in Alabama.')
      : ask === 1 ? (Math.abs(grew / r.v[0]) < 0.01 ? 'Not really. ' : grew > 0 ? 'Yes. ' : 'No. ') + 'It went from ' + n(r.v[0]) + ' vehicles a day in 2023 to ' + n(now) + ' in 2025, a change of ' + change(r) + '.'
      : 'About ' + n(Math.round(now * r.truck / 100 / 100) * 100) + ' a day. Trucks are ' + r.truck.toFixed(1) + '% of the traffic here.';
    press($$('[data-ask]'), function (b) { return +b.dataset.ask === ask; });
    press($$('.picks button'), function (b) { return +b.dataset.i === me; });
    drawHero(); measure();
  }
  R.forEach(function (r, i) {
    var b = document.createElement('button'); b.type = 'button'; b.dataset.i = i; b.textContent = r.name;
    b.addEventListener('click', function () { me = i; broken = false; fill(); }); $('.picks').appendChild(b);
    var row = document.createElement('div'); row.className = 'bar-row'; row.innerHTML = '<span></span><i></i><b></b>'; row.firstChild.textContent = r.name; $('[data-bars]').appendChild(row);
  });
  $('[data-break]').addEventListener('click', function () { broken = !broken; fill(); });
  $$('[data-by]').forEach(function (b) { b.addEventListener('click', function () { by = b.dataset.by; fill(); }); });
  $$('[data-ask]').forEach(function (b) { b.addEventListener('click', function () { ask = +b.dataset.ask; fill(); }); });
  $$('[data-tag]').forEach(function (b) {
    b.addEventListener('click', function () {
      var t = b.dataset.tag, c = 0;
      press($$('[data-tag]'), function (o) { return o === b; });
      $$('.brief').forEach(function (p) { p.hidden = !!t && p.dataset.tags.split(' ').indexOf(t) < 0; if (!p.hidden) c++; });
      $('[data-shown]').textContent = c + (c === 1 ? ' project shown' : ' projects shown');
      place();
    });
  });

  // ---- hero: raw scatter, then Alabama, then into the pipe ----------------------
  var hero = $('.hero'), stage = $('.hero__stage'), cv = $('.hero__dots'), cx = cv.getContext('2d'), mouth = $('.hero__mouth');
  var W = 0, H = 0, N = D.length / 3, born = null, lastP = -1, mx = 0;
  var rnd = new Float32Array(N * 2); for (var i = 0, s = 7; i < N * 2; i++) { s = (s * 16807) % 2147483647; rnd[i] = s / 2147483647; }
  function drawHero(settle) {
    if (!W) return;
    var p = reduce ? 0 : clamp(scrollY / Math.max(1, hero.offsetHeight - innerHeight)); lastP = p;
    var a = settle === undefined ? 1 : settle, small = W < 861;
    var mh = small ? H * 0.42 : H * 0.8, mw = mh * 0.633, ox = small ? (W - mw) / 2 : mx - mw / 2, oy = small ? H - mh - 60 : 64 + (H - 64 - 70 - mh) / 2;
    ox = Math.min(ox, W - mw - 20);
    var ty = H - 58, k = mh / 1000, r = R[me];
    cx.clearRect(0, 0, W, H);
    function at(x, y, i) {
      var X = ox + x * k, Y = oy + y * k;
      if (a < 1) { var e = 1 - Math.pow(1 - a, 3); X += (rnd[i * 2] * W - X) * (1 - e); Y += (rnd[i * 2 + 1] * H - Y) * (1 - e); }
      var t = clamp((p - (1 - y / 1000) * 0.45 - rnd[i * 2] * 0.12) / 0.36);
      if (t > 0) { X += (mx + (rnd[i * 2 + 1] - 0.5) * 16 - X) * Math.pow(t, 0.8); Y += (ty + 70 * t - Y) * t * t; }
      return [X, Y, t];
    }
    cx.fillStyle = '#0F1D30';
    for (var g = 0; g < 2; g++) {
      cx.globalAlpha = g ? 0.85 : 0.42;
      for (var i = 0; i < N; i++) {
        var sz = D[i * 3 + 2]; if ((sz > 3) !== !!g) continue;
        var q = at(D[i * 3], D[i * 3 + 1], i); if (q[2] >= 1) continue;
        var d = (small ? 0.9 : 1.2) + sz * (small ? 0.16 : 0.24); cx.fillRect(q[0] - d / 2, q[1] - d / 2, d, d);
      }
    }
    cx.globalAlpha = 1;
    var z = at(r.x, r.y, 0), px = p > 0.02 ? z[0] : ox + r.x * k, py = p > 0.02 ? z[1] : oy + r.y * k;
    if (a === 1 && z[2] < 1) {
      cx.fillStyle = cx.strokeStyle = '#1F4FD8'; cx.lineWidth = 2;
      cx.beginPath(); cx.arc(px, py, 6, 0, 7); cx.fill(); cx.beginPath(); cx.arc(px, py, 13, 0, 7); cx.stroke();
      if (p < 0.12) {
        cx.font = '600 15px Geist, sans-serif'; var t = r.name + ', ' + n(r.v[2]) + ' a day', w = cx.measureText(t).width, lx = Math.min(px + 20, W - w - 22);
        cx.fillRect(lx, py - 15, w + 18, 30); cx.fillStyle = '#FFFFFF'; cx.fillText(t, lx + 9, py + 5);
      }
    }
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
  var vw = 0;
  function layout() {
    var dpr = Math.min(2, devicePixelRatio || 1); W = stage.clientWidth; H = stage.clientHeight; vw = innerWidth;
    cv.width = W * dpr; cv.height = H * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    mx = mid(machines[0]); mouth.style.left = mx + 'px';
    measure(); if (!born || reduce) drawHero(born ? undefined : reduce ? 1 : 0); else drawHero();
  }
  var due = false;
  addEventListener('scroll', function () {
    if (due) return; due = true;
    requestAnimationFrame(function () { due = false; place(); if (born === true && scrollY < hero.offsetHeight) drawHero(); });
  }, { passive: true });
  if (window.ResizeObserver) new ResizeObserver(function () { layout(); }).observe($('main'));
  addEventListener('resize', layout);
  fill(); layout();
  if (reduce) born = true;
  else requestAnimationFrame(function go(t) { if (!born) born = t; var a = clamp((t - born) / 1300); if (a < 1 && scrollY < innerHeight) { drawHero(a); requestAnimationFrame(go); } else { born = true; drawHero(); } });
  if (document.fonts) document.fonts.ready.then(layout);
})();
