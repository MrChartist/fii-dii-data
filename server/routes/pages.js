'use strict';
/** HTML delivery: dynamic OG description on "/", then static files with caching rules. Must mount BEFORE other static handlers. */
const express = require('express');
const fs = require('fs');
const path = require('path');
const { PUBLIC_DIR } = require('../config');
const { getLatestData, getHistoryData, getSectorData } = require('../services/feed');
const { createViews } = require('../../agent-ready');
const { withToday, datedSitemap } = require('../services/home-html');
const { withMonthly, withDeals } = require('../services/page-html');
const { latestDeals } = require('../services/large-deals');

const HISTORY_ROWS = 800;   // more than the 24 months /monthly.html lists
const DEALS_WAIT_MS = 1500; // a slow NSE must not hold the page; its script loads the deals anyway

module.exports = function mount(app) {
    const views = createViews({ getHistoryData, getSectorData });

    const send = (res, html) => res.set({ 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=0, must-revalidate' }).send(html);
    const page = (name) => fs.readFileSync(path.join(PUBLIC_DIR, name), 'utf8');

    // Short addresses people type or share. Not /index.html: the service worker keeps that copy for offline use,
    // and a browser refuses a redirected answer there (its canonical already names /).
    app.get(['/deals', '/monthly', '/about', '/contact', '/terms', '/privacy'], (req, res) =>
        res.redirect(301, req.path.replace(/\/$/, '') + '.html' + (req.url.match(/\?.*$/) || [''])[0]));

    app.get('/monthly.html', (req, res, next) => {
        try { send(res, withMonthly(page('monthly.html'), getHistoryData(HISTORY_ROWS))); } catch (err) { console.error('[SERVER] Monthly page failed:', err); next(); }
    });

    app.get('/deals.html', async (req, res, next) => {
        try {
            const deals = await Promise.race([latestDeals().catch(() => null), new Promise(done => setTimeout(done, DEALS_WAIT_MS, null))]);
            send(res, withDeals(page('deals.html'), deals));
        } catch (err) { console.error('[SERVER] Deals page failed:', err); next(); }
    });

    // The homepage's date in the sitemap is the latest session's, not a date someone has to remember to change
    app.get('/sitemap.xml', (req, res, next) => {
        try {
            const xml = fs.readFileSync(path.join(PUBLIC_DIR, 'sitemap.xml'), 'utf8');
            res.type('application/xml').set('Cache-Control', 'public, max-age=3600').send(datedSitemap(xml, views));
        } catch (err) { console.error('[SERVER] Sitemap date failed:', err); next(); }
    });

    // Dynamic Root Route for OG Tags (MUST be before express.static)
    app.get('/', (req, res, next) => {
        // If it's explicitly not a GET for root, pass it
        if (req.path !== '/') return next();

        try {
            const indexPath = path.join(PUBLIC_DIR, 'index.html');
            let html = fs.readFileSync(indexPath, 'utf8');

            // Dynamically build the social sharing description
            const { getState } = require('../../agents/agent-utils');
            const latest = getLatestData();
            const regimeState = getState('regime-classifier');
            const streakState = getState('fii-streak');

            let dynamicDesc = "Live FII/DII flow tracker.";
            if (latest && regimeState && streakState) {
                const fmtCr = val => ((val || 0) >= 0 ? '+' : '-') + '₹' + Math.abs(val || 0).toLocaleString('en-IN') + ' Cr';
                const fiiVal = fmtCr(latest.fii_net);
                const regime = regimeState.regime ? regimeState.regime.replace(/_/g, ' ') : 'NEUTRAL';
            
                let streakStr = "";
                if (streakState.current_sell_streak > 0) streakStr = ` | ${streakState.current_sell_streak}-Day FII Sell Streak 🔴`;
                else if (streakState.current_buy_streak > 0) streakStr = ` | ${streakState.current_buy_streak}-Day FII Buy Streak 🟢`;

                dynamicDesc = `Market Update: FII Net ${fiiVal} | Regime: ${regime}${streakStr}. Track live institutional money flow, F&O positioning, and sector data.`;
            
                // Limit length for meta tags just in case
                if (dynamicDesc.length > 200) dynamicDesc = dynamicDesc.substring(0, 197) + '...';
            }

            // Inject into HTML
            html = html.replace(
                /<meta property="og:description" content="[^"]+">/,
                `<meta property="og:description" content="${dynamicDesc}">`
            );
            html = html.replace(
                /<meta name="twitter:description" content="[^"]+">/,
                `<meta name="twitter:description" content="${dynamicDesc}">`
            );

            html = withToday(html, views);

            res.setHeader('Content-Type', 'text/html; charset=utf-8');
            res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate'); // Stale-while-revalidate strategy
            res.send(html);
        } catch (err) {
            console.error('[SERVER] Dynamic index rendering failed:', err);
            return next(); // Fallback to express.static passing serving error
        }
    });

    // Static files (production caching strategy)
    app.use(express.static(path.join(PUBLIC_DIR), {
        maxAge: '1d',           // Cache static assets for 1 day
        etag: true,             // Enable ETag for conditional requests
        setHeaders: (res, filePath) => {
            // Never cache SW or manifest (must always be fresh for PWA updates)
            if (filePath.endsWith('sw.js') || filePath.endsWith('manifest.json')) {
                res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
            }
            // HTML should revalidate on every request (stale-while-revalidate)
            // CSS/JS: always revalidate (cheap 304 via ETag). Design and motion change often, and a stale
        // cached stylesheet next to a new script is exactly how a redesign "doesn't show up".
        if (/\.(css|js)$/.test(filePath) && !filePath.includes(`${path.sep}vendor${path.sep}`)) {
            res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
        }
        if (filePath.endsWith('.html')) {
                res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
            }
        }
    }));
};
