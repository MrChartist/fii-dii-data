'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { createApp } = require('../server/app');

test('unknown addresses get a real page, and JSON under /api', async () => {
    const server = createApp().listen(0, '127.0.0.1');
    await new Promise(done => server.once('listening', done));
    const base = 'http://127.0.0.1:' + server.address().port;
    try {
        const page = await fetch(base + '/no-such-page', { headers: { accept: 'text/html' } });
        assert.equal(page.status, 404);
        assert.match(await page.text(), /Page not found/);
        const api = await fetch(base + '/api/no-such-route', { headers: { 'sec-fetch-site': 'same-origin' } });
        assert.equal(api.status, 404);
        assert.match(api.headers.get('content-type'), /json/);
    } finally { server.close(); }
});
