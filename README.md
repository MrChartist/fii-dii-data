<img src="https://capsule-render.vercel.app/api?type=waving&color=0:0d1117,50:1a1a2e,100:6366f1&height=180&section=header&text=FII%20%26%20DII%20Data&fontSize=48&fontColor=ffffff&animation=fadeIn&fontAlignY=35&desc=Institutional%20Money%20Matrix&descSize=16&descAlignY=55&descColor=8b5cf6" width="100%" />


> **Daily dashboard** for Foreign Institutional Investor (FII/FPI) and Domestic Institutional Investor (DII) flows in Indian equity markets, updated every trading evening after the close.
>
> Built by [**Mr. Chartist**](https://github.com/MrChartist) | Part of the [Mr. Chartist Ecosystem](https://mrchartist.com)

<p align="center">
  <a href="https://fii-diidata.mrchartist.com/"><img src="https://img.shields.io/badge/Live_Dashboard-fii--diidata.mrchartist.com-6366f1?style=for-the-badge" alt="Live Dashboard"></a>
  <a href="https://x.com/mr_chartist"><img src="https://img.shields.io/badge/Follow-@mr__chartist-0d1117?style=for-the-badge&logo=x&logoColor=white" alt="X"></a>
  <img src="https://img.shields.io/badge/License-Personal_Use_Only-orange?style=for-the-badge" alt="Personal Use Only License">
</p>

---

## What it shows

| Section | What you get |
|---|---|
| **FII/DII** (home) | Latest session with FII, DII and combined net; 20-session averages; month and year to date; streaks; signal scores; a 45-session flow chart; the last 12 sessions |
| **F&O** | FII and DII open interest, long against short, for index futures, stock futures, calls and puts; positioning history; the FII long-short ratio ranked against its own past |
| **Analytics** | Every session in the archive, by day, week, month or year. FII, DII and combined flows each have a row; pick a bar to see what happened. Also cumulative flows against the NIFTY 50, record days and longest streaks |
| **Sectors** | NSDL's fortnightly FPI holdings and flows for 24 sectors: cards, a history pop-up for each, and a chart that compares them by share, latest fortnight or 12 months |
| **Deals** | NSE bulk and block deals, with search, sorting and filters. A trade on both lists is counted once |

Also included:

- **Tables:** filters, date ranges, expandable rows, sorting and CSV download.
- **Sharing:** PNG export of any card, share links for X, WhatsApp and LinkedIn, and links that open a section or sector directly (`/#t-sector?s=Financial%20Services`).
- **Comfort:** dark and light themes, compact density, reduced motion, and a blue/orange palette for colour-blind users.
- **Phones:** installable as an app, works offline with the last data it loaded, and can send push alerts for new data.
- **Keyboard:** `1` to `5` switch sections, `t` changes theme, `/` jumps to search, `?` shows help.

## Where the numbers come from

| Data | Source | When |
|---|---|---|
| Cash flows (FII, DII) | NSE provisional figures. If NSE is unreachable: Groww and Moneycontrol, then net-only archives | Every trading evening |
| F&O open interest | NSE participant-wise files | Later the same evening |
| Sector holdings and flows | NSDL fortnightly FPI reports | About twice a month |
| Bulk and block deals | NSE daily files | Every trading evening |
| NIFTY closes | Stored after each session | Daily |

**Unknown stays unknown.** Some older sessions have only net figures, so their gross buy and sell show "—". Nothing is estimated.

**Exchange and NSDL totals differ.** The daily, monthly and yearly tables use the exchanges' provisional cash-market figures. NSDL's FPI totals also include IPOs and other primary-market buying, so the two do not match.

## Project structure

```
fii-dii-tracker/    (see CLAUDE.md for the module map)
├── server.js → server/           # Boot → routes/ services/ jobs/ (see server/README.md)
├── api-guard.js / agent-ready.js # Access control, Markdown/MCP endpoints
├── lib/                          # dates.js + store.js — shared backend utilities
├── public/
│   ├── index, deals, about, contact, privacy, terms, 404
│   ├── ui/                       # Reusable UI kit (css/mc.css, js/mc-*.js) — see ui/README.md
│   ├── app/                      # Dashboard-only CSS/JS
│   ├── vendor/ brand/
│   └── sw.js manifest.json robots.txt sitemap.xml llms.txt
├── seo/                          # SEO rules + audit (npm run seo)
├── agents/                       # Signal agents + runner.js
├── contracts/                    # OpenAPI + JSON Schema for the API and data files
├── scripts/
│   ├── feed/                     # fetch_data.js (NSE), fetch_nsdl.js (sectors) — run by CI
│   ├── backfill/                 # one-off historical backfills & repairs
│   ├── checks/                   # gaps, consistency, page structure
│   └── brand/                    # icon/share-card generation
├── data/                         # JSON archive (committed by CI)
├── test/                         # node --test suites
├── docs/ (plans/, marketing/) · brand-source/
└── CLAUDE.md                     # Agent guide
```

## Run it locally

Needs Node.js 18 or newer.

```bash
npm install
npm start        # http://localhost:3000
npm run dev      # same, restarts when files change
```

| Command | What it does |
|---|---|
| `npm test` | Unit, data and contract tests, plus the page-structure check |
| `npm run seo` | Checks titles, descriptions, canonical addresses and the sitemap |
| `npm run consistency` | Is the newest published session in? Do the data files agree? |
| `npm run gaps` | Lists missing trading sessions |
| `npm run fetch` | Fetches the latest session now |
| `npm run agent:all` | Runs every signal agent |

## How data gets in

```
NSE ─ (fallback: Groww, Moneycontrol, archives) ─┐
NSDL fortnightly reports ────────────────────────┼─► scripts/feed ─► data/*.json ─► /api/* ─► dashboard
                                                 └─► agents ─► signals and alerts
```

- **GitHub Action** (`update_data.yml`): around 6:07, 6:43, 8:17 and 10:11 PM IST on trading days, and 7:53 AM the next morning. It commits `data/` to `main`.
- **Server jobs** (`server/jobs/scheduler.js`): every 15 minutes from 6 to 9 PM IST, with later retries for F&O.
- **Watchdogs**, on GitHub and on the server, look for a missing session and repair it.

## API

The API serves this dashboard and is not open to third parties: requests must come from the site itself or carry a key in `x-api-key`. The full description is in [`contracts/api.openapi.yaml`](contracts/api.openapi.yaml).

| Endpoint | Returns |
|---|---|
| `GET /api/data` | Latest session |
| `GET /api/history` · `/api/history-full` | Recent sessions · the whole archive |
| `GET /api/sectors` | Sector holdings, flows and history |
| `GET /api/large-deals` | Bulk and block deals |
| `GET /api/nifty-history` · `/api/market-history` | NIFTY closes |
| `GET /api/fpi-daily` | NSDL daily FPI figures |
| `GET /api/agents/*` | Signals: regime, streaks, flow strength, divergence, sector rotation, weekly digest |
| `GET /api/status` · `/health` · `/health/data` | Server and data health |
| `GET /api/stream` | Live updates (server-sent events) |
| `POST /api/refresh` | Asks the server to fetch now |

For AI assistants there is a read-only [MCP server](https://fii-diidata.mrchartist.com/.well-known/mcp/server-card.json), a Markdown homepage at `/index.md` and [`llms.txt`](https://fii-diidata.mrchartist.com/llms.txt).

## Deploy

```bash
npm install
NODE_ENV=production node server.js
# or, with PM2:
pm2 start ecosystem.config.js
```

| Variable | Needed for |
|---|---|
| `PORT` | Port to listen on (default `3000`) |
| `API_KEYS` | Keys for approved API users and admin routes, comma-separated |
| `ALLOWED_ORIGINS` | Hosts allowed to call the API from a browser |
| `API_RATE_PER_MIN` | Requests per minute per visitor (default `240`) |
| `VAPID_PRIVATE_KEY` | Push alerts |
| `GROQ_API_KEY` | The written market summary |
| `SETUP_KEY` | One-time server setup |

Every response carries `nosniff`, `SAMEORIGIN`, a strict referrer policy and a permissions policy that turns off camera, microphone and location.

## Design

Plain HTML, CSS and JavaScript with Chart.js; there is no build step. The look is deliberately flat: solid surfaces, thin borders, no blur or glow. Dark is deep navy, light is white cards on pale blue, with a royal-blue accent for active controls. FII is always blue and DII always gold; green and red only ever mean buying and selling.

- `public/ui/` is the reusable kit. Colours, sizes and motion are tokens at the top of `ui/css/mc.css`. See [its README](public/ui/README.md).
- `public/app/` is this product's own code. See [its README](public/app/README.md).

## Links

- **Live Dashboard:** [fii-diidata.mrchartist.com](https://fii-diidata.mrchartist.com/)
- **X:** [@mr_chartist](https://x.com/mr_chartist)

---

## More documentation

- [User guide](docs/manual.md): how to read each section
- [Architecture](docs/ARCHITECTURE.md): layers, contracts and known debts
- [Server](server/README.md) and [UI kit](public/ui/README.md)
- [Security policy](SECURITY.md)

---

<p align="center">
  <b>Made with care by <a href="https://github.com/MrChartist">Mr. Chartist</a></b><br>
  <i>Institutional Money Matrix -- Where the smart money flows</i><br><br>
  <a href="https://mrchartist.com"><img src="https://img.shields.io/badge/mrchartist.com-6366f1?style=flat-square&logo=safari&logoColor=white" alt="Website"/></a>
  <a href="https://github.com/MrChartist"><img src="https://img.shields.io/badge/More_Projects-0d1117?style=flat-square&logo=github&logoColor=white" alt="GitHub"/></a>
</p>

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:0d1117,50:1a1a2e,100:6366f1&height=100&section=footer" width="100%" />

---

## License

**Personal use only — no commercial use.** This project is source-available under the
[PolyForm Noncommercial License 1.0.0](https://polyformproject.org/licenses/noncommercial/1.0.0)
with additional terms restricting it to personal, non-commercial use (no organisational use,
no public re-hosting, no resale, no API or data-feed offerings). See [LICENSE](LICENSE).
**Commercial use requires a written licence** — see [COMMERCIAL-LICENSE.md](COMMERCIAL-LICENSE.md). The repository is public to read but closed to changes: see [CONTRIBUTING.md](CONTRIBUTING.md).

Versions published before this change remain under the terms they were released with.
