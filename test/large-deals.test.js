'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { parseDeals, fetchLargeDeals } = require('../server/services/large-deals');

const HEAD = 'Date,Symbol,Security Name,Client Name,Buy/Sell,Quantity Traded,Trade Price / Wght. Avg. Price,Remarks\n';
const ROW = '23-DEC-2026,ATULAUTO,Atul Auto Limited,DIPAN MEHTA COMMODITIES PRIVATE LIMITED,BUY,180767,403.56,-\n';

test('deals CSV becomes rows with canonical dates and real numbers', () => {
    assert.deepStrictEqual(parseDeals(HEAD + ROW), [{ symbol: 'ATULAUTO', name: 'Atul Auto Limited', client: 'DIPAN MEHTA COMMODITIES PRIVATE LIMITED', side: 'BUY', qty: 180767, price: 403.56, date: '23-Dec-2026' }]);
    assert.deepStrictEqual(parseDeals(HEAD + 'NO RECORDS\n'), []);
    assert.deepStrictEqual(parseDeals(HEAD + '23-DEC-2026,X,X Ltd,Y,BUY,,10,-\n'), [], 'a row without a quantity is dropped, not shown as 0');
    assert.throws(() => parseDeals('<html>blocked</html>'));
});

test('one missing file is reported as unknown, both missing is an error', async () => {
    const get = async (url) => { if (/block/.test(url)) throw new Error('down'); return { data: HEAD + ROW }; };
    const out = await fetchLargeDeals(get);
    assert.strictEqual(out.bulk.length, 1);
    assert.strictEqual(out.block, null);
    assert.strictEqual(out.as_on, '23-Dec-2026');
    await assert.rejects(fetchLargeDeals(async () => { throw new Error('down'); }));
});
