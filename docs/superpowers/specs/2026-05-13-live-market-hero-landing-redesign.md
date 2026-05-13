# Live Market Hero Landing Redesign

Date: 2026-05-13
Project: FII & DII Data India
Scope: Landing page / first screen and immediate below-fold modules only

## Goal

Redesign the landing page into a world-class live market product surface: Apple-level polish with the usefulness of a real institutional flow terminal. The first screen should make the product itself the hero, not a generic marketing page.

The landing page must show live FII/DII cash flow, F&O positioning, market tone, and one premium 3D chart preview immediately. It should feel clean, professional, responsive, and trustworthy for traders, analysts, and market followers.

## Design Direction

Merge two directions:

- Live Market Hero: the first screen is the product itself, with real market data and immediately useful modules.
- Apple Product Hero: the same product is presented with macOS/iOS polish, glass surfaces, calm hierarchy, precise typography, and subtle motion.

The result should feel like an Apple-designed trading terminal: useful first, beautiful second, never decorative at the cost of clarity.

## Visual Principles

- Dark mode first, using the existing terminal identity.
- iOS/macOS-inspired glass surfaces, soft borders, layered depth, and refined spacing.
- Subtle 3D charts only. Avoid heavy perspective, stretched bars, or visual effects that reduce readability.
- Every chart must be responsive and readable on desktop, tablet, and mobile.
- Values must remain legible before visual drama.
- Use fewer, stronger panels instead of many small competing cards.
- Preserve the existing brand: FII & DII Data by Mr. Chartist.

## Landing Page Structure

### 1. Header

The header should feel like a compact macOS toolbar.

Required elements:

- Brand: FII & DII Data
- Subtitle or system label: Institutional Money Matrix
- Live status/date indicator
- Theme toggle
- Snapshot action
- Share action
- Alerts action

The header should be calm and compact. It should not overpower the live market content.

### 2. Hero

The hero should combine a premium headline with real dashboard content.

Primary headline direction:

India's Institutional Money Flow, Visualized Live

Supporting copy:

Track FII/DII cash flows, F&O positioning, market tone, and sector rotation in one live institutional terminal.

Hero content:

- One large live 3D chart preview
- Latest session date
- Market tone / AI synthesis
- FII net
- DII net
- Net liquidity
- F&O bias

The hero chart should be the main visual object. It should look code-native, not like a static screenshot.

### 3. Live Data Strip

Immediately below the hero, show a compact live data strip:

- FII net
- DII net
- Net liquidity
- F&O bias
- Nifty 50
- India VIX

This strip should be scannable in one glance and collapse cleanly on mobile.

### 4. Landing Modules

Below the hero, the landing page should show a small set of high-signal modules:

- Market Tone: short AI-style daily readout.
- Cash Flow Tape: FII/DII net flows and absorption meter.
- F&O 3D Snapshot: simple horizontal 3D comparison chart.
- Sector Rotation Preview: top inflow, top outflow, AUM leader, 1Y leader.
- 45-Day Flow Matrix Preview: responsive 3D buy/sell matrix.

The landing page should not show every dashboard detail at once. It should preview the strongest modules and route deeper analysis to existing tabs/pages.

## Chart System

All landing-page charts must follow one chart language:

- Horizontal bars for comparisons.
- Subtle cuboid depth for 3D effect.
- Clean grid lines with restrained contrast.
- Red for bearish/sell pressure.
- Green for bullish/buy pressure.
- Neutral gray for flat/missing data.
- Labels remain horizontal and readable.
- Values remain visible outside or at the end of bars.
- Mobile charts may simplify depth but should not become visually broken.

Chart-specific rules:

- F&O chart: horizontal 3D bars, compact, no heavy diagonal stretch.
- Cash flow chart: can use a 3D positive/negative bar or split meter.
- 45-day matrix: may retain isometric feel but must be contained and responsive.
- Hero chart: should be the most polished chart, but still data-accurate.

## Responsive Behavior

Desktop:

- Hero can use a two-column layout: text and live metrics on one side, large 3D chart on the other.
- Landing modules can use a refined grid.

Tablet:

- Hero stacks into a strong chart-first or text-first flow.
- KPI strip wraps into two rows.
- Modules become two-column where space allows.

Mobile:

- Header becomes compact.
- Hero chart remains visible without horizontal overflow.
- KPI values stack into readable rows.
- Charts reduce depth and spacing while preserving meaning.
- Bottom navigation should not cover critical content.

## Interaction And Motion

- Motion should feel like iOS/macOS: fast, soft, and purposeful.
- Use hover lift only where it helps discoverability.
- Chart bars may animate in on first render.
- Respect reduced-motion preferences.
- All existing actions should remain functional: tabs, deep dive, snapshot, share, theme, alerts.

## Data Flow

The redesign should reuse existing data sources and client-side rendering:

- `/api/data`
- `/api/history`
- `/api/history-full`
- `/api/sectors`
- `/api/market`
- existing agent/AI synthesis endpoints

No backend redesign is required for the landing page.

## Implementation Boundaries

This spec covers only the landing page and its first-level modules. It does not redesign:

- Full F&O page
- Full flow analytics/matrix page
- Full sectors page
- Docs page
- AI agents page
- Telegram/alerts backend

Those remain future section-by-section design phases.

## Testing And QA

Required verification:

- Render at desktop width.
- Render at tablet width.
- Render at mobile width.
- Verify no horizontal overflow.
- Verify bottom nav does not hide important content.
- Verify charts render with real data.
- Verify chart labels and values remain readable.
- Verify console has no new app errors.
- Verify existing landing interactions still work.

## Success Criteria

The landing page is successful when:

- The first viewport clearly communicates the product.
- Live data is visible immediately.
- The page feels premium, modern, and iOS/macOS-inspired.
- Charts feel subtly 3D but clean and readable.
- The page is responsive without broken chart layouts.
- The visual hierarchy is calmer and more professional than the current dense dashboard.
- Existing dashboard depth remains available below or through tabs.
