/* mc-chronicle: the Flow Chronicle chart (Flow Analytics tab).
   Colour always means direction (green = net buying, red = net selling); FII, DII and Combined are told apart by
   position, one lane each on a shared ₹ scale. Colours are resolved to literals because the PNG exporter
   rasterises SVG without the page's CSS variables.
   MCChronicle.render(host, { mode, rows, fmt, onSelect }) — rows oldest → newest:
   { label, short, fn, dn, dim, gap }  dim: outside the active quick filter · gap: archive hole before this row */
(function (root) {
  'use strict';

  function signal(r, daily) {
    var f = r.fn, d = r.dn, cover = f < 0 && d > 0 ? d / -f : null, x = cover == null ? '' : cover.toFixed(cover >= 10 ? 0 : 1) + '×';
    if (daily && f < -8000 && d > 8000) return { word: 'Extreme divergence', why: 'Heavy FII selling met by heavy DII buying (' + x + ' covered).' };
    if (f < 0 && d > 0) return cover >= 1
      ? { word: 'DII absorption', why: 'DIIs bought ' + x + ' what FIIs sold, so combined flow stayed positive.' }
      : { word: 'Partly absorbed', why: 'DIIs covered ' + Math.round(cover * 100) + '% of the FII selling.' };
    if (daily && f < -5000) return { word: 'FII bloodbath', why: 'FII selling beyond ₹5,000 Cr with no DII support.' };
    if (f > 0 && d > 0) return { word: 'Both buying', why: 'Foreign and domestic institutions added together.' };
    if (f < 0 && d < 0) return { word: 'Both selling', why: 'No institutional side was absorbing supply.' };
    if (f > 0 && d < 0) return f + d >= 0
      ? { word: 'FII-led buying', why: 'FII buying outweighed DII selling.' }
      : { word: 'DII-led selling', why: 'DII selling outweighed FII buying.' };
    return { word: 'Balanced', why: 'No clear side.' };
  }

  // How the FII direction compares with the periods before it: "3rd month of selling", "flipped to buying"
  function trend(rows, i, unit) {
    var s = Math.sign(rows[i].fn), n = 1;
    if (!s) return '';
    for (var j = i - 1; j >= 0 && Math.sign(rows[j].fn) === s && !rows[j + 1].gap; j--) n++;
    var w = s > 0 ? 'buying' : 'selling';
    if (n === 1) return i > 0 && !rows[i].gap && Math.sign(rows[i - 1].fn) === -s ? 'FIIs flipped to ' + w + ' from the previous ' + unit + '.' : '';
    return n + ' ' + unit + 's of FII ' + w + ' in a row.';
  }

  /* Calendar-year net flows in the cash market, ₹ Cr: the same exchange provisional series as the daily table.
     NSDL's FPI totals are a different measure (they add IPOs and other primary-market buying): never mix them in here.
     Checked 23-Dec-2026 against Trendlyne, Quantsapp and the Marketcalls daily series. 2013 is left out because those
     sources disagree by about ₹14,000 Cr. */
  var PAST_YEARS = [
    { y: '2025', fn: -306419, dn: 788184 }, { y: '2024', fn: -302435, dn: 526545 }, { y: '2023', fn: -16325, dn: 181482 },
    { y: '2022', fn: -278429, dn: 275726 }, { y: '2021', fn: -91626, dn: 94846 }, { y: '2020', fn: 65246, dn: -35663 },
    { y: '2019', fn: 39881, dn: 42257 }, { y: '2018', fn: -73212, dn: 109662 }, { y: '2017', fn: -44109, dn: 90738 },
    { y: '2016', fn: -10582, dn: 35363 }, { y: '2015', fn: -20374, dn: 67587 }, { y: '2014', fn: 67423, dn: -28557 }
  ];
  /* rows: sessions oldest → newest ({ dt, fn, dn }). Every year they cover from its start is summed; the newest is
     marked '*' (in progress). A year they only partly cover comes from PAST_YEARS or is left out. */
  function annual(rows) {
    var years = {};
    rows.forEach(function (r) { var k = r.dt.getFullYear(), t = years[k] = years[k] || { fn: 0, dn: 0 }; t.fn += r.fn; t.dn += r.dn; });
    if (rows.length) {
      var o = rows[0].dt;
      if (o.getMonth() > 0 || o.getDate() > 3) delete years[o.getFullYear()];
    }
    var latest = rows.length ? rows[rows.length - 1].dt.getFullYear() : null;
    return Object.keys(years).map(function (k) { return { y: k + (+k === latest ? '*' : ''), fn: Math.round(years[k].fn), dn: Math.round(years[k].dn) }; })
      .concat(PAST_YEARS.filter(function (p) { return !years[p.y]; }))
      .sort(function (a, b) { return parseInt(b.y, 10) - parseInt(a.y, 10); });
  }

  function niceStep(range) {
    var raw = range / 4, p = Math.pow(10, Math.floor(Math.log10(raw))), m = raw / p;
    return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p;
  }
  function axisFmt(v) {
    if (!v) return '0';
    var a = Math.abs(v), s = v < 0 ? '−' : '+';
    return s + (a >= 1e5 ? (a / 1e5).toFixed(a % 1e5 ? 1 : 0) + 'L' : a >= 1000 ? (a / 1000).toFixed(a % 1000 ? 1 : 0) + 'k' : a);
  }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
  function colours() {
    var cs = getComputedStyle(document.documentElement), v = function (n) { return cs.getPropertyValue(n).trim(); };
    return { up: v('--os-bull'), down: v('--os-bear'), text: v('--t1'), fii: v('--fii'), dii: v('--dii'), mute: v('--t3'), faint: v('--t4'), line: v('--os-hairline'), zero: v('--os-hairline-strong') };
  }

  function lanes(rows, W, c) {
    var small = W < 560, L = 46, R = 6, top = 22, laneH = small ? 84 : 104, gapH = 24, axisH = 22;
    var ext = [0, 0];
    rows.forEach(function (r) { [r.fn, r.dn, r.fn + r.dn].forEach(function (v) { ext[0] = Math.min(ext[0], v); ext[1] = Math.max(ext[1], v); }); });
    var span = (ext[1] - ext[0]) || 1, step = niceStep(span), sx = (W - L - R) / rows.length;
    var bw = Math.max(1, Math.min(34, sx * (sx > 5 ? .7 : .84))), H = top + 3 * laneH + 2 * gapH + axisH;
    var out = [], name = ['FII / FPI', 'DII', 'Combined'], get = [function (r) { return r.fn; }, function (r) { return r.dn; }, function (r) { return r.fn + r.dn; }];
    for (var k = 0; k < 3; k++) {
      var y0 = top + k * (laneH + gapH), Y = function (v) { return y0 + (ext[1] - v) / span * laneH; };
      out.push('<text x="0" y="' + (y0 - 8) + '" fill="' + [c.fii, c.dii, c.text][k] + '" font-size="12" font-weight="700">' + name[k] + '</text>');
      for (var t = Math.ceil(ext[0] / step) * step; t <= ext[1]; t += step) {
        t = Math.round(t);
        out.push('<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(t) + '" y2="' + Y(t) + '" stroke="' + (t ? c.line : c.zero) + '"/>');
        if (!small || t === 0 || Math.abs(t) >= step * 2 || span / step < 3) out.push('<text x="' + (L - 7) + '" y="' + (Y(t) + 3.5) + '" fill="' + c.faint + '" font-size="10" text-anchor="end">' + axisFmt(t) + '</text>');
      }
      rows.forEach(function (r, i) {
        var v = get[k](r), h = Math.max(v ? 1 : 0, Math.abs(v) / span * laneH), x = L + sx * i + (sx - bw) / 2;
        out.push('<rect data-i="' + i + '" x="' + x.toFixed(1) + '" y="' + (v >= 0 ? Y(0) - h : Y(0)).toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + h.toFixed(1) + '" rx="' + Math.min(3, bw / 3, h / 2).toFixed(1) + '" fill="' + (v >= 0 ? c.up : c.down) + '" opacity="' + (r.dim ? .2 : 1) + '"/>');
      });
    }
    var bottom = H - axisH;
    rows.forEach(function (r, i) {
      if (r.gap) out.push('<line x1="' + (L + sx * i) + '" x2="' + (L + sx * i) + '" y1="' + top + '" y2="' + bottom + '" stroke="' + c.faint + '" stroke-dasharray="2 4"/>');
    });
    var every = Math.max(1, Math.ceil(62 / sx));
    for (var i = rows.length - 1; i >= 0; i -= every) {
      var tx = L + sx * (i + .5);
      if (tx < L + 14) break;
      var end = tx > W - 24;
      out.push('<text x="' + (end ? W - R : tx) + '" y="' + (H - 4) + '" fill="' + c.mute + '" font-size="10.5" text-anchor="' + (end ? 'end' : 'middle') + '">' + esc(rows[i].short || rows[i].label) + '</text>');
    }
    return { svg: '<svg width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true" font-family="Inter, system-ui, sans-serif">'
      + '<rect class="fc-cur" x="0" y="' + (top - 4) + '" width="' + Math.max(3, sx).toFixed(1) + '" height="' + (bottom - top + 8) + '" fill="' + c.text + '" opacity=".1" rx="3"/>' + out.join('') + '</svg>', L: L, sx: sx };
  }

  // Annual: one row per year, bars diverging from a centre axis (selling left, buying right)
  function years(rows, fmt) {
    var max = Math.max.apply(null, rows.map(function (r) { return Math.max(Math.abs(r.fn), Math.abs(r.dn)); })) || 1;
    var bar = function (n, v) {
      var w = Math.abs(v) / max * 50;
      return '<span class="fc-yb"><b>' + n + '</b><span class="fc-yt"><i class="' + (v >= 0 ? 'up' : 'down') + '" style="width:' + w.toFixed(2) + '%;' + (v >= 0 ? 'left:50%' : 'right:50%') + '"></i></span><em class="' + (v >= 0 ? 't-green' : 't-red') + '">' + fmt(v) + '</em></span>';
    };
    return '<div class="fc-yhead" aria-hidden="true"><span>Net selling</span><span>Net buying</span></div>' + rows.map(function (r, i) {
      return '<button type="button" class="fc-year" data-i="' + i + '"><strong>' + esc(r.label) + '</strong><span class="fc-ybars">' + bar('FII', r.fn) + bar('DII', r.dn) + '</span></button>';
    }).reverse().join('');
  }

  function render(host, opt) {
    var rows = opt.rows, annual = opt.mode === 'annual';
    if (host._fcRO) { host._fcRO.disconnect(); host._fcRO = null; }
    host.onpointermove = host.onpointerleave = host.onclick = host.onkeydown = null;
    if (!rows.length) { host.innerHTML = '<p class="fc-empty">No sessions in this range.</p>'; opt.onSelect(null); return; }
    var pinned = rows.length - 1;
    while (pinned > 0 && rows[pinned].dim) pinned--; // open on the newest session the filter kept
    if (rows[pinned].dim) pinned = rows.length - 1;
    var geo = null, lastW = 0;
    var show = function (i, live) {
      if (annual) host.querySelectorAll('.fc-year').forEach(function (b) { var on = +b.dataset.i === i; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
      else if (geo) host.querySelector('.fc-cur').setAttribute('x', (geo.L + geo.sx * (i + .5) - Math.max(3, geo.sx) / 2).toFixed(1));
      opt.onSelect(i, live);
    };
    if (annual) {
      host.removeAttribute('tabindex');
      host.innerHTML = '<div class="fc-years">' + years(rows, opt.fmt) + '</div>';
      host.onclick = function (e) { var b = e.target.closest('.fc-year'); if (b) { pinned = +b.dataset.i; show(pinned, true); } };
      show(pinned); return;
    }
    var draw = function () {
      var W = Math.floor(host.clientWidth);
      if (!W || W === lastW) return;
      lastW = W; geo = lanes(rows, W, colours()); host.innerHTML = geo.svg; show(pinned);
    };
    var at = function (e) {
      var b = host.getBoundingClientRect(), x = (e.clientX - b.left) * (host.clientWidth / b.width);
      return Math.max(0, Math.min(rows.length - 1, Math.floor((x - geo.L) / geo.sx)));
    };
    host.tabIndex = 0;
    host.onpointermove = function (e) { if (geo && e.pointerType === 'mouse') show(at(e)); };
    host.onpointerleave = function () { if (geo) show(pinned); };
    host.onclick = function (e) { if (geo) { pinned = at(e); show(pinned); } };
    host.onkeydown = function (e) {
      var d = { ArrowLeft: -1, ArrowRight: 1, Home: -Infinity, End: Infinity }[e.key];
      if (!d) return;
      e.preventDefault(); pinned = Math.max(0, Math.min(rows.length - 1, pinned + d)); show(pinned, true);
    };
    draw();
    // The tab is display:none until opened, so the first real width arrives through the observer
    if (root.ResizeObserver) { host._fcRO = new ResizeObserver(draw); host._fcRO.observe(host); }
  }

  var api = { render: render, signal: signal, trend: trend, axis: axisFmt, annual: annual };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.MCChronicle = api;
})(typeof window !== 'undefined' ? window : globalThis);
