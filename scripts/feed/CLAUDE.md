# Data feed

NSE and its fallbacks → `data/history.json` + `latest.json`. Run by `.github/workflows/update_data.yml` (`npm run fetch`) and by the live server's cron.

## Source chain
1. **NSE** `fiidiiTradeReact`: authoritative, latest session only, and it **times out from cloud IPs** (GitHub runners and our live server alike).
2. **Mirrors** (`sources/groww.js` gross buy/sell/net ~10 sessions, cross-checked with `sources/moneycontrol.js` net ~30): accepted only if net = buy − sell, all legs > 0 and Moneycontrol agrees (±0.02 Cr). Rows tagged `mirror-groww`. Runs when NSE fails, and when the last 14 days have weekday gaps.
3. **Archives, net only** (`sources/stockezee.js` primary ~1 year, `sources/niftytrader.js` + Moneycontrol as cross-checks) via `net_backfill.js` / `scripts/backfill/backfill_net_archives.js`: rows tagged `archive-net`, `_partial: true`, gross legs `null`. Estimated rows are replaced, holidays derived into `data/market_holidays.json`.
4. **F&O participant OI** from `nsearchives.nseindia.com` (works from CI, published later than cash): `backfillMissingFao()`. **Never send `www.nseindia.com` cookies there:** the host then hangs until the timeout. That stopped the feed from 8 to 23 Dec 2026.

## Habits that pay off
- Parse by cell content or JSON keys, not CSS classes (they are build hashes). A parser that can't match returns empty and the chain moves on. Keep a fixture in `test/fixtures/` for each source.
- Reconcile before writing (net = buy − sell, cross-source agreement). New sources are welcome; verify them against rows we already trust before relying on them (StockeZee matched all 136 NSE-sourced rows).
- Real rows are never overwritten by a lower-quality source; NSE data replaces a mirror/archive row for the same date.
- Mirrors are third-party sites: keep request volume tiny (a few GETs per run) and check their terms before commercial use. The durable fix is an NSE-reachable host (self-hosted runner on an Indian IP).
- `npm run gaps` shows missing weekday sessions (known holidays excluded); today counts only after the 7 PM IST publish time (`expectedLatestSession` in `lib/dates.js`).
- `npm run consistency` (`scripts/checks/consistency.js`) is the health check: freshness vs the publish calendar, latest.json = newest history row, net = buy − sell, F&O lag, gaps, NSDL age. The data workflow runs it with `--strict` after committing, so a missed session turns the run red.
- Every exit path of `fetchAndProcessData` must run `backfillMissingFao()`: the mirror path once skipped it and F&O sat stale for a week.
- GitHub drops scheduled runs at busy times; keep several off-the-hour cron slots plus a next-morning sweep (workflow and `server/jobs/scheduler.js`).

- F&O lag must never block a cash commit. The mirrors keep only ~10 sessions, so a blocked commit loses gross figures for good. The data gate checks F&O up to a pinned date; newer gaps are reported by `consistency` (`fao-lag`).

## Self-healing (why a published session cannot stay missing)
Layered so any single failure is covered by another; `test/self-heal.test.js` pins each layer.
1. **Live server watchdog** (`server/services/watchdog.js`, every 30 min + at boot): behind → `sync_repo.js` pulls the Action's committed rows → still behind → full fetch. F&O lag → F&O retry. Backs off after 3 h.
2. **GitHub watchdog** (`.github/workflows/data_watchdog.yml`, hourly): committed data behind → dispatches the update workflow.
3. **Browser** (`pullNewerFromRepo()` in `dashboard.js`): server behind the calendar → shows the repo's newer session.
4. **Alerts:** the update workflow fails (`consistency --strict`) and `/health/data` returns 503 while behind. Point an uptime monitor at `/health/data`.
5. **Holidays** come from NSE's official calendar (`fetch_holidays.js`, daily on server + every workflow run), so a holiday is never "behind". The `calendar` check warns if the current year's list is missing.
`sync_repo.js` never downgrades a row: NSE > mirror > net-only archive; estimates never travel.
