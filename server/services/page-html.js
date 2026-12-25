'use strict';
/**
 * What /monthly.html and /deals.html say without JavaScript, so search engines and visitors on a slow phone get the
 * figures and not an empty table. Built from the same rows the dashboard uses; a missing source leaves the page as it is.
 */
const { esc, crore, signed, side, cell } = require('./home-html');
const D = require('../../lib/dates');

const MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MAX_MONTHS = 24;

/**
 * Newest-first months with their session count and totals. The same rules as the dashboard's Monthly tab: a first month
 * the archive only partly covers is left out, and the newest month is marked as still in progress.
 */
function monthlyTotals(history) {
    const months = new Map();
    let oldest = null;
    for (const r of history || []) {
        const day = D.parse(r.date);
        if (!day || !Number.isFinite(r.fii_net) || !Number.isFinite(r.dii_net)) continue;
        const [, dd, mon, year] = /^(\d{2})-([A-Z][a-z]{2})-(\d{4})$/.exec(r.date);
        const index = MONTH.findIndex(m => m.startsWith(mon)), key = Number(year) * 12 + index;
        const m = months.get(key) || { key, year: Number(year), label: `${MONTH[index]} ${year}`, short: `${mon} ${year}`, sessions: 0, first: 31, fii: 0, dii: 0 };
        m.sessions++; m.fii += r.fii_net; m.dii += r.dii_net; m.first = Math.min(m.first, Number(dd));
        months.set(key, m);
        if (oldest === null || key < oldest) oldest = key;
    }
    return [...months.values()].sort((a, b) => b.key - a.key)
        .filter(m => m.key !== oldest || m.first <= 3)
        .slice(0, MAX_MONTHS)
        .map((m, i) => ({ ...m, current: i === 0 }));
}

/** The running calendar year, only when every month since January is in the list. */
function yearSoFar(months) {
    if (!months.length) return null;
    const { year, key } = months[0], own = months.filter(m => m.year === year);
    if (own.length !== key % 12 + 1) return null;
    return { year, sessions: own.reduce((n, m) => n + m.sessions, 0), fii: own.reduce((n, m) => n + m.fii, 0), dii: own.reduce((n, m) => n + m.dii, 0) };
}

const count = (n) => `${n} session${n === 1 ? '' : 's'}`;
const flows = (t) => `FIIs ${side(t.fii)} a net ${crore(t.fii)} and DIIs ${side(t.dii)} a net ${crore(t.dii)}`;

function withMonthly(html, history) {
    const months = monthlyTotals(history);
    if (!months.length) return html;
    const now = months[0], year = yearSoFar(months);
    const intro = `<p>In ${esc(now.label)} so far (${count(now.sessions)}), ${flows(now)} of Indian shares in the cash market.${year ? ` In ${year.year} so far (${count(year.sessions)}), ${flows(year)}.` : ''}</p>`;
    const rows = months.map(m => `<tr><td>${esc(m.short)}${m.current ? '*' : ''}</td>${cell(m.fii)}${cell(m.dii)}${cell(m.fii + m.dii)}<td>${m.sessions}</td></tr>`).join('');
    return html.replace('<!-- MONTHLY-INTRO -->', () => intro)
        .replace(/(<tbody id="monthly-body">)[\s\S]*?(<\/tbody>)/, (_, open, close) => open + rows + close);
}

const TOP_DEALS = 40;
const value = (v) => { const n = v / 1e7; return `₹${n >= 100 ? Math.round(n).toLocaleString('en-IN') : n >= 10 ? n.toFixed(1) : n.toFixed(2)} Cr`; };

/** The biggest deals of the latest list. A trade in both NSE lists is shown once, as the page's own script does. */
function withDeals(html, data) {
    const id = (d) => [d.date, d.symbol, d.client, d.side, d.qty, d.price].join('|');
    const open = new Map(), all = (data && data.bulk || []).map(d => ({ ...d, type: 'Bulk' }));
    for (const d of all) open.set(id(d), [...(open.get(id(d)) || []), d]);
    for (const d of data && data.block || []) {
        const twin = (open.get(id(d)) || []).shift();
        if (twin) twin.type = 'Bulk + Block'; else all.push({ ...d, type: 'Block' });
    }
    if (!all.length) return html;
    const top = all.sort((a, b) => b.qty * b.price - a.qty * a.price).slice(0, TOP_DEALS);
    const rows = top.map(d => {
        const buy = /^b/i.test(d.side);
        return `<tr><td class="dt">${esc(d.date)}</td><td>${d.type}</td><td class="sym">${esc(d.symbol)}</td><td class="client">${esc(d.client)}</td><td class="${buy ? 'pos' : 'neg'}">${buy ? 'Buy' : 'Sell'}</td><td class="num">${d.qty.toLocaleString('en-IN')}</td><td class="num">₹${d.price.toLocaleString('en-IN')}</td><td class="num">${value(d.qty * d.price)}</td></tr>`;
    }).join('');
    return html.replace('<tbody id="tbLargeDeals"></tbody>', () => `<tbody id="tbLargeDeals">${rows}</tbody>`)
        .replace('id="large-deals-card" hidden', 'id="large-deals-card"')
        .replace('<div class="os-empty" id="deals-empty"', '<div class="os-empty" id="deals-empty" hidden')
        .replace(/(<span class="mc-chip" id="ld-date") hidden>/, (_, tag) => data.as_on ? `${tag}>As on ${esc(data.as_on)}` : `${tag} hidden>`);
}

module.exports = { monthlyTotals, yearSoFar, withMonthly, withDeals };
