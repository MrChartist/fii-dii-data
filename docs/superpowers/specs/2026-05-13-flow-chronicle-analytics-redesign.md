# Flow Chronicle Analytics Redesign

Date: 2026-05-13
Project: FII & DII Data India
Scope: Analytics / Data Matrix section only

## Goal

Convert the current Analytics matrix section into a full chart plus data explorer for Daily, Weekly, Monthly, and Annual institutional flows. The section should look more advanced, clearer, and more professional while keeping the existing live data and table depth.

The new experience should feel like a world-class institutional flow chronicle: visual first, data-rich underneath, and responsive at every breakpoint.

## Approved Direction

Use the reference style as inspiration: a clean diverging historical chart with a center axis, readable time labels, and bars/blocks that show which side dominated. Adapt that idea to FII/DII flows rather than copying the NFL example.

The Analytics section becomes a single advanced component:

- Header: Institutional Flow Chronicle
- Segmented controls: Daily, Weekly, Monthly, Annual
- Main chart changes by timeframe
- Decode panel explains buying, selling, net flow, and signal meaning
- Matching data table stays below each chart
- Export and CSV actions remain available

## Core Requirements

- Every section must be responsive.
- Every chart must be responsive.
- Every bar must be responsive and readable.
- No chart may rely on a fixed desktop-only width.
- Values must not overlap labels or other bars.
- Mobile charts may simplify density, but must not become visually broken.
- Each timeframe must show both chart and data.
- Each timeframe must include a decode/explanation layer for buy, sell, net, and signal interpretation.

## Visual System

The chart language should be clean, horizontal, and data-first.

- Center axis represents neutral or zero net flow.
- Left side represents negative pressure or outflow.
- Right side represents positive support or inflow.
- Red represents selling/outflow/bearish pressure.
- Green or teal represents buying/inflow/absorption.
- Blue or neutral markers may represent combined net liquidity when helpful.
- Bars should be subtly dimensional only when it improves clarity.
- No heavy perspective, stretched 3D, or unreadable diagonals.
- Grid lines should be restrained and professional.
- Labels remain horizontal whenever possible.

## Timeframe Behavior

### Daily

Purpose: show recent session-by-session institutional action.

Chart:

- Diverging daily bar chart.
- FII net and DII net shown as separate but comparable flows.
- Combined liquidity can appear as a line, dot, or secondary marker.
- Filters affect both chart and table.

Data:

- Trading date
- FII gross buy
- FII gross sell
- FII net
- DII gross buy
- DII gross sell
- DII net
- Total liquidity

Decode panel:

- Daily buying: explains gross buy values.
- Daily selling: explains gross sell values.
- Net flow: explains net buy/sell pressure.
- Signal: explains whether the day is absorption, divergence, bloodbath, or balanced.

### Weekly

Purpose: show 12-week institutional trend and momentum.

Chart:

- Weekly diverging flow map.
- Each row/bar represents one week.
- FII and DII flows should be comparable.
- Weekly signal should be visible without opening the table.

Data:

- Week ending
- FII net
- DII net
- Combined liquidity
- Weekly trend signal

Decode panel:

- Weekly accumulation or distribution.
- Whether DII support is absorbing FII pressure.
- Whether the week confirms or reverses the prior trend.

### Monthly

Purpose: show 24-month institutional regime changes.

Chart:

- Monthly flow timeline.
- Emphasize regime shifts: FII return, DII absorption, liquidity drain, liquidity injection.
- Bars can be wider and calmer than daily bars.

Data:

- Month and year
- FII net
- DII net
- Net money printer / combined flow
- Nifty market change when available

Decode panel:

- Monthly institutional regime.
- Sustained inflow/outflow context.
- Domestic support versus foreign pressure.

### Annual

Purpose: show long-term yearly institutional dominance.

Chart:

- Closest to the reference image.
- Year labels in a clear vertical sequence.
- Diverging horizontal yearly bars.
- FII dominance and DII dominance should be easy to compare.
- Use annotations only when they add signal, such as major divergence, record absorption, or extreme outflow.

Data:

- Calendar year
- FII equities net
- DII equities net
- Total institutional flow
- Domestic multiplier

Decode panel:

- Long-term regime.
- Whether domestic capital dominated foreign flow.
- Whether the year was liquidity expansion, liquidity drain, or mixed.

## Interaction Requirements

- Timeframe tabs switch chart, decode, and data together.
- Existing daily filters continue to work.
- Date range filters update daily chart and table together.
- Row expansion remains useful for detailed breakdowns.
- Export/snapshot keeps working.
- CSV download keeps working for daily data.
- Tooltip content should include buy, sell, net, and total liquidity where applicable.

## Responsive Rules

Desktop:

- Chart can be large and detailed.
- Data table appears below chart.
- Decode panel can sit beside or below the chart depending on available width.

Tablet:

- Chart remains full-width.
- Decode panel stacks below chart.
- Table remains horizontally scrollable if needed.

Mobile:

- Chart uses fewer visible ticks and lighter labels.
- Bars keep minimum height and touch-friendly spacing.
- Tables can scroll horizontally.
- Decode panel becomes compact cards.
- No horizontal page overflow.
- Bottom navigation must not cover chart controls or table pagination.

## Data And Calculation Notes

Reuse existing `dailyData` and existing aggregation logic where possible.

Daily values:

- FII gross buy = `fb`
- FII gross sell = `fs`
- FII net = `fn`
- DII gross buy = `db`
- DII gross sell = `ds`
- DII net = `dn`
- Total liquidity = `fn + dn`

Weekly, monthly, and annual values should aggregate from daily history unless existing table data already provides the required series.

Signals should be deterministic and explainable:

- FII bloodbath: FII net below the existing large-outflow threshold.
- DII absorption: DII net above the existing high-support threshold.
- Extreme divergence: large FII outflow plus large DII inflow.
- Liquidity injection: combined flow positive.
- Liquidity drain: combined flow negative.

## Implementation Boundaries

This spec covers only the Analytics / Data Matrix section.

It does not redesign:

- Landing hero
- FII/DII home command center
- F&O page beyond shared chart language
- Sector page
- Docs page
- Alerts or Telegram flows

## Testing And QA

Required checks:

- Daily chart plus table render correctly.
- Weekly chart plus table render correctly.
- Monthly chart plus table render correctly.
- Annual chart plus table render correctly.
- Filters update both chart and table.
- Tooltips show buy/sell/net context where applicable.
- Desktop viewport has no overlap.
- Tablet viewport has no overlap.
- Mobile viewport has no horizontal page overflow.
- Every bar remains visible and readable.
- Existing row expansion still works.
- Console has no new app errors.

## Success Criteria

The redesign is successful when:

- Analytics reads as one cohesive chart-plus-data product.
- All four timeframes feel equally designed.
- Users can decode buying, selling, net flow, and signal meaning without guessing.
- The chart style feels premium and professional.
- The reference-inspired annual view feels clear without copying the sports graphic.
- Mobile and desktop both feel intentional, not compromised.
