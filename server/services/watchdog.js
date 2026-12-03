'use strict';
/**
 * Data watchdog: runs every 30 min on the live server and heals the data instead of
 * waiting for the next scheduled fetch. Cheap when all is well (no network calls).
 *
 *   behind (a published session missing) → 1. pull the GitHub repo's history (the Action may have it)
 *                                          2. still behind → run the full fetch (NSE → mirrors)
 *   F&O lagging                           → retry the F&O archive
 *
 * Exchange holidays come from NSE's official calendar (data/market_holidays.json), so a
 * holiday is not "behind". Attempts back off while a session stays missing (every 30 min
 * for the first 3 hours, then every 2 hours) to keep third-party request volume tiny.
 */
const consistency = require('../../scripts/checks/consistency');

function createWatchdog(deps) {
    const { feed, onNewSession = () => {}, log = console } = deps;
    const state = { expected: null, tries: 0, ticks: 0 };

    return async function tick(now = new Date()) {
        const res = consistency.run({ now });
        const fresh = res.find(r => r.check === 'freshness');
        const behind = fresh && fresh.level === 'FAIL';
        const faoLag = res.some(r => r.check === 'fao-lag' && r.level === 'WARN');
        if (!behind && !faoLag) { state.tries = 0; state.expected = null; return { action: 'none' }; }

        // Back-off per missing session: 6 tries at 30 min, then every 4th tick (2 h)
        const key = fresh && fresh.msg;
        if (key !== state.expected) { state.expected = key; state.tries = 0; state.ticks = 0; }
        state.ticks++;
        if (state.tries >= 6 && state.ticks % 4 !== 0) return { action: 'backoff' };
        state.tries++;

        const before = (feed.getLatestData() || {}).date;
        const done = [];
        try {
            const s = await feed.syncFromRepo();
            if (s.added.length || s.upgraded.length) done.push(`repo-sync +${s.added.length}/^${s.upgraded.length}`);
        } catch (e) { log.warn(`[WATCHDOG] repo sync failed: ${e.message}`); }

        const stillBehind = consistency.run({ now }).find(r => r.check === 'freshness').level === 'FAIL';
        if (stillBehind) {
            try {
                const data = await feed.fetchAndProcessData();   // also retries F&O on every path
                done.push('fetch');
                if (data && !data._skipped) { await onNewSession(data); return { action: done.join(', ') }; }
            } catch (e) { log.warn(`[WATCHDOG] fetch failed: ${e.message}`); }
        } else if (faoLag) {
            try { const f = await feed.backfillMissingFao(); if (f.length) done.push(`fao ${f.join(',')}`); }
            catch (e) { log.warn(`[WATCHDOG] F&O retry failed: ${e.message}`); }
        }

        const after = feed.getLatestData();
        if (after && after.date !== before) await onNewSession(after);   // landed via repo sync
        const left = consistency.run({ now }).filter(r => r.level === 'FAIL').map(r => r.msg);
        log.log(`[WATCHDOG] ${done.join(', ') || 'no change'}${left.length ? ` | still: ${left.join('; ')}` : ' | consistent'}`);
        return { action: done.join(', ') || 'none', remaining: left };
    };
}

module.exports = { createWatchdog };
