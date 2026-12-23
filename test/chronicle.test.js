'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { signal, trend, axis, annual } = require('../public/app/js/mc-chronicle');

test('signal names who bought and who sold', () => {
    const word = (fn, dn, daily) => signal({ fn, dn }, daily).word;
    assert.strictEqual(word(-9000, 9000, true), 'Extreme divergence');
    assert.strictEqual(word(-9000, 9000, false), 'DII absorption', 'the daily ₹ thresholds must not apply to weeks or months');
    assert.strictEqual(word(-1000, 400), 'Partly absorbed');
    assert.strictEqual(word(-6000, -10, true), 'FII bloodbath');
    assert.strictEqual(word(-100, -10, true), 'Both selling');
    assert.strictEqual(word(100, 10), 'Both buying');
    assert.strictEqual(word(100, -10), 'FII-led buying');
    assert.strictEqual(word(10, -100), 'DII-led selling');
    assert.strictEqual(word(0, 0), 'Balanced');
});

test('trend counts the FII run and does not count across an archive hole', () => {
    const rows = [{ fn: 5 }, { fn: -1 }, { fn: -2 }, { fn: -3 }];
    assert.strictEqual(trend(rows, 3, 'week'), '3 weeks of FII selling in a row.');
    assert.strictEqual(trend(rows, 1, 'week'), 'FIIs flipped to selling from the previous week.');
    rows[3].gap = true;
    assert.strictEqual(trend(rows, 3, 'week'), '');
    assert.strictEqual(trend([{ fn: 0 }], 0, 'week'), '');
});

test('axis labels are compact', () => {
    assert.deepStrictEqual([0, 10000, -2500, 100000, -150000].map(axis), ['0', '+10k', '−2.5k', '+1L', '−1.5L']);
});

test('annual computes every year the archive covers and never shows a partial year as a total', () => {
    const s = (y, m, d, fn, dn) => ({ dt: new Date(y, m - 1, d), fn, dn });
    const at = (list, y) => list.find(r => parseInt(r.y, 10) === y);
    // Archive starts Dec 2025, now Jan 2027: 2026 is finished and must keep its real total
    const list = annual([s(2025, 12, 1, 999, 999), s(2026, 1, 1, -100, 50), s(2026, 12, 31, -200, 70), s(2027, 1, 1, 5, 6)]);
    assert.deepStrictEqual(list.slice(0, 2), [{ y: '2027*', fn: 5, dn: 6 }, { y: '2026', fn: -300, dn: 120 }]);
    assert.strictEqual(at(list, 2025).fn, -306419, 'a partly covered year keeps its stored total');
    // Archive later trimmed to mid-2026: no stored 2026 figure, so it is left out rather than shown short
    assert.strictEqual(at(annual([s(2026, 6, 1, -1, 1), s(2027, 1, 1, 5, 6)]), 2026), undefined);
});

test('stored years are the cash-market series, not NSDL totals', () => {
    const nsdl = require('../data/fpi_yearly_monthly.json').years;
    for (const r of annual([])) assert.ok(Math.abs(r.fn - nsdl[r.y].total.equity) > 1000, r.y + ' equals the NSDL figure');
});
