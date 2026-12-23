'use strict';
/** The safeguards that stop a published session from going missing (02-Dec-2026 incident). */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

const row = (date, extra = {}) => ({ date, fii_buy: 1000, fii_sell: 900, fii_net: 100, dii_buy: 500, dii_sell: 600, dii_net: -100, fii_idx_fut_long: 10, fii_idx_fut_short: 20, _source: 'mirror-groww', ...extra });
const noFao = { fii_idx_fut_long: 0, fii_idx_fut_short: 0 };

// Run fn with data/ in a temp dir and fresh module instances (lib/store binds DATA_DIR at load)
async function inTempData(files, fn) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'heal-'));
    fs.mkdirSync(path.join(dir, 'data'));
    for (const [f, v] of Object.entries(files)) fs.writeFileSync(path.join(dir, 'data', f), JSON.stringify(v));
    const cwd = process.cwd();
    process.chdir(dir);
    const fresh = () => { for (const k of Object.keys(require.cache)) if (/lib[\\/]store|scripts[\\/](feed|checks)[\\/]|server[\\/]services[\\/]watchdog/.test(k)) delete require.cache[k]; };
    fresh();
    try { return await fn(dir); } finally { process.chdir(cwd); fresh(); }
}

test('NSE blocked → mirror path still retries F&O (it used to return first)', async () => {
    await inTempData({ 'history.json': [row('01-Dec-2026')] }, async () => {
        const { fetchAndProcessData } = require('../scripts/feed/fetch_data');
        let faoCalls = 0;
        const out = await fetchAndProcessData({
            fetchNSE: async () => { throw new Error('timeout'); },
            recoverFromMirrors: async () => Object.assign([], { reachable: true }),
            backfillMissingFao: async () => { faoCalls++; return []; },
        });
        assert.strictEqual(out, null);
        assert.strictEqual(faoCalls, 1);
    });
});

test('repo sync adds missing sessions and F&O, never downgrades ours', () => {
    const { mergeRemote } = require('../scripts/feed/sync_repo');
    const local = [row('01-Dec-2026', noFao), row('30-Nov-2026', { _source: 'fetch-pipeline' })];
    const remote = [
        row('02-Dec-2026'),                                   // missing here → added
        row('01-Dec-2026'),                                   // same source + cash, has F&O → upgraded
        row('30-Nov-2026', { fii_net: 99, fii_buy: 999 }),    // mirror vs our NSE row → ignored
        row('29-Nov-2026', { fii_net: 5 }),                   // net ≠ buy − sell → rejected
        row('28-Nov-2026', { _source: 'backfill-estimated' }),// estimates never travel
    ];
    const m = mergeRemote(local, remote);
    assert.deepStrictEqual(m.added, ['02-Dec-2026']);
    assert.deepStrictEqual(m.upgraded, ['01-Dec-2026']);
    assert.deepStrictEqual(m.rows.map(r => r.date), ['02-Dec-2026', '01-Dec-2026', '30-Nov-2026']);
    assert.strictEqual(m.rows[2]._source, 'fetch-pipeline');
    assert.deepStrictEqual(mergeRemote(m.rows, remote).added, []);
});

test('repo sync accepts net-only archive rows (null gross legs)', () => {
    const { validRow } = require('../scripts/feed/sync_repo');
    assert.ok(validRow(row('01-Dec-2026', { fii_buy: null, fii_sell: null, dii_buy: null, dii_sell: null, _source: 'archive-net' })));
    assert.ok(!validRow(row('1-Dec-2026')));
});

test('NSE holiday master: CM weekdays only, merged into the existing list', () => {
    const { parseHolidayMaster, mergeHolidays } = require('../scripts/feed/fetch_holidays');
    const api = { CM: [{ tradingDate: '25-Dec-2026' }, { tradingDate: '15-Aug-2026' /* Sat */ }, { tradingDate: 'junk' }], FO: [{ tradingDate: '01-Jan-2026' }] };
    assert.deepStrictEqual(parseHolidayMaster(api), ['25-Dec-2026']);
    assert.deepStrictEqual(parseHolidayMaster(null), []);
    const { file, added } = mergeHolidays({ note: 'x', dates: ['24-Nov-2026'] }, ['24-Nov-2026', '25-Dec-2026'], new Date('2026-12-03T00:00:00Z'));
    assert.deepStrictEqual(added, ['25-Dec-2026']);
    assert.deepStrictEqual(file.dates, ['24-Nov-2026', '25-Dec-2026']);
    assert.strictEqual(file.note, 'x');
});

test('an exchange holiday is not reported as a missing session', () => {
    const { run } = require('../scripts/checks/consistency');
    const history = [row('24-Dec-2026'), row('23-Dec-2026')];
    const at = new Date('2026-12-25T15:00:00Z');   // Fri 25-Dec, 8:30 PM IST
    const lvl = h => run({ now: at, history, latest: history[0], holidays: h, sectors: null, calendar: false }).find(r => r.check === 'freshness').level;
    assert.strictEqual(lvl(new Set()), 'FAIL');
    assert.strictEqual(lvl(new Set(['25-Dec-2026'])), 'OK');
});

test('watchdog: behind → repo sync first, then fetch; consistent → no network', async () => {
    const files = { 'history.json': [row('01-Dec-2026'), row('30-Nov-2026')], 'latest.json': row('01-Dec-2026'), 'market_holidays.json': { dates: [] } };
    await inTempData(files, async (dir) => {
        const { createWatchdog } = require('../server/services/watchdog');
        const { readJSON, writeJSON } = require('../lib/store');
        const calls = [], landed = [];
        const feed = {
            getLatestData: () => readJSON('history.json', [])[0],
            syncFromRepo: async () => {   // the Action already committed 02-Dec
                calls.push('sync');
                const h = [row('02-Dec-2026'), ...readJSON('history.json', [])];
                writeJSON('history.json', h); writeJSON('latest.json', h[0]);
                return { added: ['02-Dec-2026'], upgraded: [] };
            },
            fetchAndProcessData: async () => { calls.push('fetch'); return null; },
            backfillMissingFao: async () => { calls.push('fao'); return []; },
        };
        const tick = createWatchdog({ feed, onNewSession: d => landed.push(d.date), log: { log() {}, warn() {} } });
        const now = new Date('2026-12-03T08:00:00Z');
        await tick(now);
        assert.deepStrictEqual(calls, ['sync'], 'repo had it, so no third-party fetch');
        assert.deepStrictEqual(landed, ['02-Dec-2026'], 'new session announced once');
        await tick(now);
        assert.deepStrictEqual(calls, ['sync'], 'consistent now: nothing to do');
    });
});

test('watchdog: repo also behind → falls through to the fetch, and backs off', async () => {
    const files = { 'history.json': [row('01-Dec-2026'), row('30-Nov-2026')], 'latest.json': row('01-Dec-2026'), 'market_holidays.json': { dates: [] } };
    await inTempData(files, async () => {
        const { createWatchdog } = require('../server/services/watchdog');
        const { readJSON } = require('../lib/store');
        const calls = [];
        const feed = {
            getLatestData: () => readJSON('history.json', [])[0],
            syncFromRepo: async () => { calls.push('sync'); return { added: [], upgraded: [] }; },
            fetchAndProcessData: async () => { calls.push('fetch'); return null; },
            backfillMissingFao: async () => [],
        };
        const tick = createWatchdog({ feed, log: { log() {}, warn() {} } });
        const now = new Date('2026-12-03T08:00:00Z');
        for (let i = 0; i < 10; i++) await tick(now);
        assert.strictEqual(calls.filter(c => c === 'fetch').length, 7, '6 tries, then one per 4 ticks');
    });
});

test('F&O archive requests carry no NSE session cookies, and a dead host is given up on quickly', async () => {
    const axios = require('axios');
    const realGet = axios.get;
    const rows = ['04-Dec-2026', '03-Dec-2026', '02-Dec-2026'].map(d => row(d, noFao));
    try {
        await inTempData({ 'history.json': rows, 'latest.json': rows[0] }, async () => {
            const csv = fs.readFileSync(path.join(__dirname, 'fixtures', 'fao_participant_oi.csv'), 'utf8');
            const seen = [];
            axios.get = async (url, opts = {}) => {
                if (!/nsearchives/.test(url)) return { headers: { 'set-cookie': ['ak_bmsc=x; path=/'] }, data: '<html>' };
                seen.push(Object.keys(opts.headers || {}).map(k => k.toLowerCase()));
                return { data: csv };
            };
            const feed = require('../scripts/feed/fetch_data');
            assert.strictEqual((await feed.backfillMissingFao()).length, 3);
            assert.ok(seen.length === 3 && seen.every(h => !h.includes('cookie')));
        });
        await inTempData({ 'history.json': rows, 'latest.json': rows[0] }, async () => {
            let calls = 0;
            axios.get = async () => { calls++; throw new Error('timeout'); };
            const feed = require('../scripts/feed/fetch_data');
            assert.deepStrictEqual(await feed.backfillMissingFao(), []);
            assert.ok(calls <= 2, `${calls} requests to a dead host`);
        });
    } finally { axios.get = realGet; }
});

test('the pre-commit gate does not hold cash back when newer sessions lack F&O', () => {
    const gate = fs.readFileSync(path.join(__dirname, 'data-integrity.test.js'), 'utf8');
    assert.match(gate, /FAO_COMPLETE_THROUGH/);
    assert.doesNotMatch(gate, /history\.slice\(3\)/);
});
