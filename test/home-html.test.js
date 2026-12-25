'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { createViews } = require('../agent-ready');
const { withToday, datedSitemap, isoDate } = require('../server/services/home-html');

const read = (f) => fs.readFileSync(path.join(__dirname, '..', 'public', f), 'utf8');
const rows = [
    { date: '24-Dec-2026', fii_net: -1855.4, dii_net: 2211.2 },
    { date: '23-Dec-2026', fii_net: 14, dii_net: 161 },
];
const views = (data) => createViews({ getHistoryData: () => data, getSectorData: () => [] });

test('the homepage states the latest session and recent sessions without JavaScript', () => {
    const html = withToday(read('index.html'), views(rows));
    assert.match(html, /<h2[^>]*>FII DII data today: 24-Dec-2026<\/h2>/);
    assert.match(html, /FIIs sold a net ₹1,855 crore and DIIs bought a net ₹2,211 crore/);
    assert.match(html, /<td>24-Dec-2026<\/td><td class="neg">-1,855<\/td><td class="pos">\+2,211<\/td><td class="pos">\+356<\/td>/);
    assert.ok(!html.includes('Loading recent sessions'));
    assert.match(html, /<h3[^>]*>What is FII and DII data\?<\/h3>/);
    assert.match(html, /<meta name="revised" content="2026-12-24">/);
    assert.ok(html.indexOf('id="fii-dii-today"') < html.indexOf('<!-- /t-hero -->'));
});

test('no data means no block and no invented date', () => {
    const html = withToday(read('index.html'), views([]));
    assert.ok(!html.includes('id="fii-dii-today"'));
    assert.ok(html.includes('Loading recent sessions'));
    assert.strictEqual(datedSitemap(read('sitemap.xml'), views([])), read('sitemap.xml'));
});

test('the sitemap dates the homepage by the latest session', () => {
    assert.match(datedSitemap(read('sitemap.xml'), views(rows)), /mrchartist\.com\/<\/loc>\s*<lastmod>2026-12-24<\/lastmod>/);
    assert.strictEqual(isoDate('bad'), null);
});

test("Google's ownership file is served exactly as given", () => {
    assert.strictEqual(read('google9a51da75223833be.html'), 'google-site-verification: google9a51da75223833be.html');
});
