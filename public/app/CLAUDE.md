# App layer (`public/app/` + page HTML)

Product-specific front end. File list: `README.md`.

- `js/dashboard.js` is ~2.4k lines: `grep -n "^function \|^async function \|^// ──"` to find your spot. Splitting it per tab is welcome (see `docs/ARCHITECTURE.md` debts); keep the load order explicit.
- **Net-only sessions** (`d.p === 1` in `/api/history-full`, `_partial` in the data): gross buy/sell is `null`. Render "—", never 0, and keep them out of gross sums. Net-based views (charts, streaks, regimes) include them.
- Dates in the browser: `MCFresh` (`js/mc-freshness.js`) mirrors `lib/dates.js`; change both together (tests cover both).
- Dashboard tabs and layout are fair game for redesign. When markers in `scripts/checks/verify_terminal_ui.js` no longer apply, update the list rather than keeping dead markup alive.
- Adding/moving assets: see the path note in `public/ui/CLAUDE.md` (service worker cache, tags, `?v=`).
- **Numbers:** `fmt()` is the one ₹ Cr formatter. Session figures keep 2 decimals; aggregates (streaks, MTD/YTD, averages, sector sums) pass `Math.round(x)` and show whole crores. Indian grouping, no "K" outside chart axes.
- **Phone tables** (Recent Sessions, daily archive): `fmtCell()`/`dateCell()` hide the repeated ₹, Cr and century below 640px, and the gross columns are hidden, so date, FII, DII and net fit at 360px. Keep the "₹ Cr" note above the table.
- **Sector history**: `periods` in `sectors.json` are the real report dates. Some fortnights are missing, so never label a point by counting back.
- **Deals**: a trade can be in both NSE lists; `pairUp()` in `mc-deals.js` counts it once.
- **One verdict scale:** Bullish/Neutral/Bearish words come only from `getFlowScore()` (5 sessions). The mood bar, Market Strength and the Recent Sessions Signal column all use it; the hero badge describes the day's FII size ("FII: Light buying") instead.
- **Flow Chronicle** (`js/mc-chronicle.js`, Analytics tab): colour means direction only (green buying, red selling); FII, DII and Combined are told apart by lane. The cumulative chart is the exception: there colour names the series. Signal words for a day/week/month/year come from `MCChronicle.signal()`, so chart, panel and tables agree. They describe who bought and sold; they are not the Bullish/Bearish verdict.
- Weekly and monthly figures are always computed from the daily archive, and only fully covered months are listed. Never hand-type them.
- **Yearly figures** (`MCChronicle.annual()`): same measure as the daily table (exchange provisional, cash market). NSDL FPI totals include IPOs and are a different series; 2013–2020 once mixed the two. Years the archive covers are computed; past ones live in `PAST_YEARS`. When the archive is about to stop covering a finished year, copy its computed total there.
- **PNG export** (`exportDOM()`): captures the card in place (an off-screen copy came out black) after `MCSettle()` ends any count-up, so an image never holds a half-animated figure. After changing a card, export it once and look at the file.
- No "Live" pill: freshness is told by the stale banner (`#mcStale`) and the flow-island dot (`MCFresh`).
- **Flow island** (`#stickyKpi`, `renderStickyKpi()` in `dashboard.js`, styles in `mc.css` §"Flow island"): bottom-centre capsule on desktop with the latest session and a freshness dot; tucks away over the footer; on phones it stays under the top bar because the dock owns the bottom.
- **Chart colours:** use `themeColor('--os-bull')` and friends, never hex or rgba. `repaintCharts()` redraws every canvas on a theme or palette change; add new charts to it.
- **Sector chart:** bars or "Size vs flow" bubbles. No line view: sectors are categories, not a sequence. Help text (`SEC_EXPLAIN`) must not quote figures; they go stale.
- **Messages** go through `mcToast()`, never `alert()`, which freezes the page.
