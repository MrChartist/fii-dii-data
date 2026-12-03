'use strict';
/** Report weekday sessions missing from data/history.json (known holidays from data/market_holidays.json excluded).
 *  Usage: node scripts/checks/gaps.js [--days 60]   Exit 0 always; it is a report, not a gate. */
const { readJSON } = require('../../lib/store');
const D = require('../../lib/dates');
const days = Number((process.argv.find(a => a.startsWith('--days=')) || '--days=60').split('=')[1]);
const rows = readJSON('history.json', []);
const holidays = new Set((readJSON('market_holidays.json', { dates: [] }).dates) || []);   // derived from archives
// Today counts only once NSE's publish time has passed; before that it is pending, not missing
const until = D.parse(D.expectedLatestSession(new Date(), { holidays }));
const since = new Date(+until - days * D.DAY);
const missing = D.missingSessions(rows.map(r => r.date).filter(d => D.parse(d) >= since), { since, until }).filter(d => !holidays.has(d));
const latest = rows.map(r => r.date).sort(D.compare).pop();
console.log(`Latest session: ${latest}  |  Expected (published by now): ${D.format(until)}  |  IST today: ${D.format(D.istToday())}`);
console.log(missing.length ? `Missing weekday sessions (last ${days}d, ${missing.length}): ${missing.join(', ')}` : 'No gaps.');
