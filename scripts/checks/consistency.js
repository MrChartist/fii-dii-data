'use strict';
/**
 * Data consistency monitor: is what the site shows the newest published session,
 * and do the data files agree with each other?
 *
 *   node scripts/checks/consistency.js            human report
 *   node scripts/checks/consistency.js --json     machine-readable
 *   node scripts/checks/consistency.js --strict   exit 1 on any FAIL (used by the data workflow)
 *
 * Checks (FAIL = the site is showing something wrong or old; WARN = worth a look):
 *   freshness     newest stored session vs the newest one NSE should have published by now
 *                 (weekday, not a known holiday, past the 7 PM IST publish time)
 *   latest-sync   data/latest.json is the newest row of data/history.json
 *   order         history is newest-first with unique, valid DD-Mon-YYYY dates
 *   arithmetic    net = buy − sell for every row that has gross legs
 *   fao-lag       F&O participant OI is present for sessions older than one day (FAIL past 5 sessions)
 *   gaps          weekday sessions missing in the last 30 days (holidays excluded)
 *   nsdl          NSDL sector file is no more than ~3 weeks old (fortnightly source)
 *   calendar      NSE's official holiday list covers this year (else a holiday reads as "behind")
 */
const { readJSON } = require('../../lib/store');
const D = require('../../lib/dates');

const NET_TOLERANCE = 0.05;     // ₹ Cr, rounding at source
const CASH = ['fii_buy', 'fii_sell', 'fii_net', 'dii_buy', 'dii_sell', 'dii_net'];
const hasFao = r => !!r && ((r.fii_idx_fut_long || 0) !== 0 || (r.fii_idx_fut_short || 0) !== 0);

function run({ now = new Date(), history, latest, holidays, sectors, calendar } = {}) {
    history = history || readJSON('history.json', []);
    latest = latest === undefined ? readJSON('latest.json', null) : latest;
    const holFile = readJSON('market_holidays.json', { dates: [] });
    holidays = holidays || new Set(holFile.dates || []);
    sectors = sectors === undefined ? readJSON('sector_latest.json', null) : sectors;
    const out = [];
    const add = (level, check, msg) => out.push({ level, check, msg });

    // ── order ──
    const dates = history.map(r => r.date);
    const bad = dates.filter(d => !D.NSE_DATE_RE.test(d));
    const dup = dates.filter((d, i) => dates.indexOf(d) !== i);
    const unsorted = dates.findIndex((d, i) => i > 0 && D.compare(dates[i - 1], d) <= 0);
    if (bad.length) add('FAIL', 'order', `Invalid dates: ${bad.slice(0, 5).join(', ')}`);
    if (dup.length) add('FAIL', 'order', `Duplicate sessions: ${[...new Set(dup)].join(', ')}`);
    if (unsorted > 0) add('FAIL', 'order', `history.json not newest-first at row ${unsorted} (${dates[unsorted - 1]} → ${dates[unsorted]})`);
    if (!bad.length && !dup.length && unsorted <= 0) add('OK', 'order', `${history.length} sessions, ${dates[dates.length - 1]} → ${dates[0]}`);

    // ── freshness ──
    const newest = [...dates].sort(D.compare).pop();
    const expected = D.expectedLatestSession(now, { holidays });
    if (!newest) add('FAIL', 'freshness', 'history.json is empty');
    else if (D.compare(newest, expected) >= 0) add('OK', 'freshness', `Latest ${newest} (expected ${expected})`);
    else {
        const behind = D.missingSessions([newest], { since: D.parse(newest), until: D.parse(expected) })
            .filter(d => d !== newest && !holidays.has(d));
        add('FAIL', 'freshness', `Showing ${newest} but ${expected} should be published: ${behind.length} session(s) behind (${behind.join(', ')})`);
    }

    // ── latest-sync ──
    const top = history.find(r => r.date === newest);
    if (!latest) add('FAIL', 'latest-sync', 'data/latest.json missing');
    else if (!top || latest.date !== top.date) add('FAIL', 'latest-sync', `latest.json is ${latest.date}, history newest is ${newest}`);
    else {
        const diff = CASH.filter(k => latest[k] !== top[k]);
        if (diff.length) add('FAIL', 'latest-sync', `latest.json disagrees with history on ${diff.join(', ')}`);
        else if (hasFao(top) !== hasFao(latest)) add('FAIL', 'latest-sync', 'latest.json and history disagree on F&O');
        else add('OK', 'latest-sync', `latest.json = ${latest.date} (${latest._source || 'unknown source'})`);
    }

    // ── arithmetic ──
    const arith = [];
    for (const r of history) {
        for (const p of ['fii', 'dii']) {
            const b = r[`${p}_buy`], s = r[`${p}_sell`], n = r[`${p}_net`];
            if (b == null || s == null || n == null || (b === 0 && s === 0)) continue;
            if (Math.abs(b - s - n) > NET_TOLERANCE) arith.push(`${r.date} ${p.toUpperCase()} ${b}−${s}≠${n}`);
        }
    }
    add(arith.length ? 'FAIL' : 'OK', 'arithmetic', arith.length ? arith.slice(0, 5).join('; ') + (arith.length > 5 ? ` (+${arith.length - 5} more)` : '') : 'net = buy − sell on every gross row');

    // ── fao-lag ── (F&O is published later than cash, so the newest session may legitimately lack it)
    const recent = history.slice(0, 10);
    const noFao = recent.filter((r, i) => i > 0 && !hasFao(r)).map(r => r.date);
    const lastFao = (history.find(hasFao) || {}).date;
    if (noFao.length) add(noFao.length > 5 ? 'FAIL' : 'WARN', 'fao-lag', `F&O missing for ${noFao.join(', ')} (last F&O ${lastFao}): run backfillMissingFao`);
    else add('OK', 'fao-lag', `F&O through ${lastFao}${hasFao(history[0]) ? '' : ` (${history[0].date} pending, published later than cash)`}`);

    // ── gaps ──
    const since = new Date(+D.parse(expected) - 30 * D.DAY);
    const gaps = D.missingSessions(dates.filter(d => D.parse(d) >= since), { since, until: D.parse(expected) }).filter(d => !holidays.has(d));
    add(gaps.length ? 'WARN' : 'OK', 'gaps', gaps.length ? `Missing weekday sessions (30d): ${gaps.join(', ')}` : 'No missing sessions in 30 days');

    // ── nsdl ──
    // NSDL fortnight code "Nov152026" → "15-Nov-2026"
    const m = /^([A-Z][a-z]{2})(\d{2})(\d{4})$/.exec((sectors && sectors.date_code) || '');
    const nsdlDate = m ? `${m[2]}-${m[1]}-${m[3]}` : null;
    const nsdlD = D.parse(nsdlDate);
    if (!nsdlD) add('WARN', 'nsdl', 'sector_latest.json has no parseable date_code');
    else {
        const age = Math.round((+D.istToday(now) - +nsdlD) / D.DAY);
        add(age > 24 ? 'WARN' : 'OK', 'nsdl', `NSDL sectors as of ${nsdlDate} (${age} days old)`);
    }
    // ── calendar ──
    if (calendar !== false) {
        const year = String(D.istToday(now).getUTCFullYear());
        const official = (calendar || holFile).official || [];
        const thisYear = official.filter(d => d.endsWith(year));
        add(thisYear.length ? 'OK' : 'WARN', 'calendar', thisYear.length
            ? `${thisYear.length} official NSE holidays for ${year}`
            : `No official NSE holiday list for ${year}: run node scripts/feed/fetch_holidays.js (holidays would read as missing sessions)`);
    }
    return out;
}

if (require.main === module) {
    const res = run();
    if (process.argv.includes('--json')) console.log(JSON.stringify(res, null, 2));
    else {
        const icon = { OK: '✅', WARN: '⚠️ ', FAIL: '❌' };
        for (const r of res) console.log(`${icon[r.level]} ${r.check.padEnd(12)} ${r.msg}`);
        const f = res.filter(r => r.level === 'FAIL').length, w = res.filter(r => r.level === 'WARN').length;
        console.log(f ? `\n${f} failing, ${w} warning(s)` : w ? `\nAll consistent, ${w} warning(s)` : '\nAll consistent.');
    }
    if (process.argv.includes('--strict') && res.some(r => r.level === 'FAIL')) process.exit(1);
}

module.exports = { run };
