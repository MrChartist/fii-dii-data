# FII & DII Data: user guide

How to read each section of [the dashboard](https://fii-diidata.mrchartist.com/). For code and data flow see [ARCHITECTURE.md](ARCHITECTURE.md); to run it yourself see the [README](../README.md).

## The basics

- **FII/FPI** are foreign institutional investors. **DII** are Indian mutual funds, insurers and banks.
- Figures are in **₹ crore** (1 crore = 10 million). Plus means net buying, minus means net selling.
- Cash figures are the exchanges' **provisional** numbers, published around 6 to 7 PM IST on trading days. F&O arrives later the same evening.
- "—" means the source did not publish that number. It never means zero.

## FII/DII (home)

| Card | How to read it |
|---|---|
| Cash Flow Tape | The latest session against its 20-session average, with month and year to date. The bar shows how the day's activity split between FIIs and DIIs |
| Signal Replay | The last 30 sessions: both buying, DIIs absorbing FII selling, FIIs buying alone, or both selling |
| Signal Stack | Scores for recent buying, participation and F&O positioning. The first two run from 0 to 100, with 50 neutral |
| Momentum Stack | Current streaks, 5-day FII flow, and how many sessions saw FII selling worse than ₹5,000 Cr ("bloodbath") or DII buying above ₹5,000 Cr ("absorb") |
| F&O Snapshot | Net contracts held by FIIs and DIIs |
| Sector Rotation | The sectors with the largest inflow and outflow in the latest NSDL fortnight |

## F&O

Long means positioned for a rise, short for a fall. Puts are the other way round: a long put gains when the market falls. The long-short ratio is FII index-futures longs divided by shorts; below 1 means net short. The shaded band covers the middle 80% of past readings.

## Analytics

- **Daily, Weekly, Monthly, Annual** change both the chart and the table. An asterisk marks a period still in progress.
- **Net flows** gives FII, DII and Combined a row each. Select a bar to see that period explained.
- **Cumulative vs NIFTY** adds up flows from the start of the range you choose.
- Filters and dates narrow the daily table and highlight the matching days on the chart. **Download CSV** saves what you see.
- Annual figures use the exchanges' cash-market numbers. NSDL's FPI totals also include IPOs, so they differ.

## Sectors

Each card shows a sector's share of FPI holdings, its latest fortnight and its history. Select a card for the full chart. **View interactive chart** compares the top 15 as bars, or plots size against 12-month flow.

## Deals

A **bulk deal** is one client trading more than 0.5% of a company's shares in a day. A **block deal** is a single negotiated trade of at least ₹10 Cr. A trade that appears on both NSE lists is counted once.

## Settings and sharing

- **Customise** (sliders icon): theme, accent, density, motion, and a blue/orange palette.
- **Menu** (three dots): alerts, install, share, image export and the guided tour.
- On iPhone, add the site to your Home Screen before turning on alerts.
- Shortcuts: `1` to `5` sections, `t` theme, `/` search, `?` help.
