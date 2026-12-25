'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { monthlyTotals, yearSoFar, withMonthly, withDeals } = require('../server/services/page-html');
const { createApp } = require('../server/app');

const read = (f) => fs.readFileSync(path.join(__dirname, '..', 'public', f), 'utf8');
const day = (date, fii_net, dii_net) => ({ date, fii_net, dii_net });

test('months add up, a part-covered first month is left out, and a year needs every month', () => {
    const rows = [day('02-Feb-2026', -10.4, 5), day('30-Jan-2026', 7, 1), day('01-Jan-2026', 3, 2), day('31-Dec-2025', 99, 99)];
    const months = monthlyTotals(rows);
    assert.deepStrictEqual(months.map(m => [m.label, m.sessions, m.fii, m.dii, m.current]), [['February 2026', 1, -10.4, 5, true], ['January 2026', 2, 10, 3, false]]);
    assert.strictEqual(yearSoFar(months).sessions, 3);
    assert.strictEqual(yearSoFar(monthlyTotals([day('02-Feb-2026', 1, 1)])), null);
});

test('the monthly page states its figures without JavaScript, and says so when there are none', () => {
    const html = withMonthly(read('monthly.html'), [day('01-Dec-2026', -1000.6, 2000)]);
    assert.match(html, /In December 2026 so far \(1 session\), FIIs sold a net ₹1,001 crore and DIIs bought a net ₹2,000 crore/);
    assert.match(html, /<td>December 2026\*<\/td><td class="neg">-1,001<\/td><td class="pos">\+2,000<\/td><td class="pos">\+999<\/td><td>1<\/td>/);
    assert.match(withMonthly(read('monthly.html'), []), /not available right now/);
});

test('the deals page lists the biggest deals, a trade on both lists once', () => {
    const d = (symbol, qty) => ({ symbol, client: 'A & B', side: 'BUY', qty, price: 100, date: '24-Dec-2026' });
    const html = withDeals(read('deals.html'), { as_on: '24-Dec-2026', bulk: [d('SMALL', 1e5), d('BIG', 1e7)], block: [d('BIG', 1e7)] });
    assert.strictEqual(html.match(/<td class="sym">/g).length, 2);
    assert.ok(html.indexOf('>BIG<') < html.indexOf('>SMALL<'));
    assert.match(html, /Bulk \+ Block/);
    assert.match(html, /A &amp; B/);
    assert.match(html, /As on 24-Dec-2026/);
    assert.strictEqual(withDeals(read('deals.html'), null), read('deals.html'));
});

test('short addresses lead to the page', async () => {
    const server = createApp().listen(0, '127.0.0.1');
    await new Promise(done => server.once('listening', done));
    const base = 'http://127.0.0.1:' + server.address().port;
    try {
        for (const [from, to] of [['/monthly', '/monthly.html'], ['/about?x=1', '/about.html?x=1']]) {
            const res = await fetch(base + from, { redirect: 'manual' });
            assert.strictEqual(res.status, 301);
            assert.strictEqual(res.headers.get('location'), to);
        }
        assert.strictEqual((await fetch(base + '/monthly.html')).status, 200);
    } finally { server.close(); }
});
