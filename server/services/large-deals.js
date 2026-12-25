'use strict';
/**
 * NSE bulk and block deals for the latest session, from NSE's archive CSVs.
 * The archive host answers without cookies; the www.nseindia.com API this used to call blocks most servers.
 */
const axios = require('axios');
const { parse } = require('csv-parse/sync');
const D = require('../../lib/dates');

const BASE = 'https://nsearchives.nseindia.com/content/equities/';

const num = (v) => {
    const s = String(v ?? '').replace(/,/g, '').trim();
    return s !== '' && Number.isFinite(Number(s)) ? Number(s) : null;
};

/** CSV text → deal rows. Throws if it is not the expected file; a "NO RECORDS" day gives []. */
function parseDeals(csv) {
    const rows = parse(csv, { columns: h => h.map(c => c.trim()), skip_empty_lines: true, trim: true, relax_column_count: true, bom: true });
    if (!/^\uFEFF?"?Date"?\s*,\s*"?Symbol/i.test(String(csv))) throw new Error('unexpected deals file');
    const out = [];
    for (const r of rows) {
        const m = /^(\d{2})-([A-Za-z]{3})-(\d{4})$/.exec(r.Date || '');
        const date = m ? `${m[1]}-${m[2][0].toUpperCase()}${m[2].slice(1).toLowerCase()}-${m[3]}` : '';
        const qty = num(r['Quantity Traded']), price = num(r['Trade Price / Wght. Avg. Price']);
        if (!r.Symbol || !D.parse(date) || qty === null || price === null) continue;
        out.push({ symbol: r.Symbol, name: r['Security Name'] || '', client: r['Client Name'] || '', side: r['Buy/Sell'] || '', qty, price, date });
    }
    return out;
}

async function fetchLargeDeals(get = axios.get) {
    const load = async (file) => parseDeals((await get(BASE + file, {
        headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'text/csv,*/*' }, timeout: 10000, responseType: 'text'
    })).data);
    const [bulk, block] = await Promise.allSettled([load('bulk.csv'), load('block.csv')]);
    if (bulk.status === 'rejected' && block.status === 'rejected') throw bulk.reason;
    const list = (r) => r.status === 'fulfilled' ? r.value : null; // null = not known, [] = none that day
    const out = { as_on: null, fetched_at: new Date().toISOString(), bulk: list(bulk), block: list(block) };
    const dates = [...(out.bulk || []), ...(out.block || [])].map(d => d.date).sort(D.compare);
    out.as_on = dates[dates.length - 1] || null;
    return out;
}

// One copy for the page and the API, refreshed after 30 minutes; if NSE does not answer, the last good copy is served.
const FRESH_MS = 30 * 60 * 1000;
let cache = { data: null, ts: 0 }, loading = null;
function latestDeals() {
    if (cache.data && Date.now() - cache.ts < FRESH_MS) return Promise.resolve(cache.data);
    loading = loading || fetchLargeDeals()
        .then(data => { cache = { data, ts: Date.now() }; return data; })
        .catch(err => { if (cache.data) return cache.data; throw err; })
        .finally(() => { loading = null; });
    return loading;
}

module.exports = { fetchLargeDeals, latestDeals, parseDeals };
