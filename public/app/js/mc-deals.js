/* mc-deals: renderer for /deals.html. Same endpoint as the dashboard (/api/large-deals).
   Adds filters, search, sortable columns, deal value, summary tiles and incremental rendering on phones. */
(function () {
  'use strict';
  var rows = [], filter = 'all', query = '', asOn = '', unknown = [], shown = 0, PAGE = 60;
  var sort = { key: 'value', dir: 'desc' };
  var $ = function (s) { return document.querySelector(s); };
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function inr(n) { return Number(n || 0).toLocaleString('en-IN'); }
  function cr(n) { n = Number(n || 0) / 1e7; return '₹' + (n >= 100 ? Math.round(n).toLocaleString('en-IN') : n >= 10 ? n.toFixed(1) : n.toFixed(2)) + ' Cr'; }
  function isBuy(d) { return /b/i.test(d.side); }
  function dateKey(s) { var m = /(\d{1,2})-([A-Za-z]{3})-(\d{4})/.exec(String(s || '')); if (!m) return 0; var mon = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 }[m[2].toLowerCase()]; return Date.UTC(+m[3], mon || 0, +m[1]); }

  function visible() {
    var q = query.trim().toUpperCase();
    var list = rows.filter(function (r) { return (filter === 'all' || is(r, filter)) && (!q || r.symbol.toUpperCase().indexOf(q) > -1 || String(r.client || '').toUpperCase().indexOf(q) > -1); });
    var k = sort.key, dir = sort.dir === 'asc' ? 1 : -1;
    list.sort(function (a, b) {
      var x = a[k], y = b[k];
      if (k === 'date') { x = dateKey(a.date); y = dateKey(b.date); }
      if (k === 'side') { x = isBuy(a) ? 1 : 0; y = isBuy(b) ? 1 : 0; }
      if (typeof x === 'string') return x.localeCompare(y) * dir;
      return ((x || 0) - (y || 0)) * dir;
    });
    return list;
  }
  function rowHtml(d) {
    var buy = isBuy(d);
    return '<tr><td class="dt">' + esc(d.date || asOn || '—') + '</td><td><span class="os-tag ' + (d.type === 'Block' ? 'block' : 'bulk') + '">' + (d.both ? 'Bulk + Block' : d.type) + '</span></td>' +
      '<td class="sym"><a class="mc-sym" href="https://www.tradingview.com/chart/?symbol=NSE%3A' + encodeURIComponent(d.symbol) + '" target="_blank" rel="noopener" title="Open ' + esc(d.symbol) + ' on TradingView">' + esc(d.symbol) + '</a></td><td class="cli" title="' + esc(d.client) + '">' + esc(d.client) + '</td>' +
      '<td class="' + (buy ? 'pos' : 'neg') + '">' + (buy ? 'Buy' : 'Sell') + '</td>' +
      '<td class="num">' + inr(d.qty) + '</td><td class="num">₹' + inr(d.price) + '</td><td class="num">' + cr(d.value) + '</td></tr>';
  }
  function is(d, type) { return d.type === type || (d.both && (type === 'Bulk' || type === 'Block')); }
  /* A trade can be in both NSE lists. Pair identical ones so it is listed and counted once. */
  function pairUp(bulk, block) {
    var key = function (d) { return [d.date, d.symbol, d.client, d.side, d.qty, d.price].join('|'); }, open = {};
    bulk.forEach(function (d) { (open[key(d)] = open[key(d)] || []).push(d); });
    return bulk.concat(block.filter(function (d) { var m = (open[key(d)] || []).shift(); if (m) m.both = true; return !m; }));
  }
  function known(type) { return unknown.indexOf(type) < 0; }
  function render() {
    var list = visible(), card = $('#large-deals-card'), empty = $('#deals-empty'), more = $('#deals-more');
    if (!list.length) {
      card.hidden = true; empty.hidden = false;
      empty.textContent = rows.length ? (query ? 'No deals match "' + query.trim() + '".' : known(filter) ? 'No ' + filter.toLowerCase() + ' deals in the latest list.' : filter + ' deals could not be loaded from NSE. Please try again later.') : 'No large deals are available right now. NSE publishes them after the session, so please check again later.';
    } else {
      card.hidden = false; empty.hidden = true;
      var n = Math.min(list.length, shown || PAGE);
      $('#tbLargeDeals').innerHTML = list.slice(0, n).map(rowHtml).join('');
      more.hidden = n >= list.length;
      if (!more.hidden) $('#deals-more-btn').textContent = 'Show ' + Math.min(PAGE, list.length - n) + ' more of ' + list.length;
    }
    var th = document.querySelectorAll('.os-deals-table th.sortable');
    for (var i = 0; i < th.length; i++) { var on = th[i].getAttribute('data-sort') === sort.key; th[i].classList.toggle('sorted', on); th[i].classList.toggle('asc', on && sort.dir === 'asc'); th[i].setAttribute('aria-sort', on ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'); }
    var nb = function (t) { return rows.filter(function (r) { return is(r, t); }).length; }, both = rows.filter(function (r) { return r.both; }).length;
    $('#deals-summary').textContent = rows.length
      ? rows.length + ' large deals on NSE: ' + nb('Bulk') + ' bulk and ' + nb('Block') + ' block' + (both ? ', with ' + both + ' on both lists counted once.' : '.') + (unknown.length ? ' ' + unknown[0] + ' deals could not be loaded, so this list is incomplete.' : '')
      : 'Large single-client trades on NSE. They show which stocks big players are buying or selling.';
  }
  function summarise() {
    var box = $('#deals-kpis'); if (!rows.length) { box.hidden = true; return; }
    var bulk = 0, block = 0, buys = 0, sells = 0, bought = 0, sold = 0, top = rows[0];
    rows.forEach(function (r) { if (is(r, 'Bulk')) bulk++; if (is(r, 'Block')) block++; if (isBuy(r)) { buys++; bought += r.value; } else { sells++; sold += r.value; } if (r.value > top.value) top = r; });
    $('#dk-count').textContent = rows.length; $('#dk-count-note').textContent = bulk + ' bulk · ' + block + ' block';
    $('#dk-value').innerHTML = '<span class="pos">' + cr(bought) + '</span>'; $('#dk-value-note').textContent = cr(sold) + ' sold';
    $('#dk-side').innerHTML = '<span class="pos">' + buys + '</span> <span style="color:var(--t4)">/</span> <span class="neg">' + sells + '</span>';
    $('#dk-top').textContent = top.symbol; $('#dk-top-note').textContent = cr(top.value) + ' · ' + (isBuy(top) ? 'bought' : 'sold') + ' by ' + (top.client || '').toLowerCase().replace(/\b\w/g, function (c) { return c.toUpperCase(); });
    box.hidden = false;
  }
  function active() {
    var box = $('#deals-active'); if (!box) return;
    var m = {}; rows.forEach(function (r) { m[r.symbol] = (m[r.symbol] || 0) + 1; });
    var top = Object.keys(m).sort(function (a, b) { return m[b] - m[a]; }).slice(0, 6).filter(function (k) { return m[k] > 1; });
    if (!top.length) { box.hidden = true; return; }
    box.innerHTML = '<span class="mc-eyebrow">Most active</span>' + top.map(function (k) { return '<button type="button" class="mc-chip capsule" data-sym="' + esc(k) + '">' + esc(k) + ' <b>' + m[k] + '</b></button>'; }).join('');
    box.hidden = false;
    box.querySelectorAll('[data-sym]').forEach(function (b) { b.addEventListener('click', function () { var f = $('#deals-search'); var v = b.getAttribute('data-sym'); query = (query.trim().toUpperCase() === v) ? '' : v; f.value = query; shown = 0; render(); }); });
  }
  function counts() {
    var c = { all: rows.length, Bulk: 0, Block: 0 };
    rows.forEach(function (r) { if (is(r, 'Bulk')) c.Bulk++; if (is(r, 'Block')) c.Block++; });
    document.querySelectorAll('[data-count]').forEach(function (el) { var k = el.getAttribute('data-count'); el.textContent = rows.length && known(k) ? c[k] : '–'; });
  }

  $('#deals-filter').addEventListener('click', function (e) {
    var t = e.target.closest('.os-seg-btn'); if (!t) return;
    filter = t.getAttribute('data-deal'); shown = 0;
    Array.prototype.forEach.call(this.children, function (c) { var on = c === t; c.classList.toggle('active', on); c.setAttribute('aria-pressed', String(on)); });
    render();
  });
  var sT = null;
  $('#deals-search').addEventListener('input', function () { clearTimeout(sT); var v = this.value; sT = setTimeout(function () { query = v; shown = 0; render(); }, 120); });
  $('#deals-more-btn').addEventListener('click', function () { shown = (shown || PAGE) + PAGE; render(); });
  document.querySelector('.os-deals-table thead').addEventListener('click', function (e) {
    var th = e.target.closest('th.sortable'); if (!th) return;
    var k = th.getAttribute('data-sort');
    if (sort.key === k) sort.dir = sort.dir === 'asc' ? 'desc' : 'asc';
    else { sort.key = k; sort.dir = (k === 'symbol' || k === 'client' || k === 'type') ? 'asc' : 'desc'; }
    shown = 0; render();
  });

  fetch('/api/large-deals').then(function (r) { return r.ok ? r.json() : null; }).then(function (data) {
    if (data) {
      var prep = function (list, type) {
        return (list || []).filter(function (d) { return d.symbol; }).map(function (d) { d.type = type; d.qty = Number(d.qty || 0); d.price = Number(d.price || 0); d.value = d.qty * d.price; d.symbol = String(d.symbol); return d; });
      };
      rows = pairUp(prep(data.bulk, 'Bulk'), prep(data.block, 'Block'));
      asOn = data.as_on || '';
      unknown = [['Bulk', data.bulk], ['Block', data.block]].filter(function (x) { return !x[1]; }).map(function (x) { return x[0]; });
      var t = '';
      if (data.fetched_at) { try { t = ' · updated ' + new Date(data.fetched_at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' }) + ' IST'; } catch (e) {} }
      var chip = $('#ld-date'); if (asOn) { chip.textContent = 'As on ' + asOn + t; chip.hidden = false; }
    }
    counts(); summarise(); active(); render();
  }).catch(function () { counts(); render(); });
})();
