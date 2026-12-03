'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { run } = require('../scripts/checks/consistency');

const row = (date, fii_net = 100, extra = {}) => ({ date, fii_buy: 1000, fii_sell: 1000 - fii_net, fii_net, dii_buy: 500, dii_sell: 400, dii_net: 100, fii_idx_fut_long: 1, fii_idx_fut_short: 2, ...extra });
const level = (res, check) => res.find(r => r.check === check).level;
const base = { holidays: new Set(), sectors: { date_code: 'Nov152026' } };

test('flags a published session that is missing (Wednesday shown as Tuesday)', () => {
    const history = [row('01-Dec-2026'), row('30-Nov-2026')];
    const res = run({ ...base, now: new Date('2026-12-03T08:00:00Z'), history, latest: history[0] });
    assert.strictEqual(level(res, 'freshness'), 'FAIL');
    assert.match(res.find(r => r.check === 'freshness').msg, /02-Dec-2026/);
});

test('today before 7 PM IST is pending, not stale', () => {
    const history = [row('02-Dec-2026'), row('01-Dec-2026')];
    const res = run({ ...base, now: new Date('2026-12-03T08:00:00Z'), history, latest: history[0] });
    assert.strictEqual(level(res, 'freshness'), 'OK');
    assert.strictEqual(level(res, 'latest-sync'), 'OK');
});

test('catches latest.json drift, bad arithmetic and missing F&O', () => {
    const history = [row('02-Dec-2026'), row('01-Dec-2026', 50, { fii_net: 51 }), row('30-Nov-2026', 10, { fii_idx_fut_long: 0, fii_idx_fut_short: 0 })];
    const res = run({ ...base, now: new Date('2026-12-03T08:00:00Z'), history, latest: history[1] });
    assert.strictEqual(level(res, 'latest-sync'), 'FAIL');
    assert.strictEqual(level(res, 'arithmetic'), 'FAIL');
    assert.strictEqual(level(res, 'fao-lag'), 'WARN');
});

test('net-only archive rows (null gross legs) pass arithmetic', () => {
    const history = [row('02-Dec-2026'), { ...row('01-Dec-2026'), fii_buy: null, fii_sell: null, _partial: true }];
    const res = run({ ...base, now: new Date('2026-12-03T08:00:00Z'), history, latest: history[0] });
    assert.strictEqual(level(res, 'arithmetic'), 'OK');
});
