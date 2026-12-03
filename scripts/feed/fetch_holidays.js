'use strict';
/**
 * NSE's official trading-holiday calendar → data/market_holidays.json.
 *
 * Without it every exchange holiday looks like a missing session: the freshness
 * check and the watchdog would raise a false alarm (and the watchdog would keep
 * fetching) every holiday evening. The archive-derived list only knows the past.
 *
 * Source: www.nseindia.com/api/holiday-master?type=trading (no cookies needed),
 * segment "CM" (capital market = the cash FII/DII figures). Weekend entries are dropped.
 * The file keeps:
 *   dates      union of derived + official weekday holidays (what every consumer reads)
 *   official   the exchange list as last fetched, with official_fetched_at
 *
 *   node scripts/feed/fetch_holidays.js    fetch and merge (exit 0 even if NSE is unreachable)
 */
const axios = require('axios');
const { readJSON, writeJSON } = require('../../lib/store');
const D = require('../../lib/dates');

const URL = 'https://www.nseindia.com/api/holiday-master?type=trading';
const HEADERS = { 'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/120 Safari/537.36', Accept: 'application/json' };

/** Weekday "DD-Mon-YYYY" dates from the API's CM segment. Empty on any unexpected shape. */
function parseHolidayMaster(json) {
    const cm = json && Array.isArray(json.CM) ? json.CM : [];
    return cm.map(h => String(h && h.tradingDate || '').trim())
        .filter(d => D.NSE_DATE_RE.test(d) && D.isWeekday(D.parse(d)))
        .sort(D.compare);
}

/** Merge official dates into the holidays file object. Pure: returns { file, added }. */
function mergeHolidays(file, official, now = new Date()) {
    const base = file && typeof file === 'object' ? file : {};
    const have = new Set(base.dates || []);
    const added = official.filter(d => !have.has(d));
    const dates = [...new Set([...(base.dates || []), ...official])].sort(D.compare);
    return {
        file: { ...base, dates, official: [...new Set([...(base.official || []), ...official])].sort(D.compare), official_fetched_at: now.toISOString() },
        added,
    };
}

async function fetchHolidays({ get = (u) => axios.get(u, { headers: HEADERS, timeout: 15000, maxRedirects: 5 }) } = {}) {
    const res = await get(URL);
    const official = parseHolidayMaster(res && res.data);
    if (!official.length) throw new Error('NSE holiday master returned no CM holidays');
    const { file, added } = mergeHolidays(readJSON('market_holidays.json', {}, true), official);
    writeJSON('market_holidays.json', file);
    return { official, added };
}

if (require.main === module) {
    fetchHolidays()
        .then(({ official, added }) => console.log(`[HOLIDAYS] ${official.length} official CM holidays; new: ${added.join(', ') || 'none'}`))
        .catch(e => console.warn(`::warning::Holiday calendar not refreshed: ${e.message}`));
}

module.exports = { parseHolidayMaster, mergeHolidays, fetchHolidays };
