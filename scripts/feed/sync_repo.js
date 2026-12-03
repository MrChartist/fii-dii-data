'use strict';
/**
 * Pull sessions the GitHub Action committed into this server's data/.
 *
 * The live server and the Action fetch independently. When one gets a session the
 * other missed (NSE blocks both from time to time, mirrors post at odd hours), the
 * site used to keep showing the older day. This merges the repo's history in:
 *   - a date we do not have is added;
 *   - a better source replaces ours (NSE > mirror > net-only archive > anything else);
 *   - same source and same cash, but the repo has F&O and we do not → take the F&O.
 * Every incoming row must pass the same checks the feed applies (valid date,
 * net = buy − sell when gross legs exist). Our rows are never downgraded.
 */
const axios = require('axios');
const { readJSON, writeJSON } = require('../../lib/store');
const D = require('../../lib/dates');

const RAW = process.env.DATA_REPO_RAW || 'https://raw.githubusercontent.com/MrChartist/fii-dii-data/main/data';
const CASH = ['fii_buy', 'fii_sell', 'fii_net', 'dii_buy', 'dii_sell', 'dii_net'];
const RANK = { 'fetch-pipeline': 3, 'live-fetch': 3, 'mirror-groww': 2, 'archive-net': 1 };
const rank = r => RANK[r && r._source] || 0;
const hasFao = r => !!r && ((r.fii_idx_fut_long || 0) !== 0 || (r.fii_idx_fut_short || 0) !== 0);
const finite = v => typeof v === 'number' && Number.isFinite(v);

function validRow(r) {
    if (!r || !D.NSE_DATE_RE.test(r.date) || !finite(r.fii_net) || !finite(r.dii_net)) return false;
    for (const p of ['fii', 'dii']) {
        const b = r[`${p}_buy`], s = r[`${p}_sell`];
        if (b == null && s == null) continue;                      // net-only (archive) row
        if (!finite(b) || !finite(s) || Math.abs(b - s - r[`${p}_net`]) > 0.05) return false;
    }
    return true;
}

/** Pure merge. Returns { rows (newest first), added: [dates], upgraded: [dates] }. */
function mergeRemote(local, remote) {
    const byDate = new Map(local.map(r => [r.date, r]));
    const added = [], upgraded = [];
    for (const r of Array.isArray(remote) ? remote : []) {
        if (!validRow(r) || rank(r) === 0) continue;               // estimates/seeds never travel
        const mine = byDate.get(r.date);
        if (!mine) { byDate.set(r.date, r); added.push(r.date); continue; }
        const better = rank(r) > rank(mine);
        const faoOnly = rank(r) === rank(mine) && hasFao(r) && !hasFao(mine) && CASH.every(k => r[k] === mine[k]);
        if (better || faoOnly) { byDate.set(r.date, r); upgraded.push(r.date); }
    }
    const rows = [...byDate.values()].sort((a, b) => D.compare(b.date, a.date));
    return { rows, added: added.sort(D.compare), upgraded: upgraded.sort(D.compare) };
}

async function syncFromRepo({ get = (u) => axios.get(u, { timeout: 15000 }) } = {}) {
    const res = await get(`${RAW}/history.json?t=${Date.now()}`);
    const local = readJSON('history.json', [], true);
    const { rows, added, upgraded } = mergeRemote(local, res && res.data);
    if (added.length || upgraded.length) {
        writeJSON('history.json', rows);
        writeJSON('latest.json', rows[0]);
        console.log(`[REPO SYNC] added ${added.join(', ') || '-'}; upgraded ${upgraded.join(', ') || '-'}`);
    }
    return { added, upgraded, latest: rows[0] && rows[0].date };
}

if (require.main === module) {
    syncFromRepo().then(r => console.log(r)).catch(e => { console.error(e.message); process.exit(1); });
}

module.exports = { mergeRemote, validRow, syncFromRepo };
