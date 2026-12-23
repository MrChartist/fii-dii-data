'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { signal, trend, axis } = require('../public/app/js/mc-chronicle');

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
